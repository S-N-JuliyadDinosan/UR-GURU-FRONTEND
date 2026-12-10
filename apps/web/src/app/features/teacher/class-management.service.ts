import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, firstValueFrom, take } from 'rxjs';
import { sameDayDuration, scheduleInstant } from './schedule-time';
import { TeacherAccount } from './teacher-account.service';
import { TutorDraftService } from './tutor-draft.service';
import { TutorSessionState } from './session-state.service';
import {
  BatchFields,
  LocalSchedule,
  AL_CLASS_GRADES,
  batchSchedules,
  ClassDraftBundle,
  ClassFields,
  ConfirmedClass,
  TEACHER_CLASS_READ_PORT,
  classBundle,
  confirmedClasses,
  emptyClassBundle,
  localId,
  validBatchFields,
  validClass,
} from './class-management.model';

@Injectable({ providedIn: 'root' })
export class TeacherClasses {
  readonly account = inject(TeacherAccount);
  private readonly tutor = inject(TutorDraftService);
  readonly allowedGrades = computed(() => {
    const { grades } = this.tutor.preferences();
    return grades.length ? grades : AL_CLASS_GRADES;
  });
  private readonly state = inject(TutorSessionState);
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(ApiClient, { optional: true });
  private readonly readPort = inject(TEACHER_CLASS_READ_PORT);
  readonly readAvailable = !!this.readPort;
  get serverWritesAvailable(): boolean {
    return !!this.api && !!this.account.identity() && !this.account.preview();
  }
  readonly publicationAvailable = false;
  private readonly saved = this.state.field<ClassDraftBundle>(
    'class-management-v1',
    emptyClassBundle(),
  );
  private readonly legacyBatches = this.state.field<unknown[]>('batches', []);
  private readonly legacyResource = this.state.field('class-resource', '');
  private readonly previewId =
    typeof this.saved()?.ownerKey === 'string' && this.saved().ownerKey.startsWith('preview:')
      ? this.saved().ownerKey
      : 'preview:' + crypto.randomUUID();
  readonly ownerKey = computed(() =>
    this.account.identity()
      ? 'account:' + this.account.identity()!.id
      : this.account.preview()
        ? this.previewId
        : '',
  );
  private readonly bundle = computed(() => classBundle(this.saved(), this.ownerKey()));
  readonly offerings = computed(() => this.bundle()?.offerings ?? []);
  readonly batches = computed(() => this.bundle()?.batches ?? []);
  readonly migrationKeys = computed(() => this.bundle()?.migrations ?? []);
  readonly legacyHeld = computed(() => !!this.tutor.subjectDraft());
  readonly legacyBatchCount = computed(() => this.legacyBatches().length);
  readonly canImportLegacy = computed(() => {
    const legacy = this.tutor.subjectDraft() as (ClassFields & { ownerKey?: string }) | null;
    return (
      !!legacy &&
      validClass(legacy) &&
      !!this.ownerKey() &&
      (legacy.ownerKey === this.ownerKey() || this.account.preview())
    );
  });
  readonly error = signal('');
  readonly busy = signal(false);
  private readonly serverData = signal<ConfirmedClass[] | null>(null);
  private readonly serverOwner = signal<ReturnType<TeacherAccount['currentSession']>>(null);
  readonly confirmed = computed(() =>
    this.account.identity() && this.serverOwner() === this.account.currentSession()
      ? this.serverData()
      : null,
  );
  private request?: Subscription;
  private epoch = 0;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.epoch++;
        this.request?.unsubscribe();
        this.serverData.set(null);
        this.busy.set(false);
        this.error.set('');
      });
    let previous = this.account.currentSession();
    effect(() => {
      const current = this.account.currentSession();
      if (current !== previous) {
        previous = current;
        untracked(() => {
          this.epoch++;
          this.request?.unsubscribe();
          this.serverData.set(null);
          this.busy.set(false);
          this.error.set('');
        });
      }
    });
  }
  private mutate(change: (bundle: ClassDraftBundle) => boolean): boolean {
    if (!this.ownerKey() || !this.account.canEditLocal()) return false;
    const existing = this.saved();
    // Never silently overwrite malformed or differently-owned stored data.
    const current = this.bundle();
    const bundle = current
      ? structuredClone(current)
      : existing &&
          existing.ownerKey === '' &&
          Array.isArray(existing.offerings) &&
          !existing.offerings.length &&
          Array.isArray(existing.batches) &&
          !existing.batches.length
        ? { ...emptyClassBundle(), ownerKey: this.ownerKey() }
        : null;
    if (!bundle) {
      this.error.set(
        'Stored drafts could not be assigned safely. Existing data has been preserved.',
      );
      return false;
    }
    if (!change(bundle)) return false;
    this.saved.set(bundle);
    this.error.set('');
    return true;
  }
  private eligible(fields: ClassFields): boolean {
    return (
      validClass(fields) &&
      this.allowedGrades().includes(fields.grade) &&
      this.tutor.preferences().stream === fields.stream &&
      this.tutor.subjects().includes(fields.subject) &&
      this.tutor.teachingMedia().includes(fields.medium)
    );
  }
  saveOffering(fields: ClassFields, id?: string, revision?: number, serverReference?: string): string | null {
    if (!this.eligible(fields)) {
      this.error.set('Complete valid class details using your registered teaching preferences.');
      return null;
    }
    const nextId = id ?? localId('class');
    const result = this.mutate((bundle) => {
      const old = id ? bundle.offerings.find((o) => o.localId === id) : undefined;
      if (id && (!old || old.revision !== revision)) {
        this.error.set('This draft changed or is unavailable. Reopen it before editing.');
        return false;
      }
      const next = {
        title: fields.title.trim(),
        description: fields.description.trim(),
        subject: fields.subject,
        stream: fields.stream,
        grade: fields.grade,
        medium: fields.medium,
        capacity: Number(fields.capacity),
        proposedHourlyRate: fields.proposedHourlyRate,
        localId: nextId,
        serverReference: serverReference ?? old?.serverReference,
        ownerKey: this.ownerKey(),
        revision: (old?.revision ?? 0) + 1,
        provenance: 'local-draft' as const,
        resourceId: old?.resourceId ?? '',
      };
      bundle.offerings = old
        ? bundle.offerings.map((o) => (o.localId === id ? next : o))
        : [...bundle.offerings, next];
      return true;
    });
    return result ? nextId : null;
  }
  attachResource(id: string, revision: number, resourceId: string): boolean {
    return this.mutate((bundle) => {
      const row = bundle.offerings.find((o) => o.localId === id && o.revision === revision);
      if (!row) return false;
      row.resourceId = resourceId;
      row.revision++;
      return true;
    });
  }
  saveBatch(parentId: string, fields: BatchFields, id?: string, revision?: number, serverReference?: string): string | null {
    if (
      !validBatchFields(fields) ||
      !sameDayDuration(fields.time, fields.duration) ||
      (fields.timezone !== null &&
        scheduleInstant(fields.date, fields.time, fields.timezone) === null)
    ) {
      this.error.set('Enter a batch name, valid date and time, and a whole capacity from 1 to 20.');
      return null;
    }
    const nextId = id ?? localId('batch');
    const result = this.mutate((bundle) => {
      if (!bundle.offerings.some((o) => o.localId === parentId)) {
        this.error.set('Choose an existing private class draft.');
        return false;
      }
      const old = id ? bundle.batches.find((b) => b.localId === id) : undefined;
      if (id && (!old || old.parentId !== parentId || old.revision !== revision)) {
        this.error.set('This draft changed or is unavailable. Reopen it before editing.');
        return false;
      }
      const next = {
        localId: nextId,
        serverReference: serverReference ?? old?.serverReference,
        parentId,
        ownerKey: this.ownerKey(),
        revision: (old?.revision ?? 0) + 1,
        provenance: 'local-draft' as const,
        name: fields.name.trim(),
        capacity: Number(fields.capacity),
        schedules: old?.schedules ?? [],
        scheduleDiscarded: old?.scheduleDiscarded ?? false,
        schedule: {
          localId: old?.schedule.localId ?? localId('schedule'),
          batchId: nextId,
          date: fields.date,
          time: fields.time,
          duration: fields.duration,
          timezone: fields.timezone,
        },
      };
      bundle.batches = old
        ? bundle.batches.map((b) => (b.localId === id ? next : b))
        : [...bundle.batches, next];
      return true;
    });
    return result ? nextId : null;
  }
  discardOffering(id: string, revision: number, dependentIds: string[]): boolean {
    return this.mutate((bundle) => {
      const row = bundle.offerings.find((o) => o.localId === id && o.revision === revision);
      const children = bundle.batches
        .filter((b) => b.parentId === id)
        .map((b) => b.localId)
        .sort();
      if (!row || JSON.stringify(children) !== JSON.stringify([...dependentIds].sort())) {
        this.error.set('This draft changed or is unavailable. Reopen it before editing.');
        return false;
      }
      bundle.offerings = bundle.offerings.filter((o) => o.localId !== id);
      bundle.batches = bundle.batches.filter((b) => b.parentId !== id);
      return true;
    });
  }
  discardBatch(id: string, revision: number): boolean {
    return this.mutate((bundle) => {
      if (!bundle.batches.some((b) => b.localId === id && b.revision === revision)) return false;
      bundle.batches = bundle.batches.filter((b) => b.localId !== id);
      return true;
    });
  }
  saveSchedule(
    batchId: string,
    fields: Omit<LocalSchedule, 'localId' | 'batchId'>,
    revision: number,
    id?: string,
  ): string | null {
    const nextId = id ?? localId('schedule');
    const ok = this.mutate((bundle) => {
      const batch = bundle.batches.find((b) => b.localId === batchId && b.revision === revision);
      if (
        !batch ||
        !validBatchFields({ ...fields, name: batch.name, capacity: batch.capacity }) ||
        !sameDayDuration(fields.time, fields.duration) ||
        (fields.timezone !== null &&
          scheduleInstant(fields.date, fields.time, fields.timezone) === null)
      )
        return false;
      if (id && !batchSchedules(batch).some((s) => s.localId === id)) return false;
      const next = {
        localId: nextId,
        batchId,
        date: fields.date,
        time: fields.time,
        duration: fields.duration,
        timezone: fields.timezone,
      };
      if (id === batch.schedule.localId) batch.schedule = next;
      else
        batch.schedules = id
          ? (batch.schedules ?? []).map((s) => (s.localId === id ? next : s))
          : [...(batch.schedules ?? []), next];
      batch.revision++;
      return true;
    });
    if (!ok)
      this.error.set('Schedule could not be saved. Reopen the current batch and check its fields.');
    return ok ? nextId : null;
  }
  discardSchedule(batchId: string, id: string, revision: number): boolean {
    return this.mutate((bundle) => {
      const batch = bundle.batches.find((b) => b.localId === batchId && b.revision === revision);
      if (!batch || !batchSchedules(batch).some((s) => s.localId === id)) return false;
      if (batch.schedule.localId === id) batch.scheduleDiscarded = true;
      else batch.schedules = (batch.schedules ?? []).filter((s) => s.localId !== id);
      batch.revision++;
      return true;
    });
  }
  importLegacy(): string | null {
    if (!this.canImportLegacy()) return null;
    const legacy = this.tutor.subjectDraft()!;
    const key = JSON.stringify({
      title: legacy.title,
      grade: legacy.grade,
      stream: legacy.stream,
      subject: legacy.subject,
      medium: legacy.medium,
      description: legacy.description,
      capacity: legacy.capacity,
      date: legacy.date,
      time: legacy.time,
      duration: legacy.duration,
    });
    if (this.migrationKeys().includes(key)) {
      this.error.set('This legacy draft has already been recovered.');
      return null;
    }
    if (!this.eligible(legacy)) {
      this.error.set('Complete valid class details using your registered teaching preferences.');
      return null;
    }
    // Import into a clone so class + optional batch + marker commit atomically.
    const classId = localId('class'),
      batchId = localId('batch');
    const ok = this.mutate((bundle) => {
      const offering = {
        title: legacy.title,
        grade: legacy.grade,
        stream: legacy.stream,
        subject: legacy.subject,
        medium: legacy.medium,
        description: legacy.description,
        capacity: legacy.capacity,
        localId: classId,
        ownerKey: this.ownerKey(),
        revision: 1,
        provenance: 'local-draft' as const,
        resourceId: this.account.preview() ? this.legacyResource() : '',
      };
      const fields = {
        name: legacy.title,
        capacity: legacy.capacity,
        date: legacy.date,
        time: legacy.time,
        duration: Number.isFinite(legacy.duration) && legacy.duration > 0 ? legacy.duration : null,
        timezone: null,
      };
      if ((legacy.date || legacy.time) && !validBatchFields(fields)) {
        this.error.set('Legacy schedule is invalid. Original data has been preserved.');
        return false;
      }
      bundle.offerings.push(offering);
      if (legacy.date && legacy.time)
        bundle.batches.push({
          localId: batchId,
          parentId: classId,
          ownerKey: this.ownerKey(),
          revision: 1,
          provenance: 'local-draft',
          name: fields.name,
          capacity: fields.capacity,
          schedule: {
            localId: localId('schedule'),
            batchId,
            date: fields.date,
            time: fields.time,
            duration: fields.duration,
            timezone: null,
          },
        });
      bundle.migrations.push(key);
      return true;
    });
    return ok ? classId : null;
  }
  refresh(): void {
    if (!this.readPort || !this.account.identity() || this.busy()) return;
    const owner = this.account.currentSession()!,
      epoch = this.epoch;
    const current = () =>
      !this.destroyRef.destroyed && epoch === this.epoch && owner === this.account.currentSession();
    this.busy.set(true);
    this.error.set('');
    this.serverData.set(null);
    let responded = false;
    const fail = () => {
      this.error.set('Confirmed class data could not be retrieved. Retry when available.');
      this.busy.set(false);
    };
    try {
      this.request = this.readPort
        .readCurrent()
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const rows = confirmedClasses(value, owner.identity!.id);
            if (!rows) {
              fail();
              return;
            }
            this.serverOwner.set(owner);
            this.serverData.set(rows);
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current()) {
              this.busy.set(false);
              if (!responded) fail();
            }
          },
        });
    } catch {
      if (current()) fail();
    }
  }

  async saveOfferingToServer(fields: ClassFields, reference?: string): Promise<string | null> {
    if (!this.api || !this.account.identity() || this.account.preview()) return null;
    const owner = this.account.currentSession();
    this.error.set('');
    if (!this.eligible(fields)) {
      this.error.set('Complete valid class details using your registered teaching preferences.');
      return null;
    }
    try {
      const gradeNum = Number(fields.grade.replace('Grade ', ''));
      const streams = await firstValueFrom(
        this.api.get<{ id: string; code: string }[]>('/curriculum/streams'),
      );
      const streamCode = fields.stream === 'Physical Science (Maths)' ? 'MATHS' : 'BIO';
      const stream = streams.find(({ code }) => code === streamCode);
      if (!stream) {
        this.error.set('The selected teaching stream is unavailable.');
        return null;
      }
      const query = new URLSearchParams({ streamId: stream.id, grade: String(gradeNum), medium: fields.medium });
      const subjects = await firstValueFrom(this.api.get<{ id: string; name: string }[]>(`/curriculum/subjects?${query}`));
      if (owner !== this.account.currentSession()) return null;
      const selectedSubject = fields.subject.trim().toLowerCase();
      const subject = subjects.find(({ name }) => name.trim().toLowerCase() === selectedSubject);
      if (!subject) {
        this.error.set(
          'The selected subject is unavailable in the curriculum catalog. Choose another registered subject if available, or ask an administrator to check that this subject is active and has a current syllabus.',
        );
        return null;
      }
      const payload = {
        title: fields.title.trim(),
        description: fields.description.trim(),
        grade: gradeNum,
        medium: fields.medium,
        subjectIds: [subject.id],
        proposedHourlyRate: fields.proposedHourlyRate,
      };
      const saved = await firstValueFrom(reference
        ? this.api.patch<{ id: string }>(`/teacher/classes/${encodeURIComponent(reference)}`, payload)
        : this.api.post<{ id: string }>('/teacher/classes', payload));
      if (owner !== this.account.currentSession()) return null;
      this.refresh();
      return saved.id;
    } catch (err: unknown) {
      if (owner !== this.account.currentSession()) return null;
      const msg = (err as { error?: { detail?: string; error?: string } })?.error?.detail ||
        (err as { error?: { error?: string } })?.error?.error ||
        'Could not save class offering to server.';
      this.error.set(msg);
      return null;
    }
  }

  async saveBatchToServer(classId: string, fields: BatchFields, endDate?: string, sessionDates?: readonly string[]): Promise<string | null> {
    if (!this.api || !this.account.identity() || this.account.preview()) return null;
    const owner = this.account.currentSession();
    this.error.set('');
    const duration = fields.duration ?? 60;
    const timezone = fields.timezone ?? 'Asia/Colombo';
    if (!validBatchFields(fields) || !Number.isInteger(duration) ||
        !sameDayDuration(fields.time, duration) || !scheduleInstant(fields.date, fields.time, timezone)) {
      this.error.set('Enter a valid batch schedule and a whole number of minutes.');
      return null;
    }
    const [hours, minutes] = fields.time.split(':').map(Number);
    const endMinutes = hours * 60 + minutes + duration;
    if (endMinutes === 1440) {
      this.error.set('The batch schedule must end before midnight.');
      return null;
    }
    try {
      const start = new Date(`${fields.date}T00:00:00Z`);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 90);
      const endsOn = endDate ?? end.toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || endsOn < fields.date || !scheduleInstant(endsOn, fields.time, timezone)) {
        this.error.set('Enter a batch end date on or after the start date.');
        return null;
      }
      const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      if (sessionDates && (!sessionDates.length || new Set(sessionDates).size !== sessionDates.length ||
          sessionDates.some(date => date < fields.date || date > endsOn || !scheduleInstant(date, fields.time, timezone)))) {
        this.error.set('Enter distinct session dates within the batch period.');
        return null;
      }
      const pad = (n: number) => String(n).padStart(2, '0');
      const startTime = `${fields.time}:00`;
      const endTime = `${pad(Math.floor(endMinutes / 60))}:${pad(endMinutes % 60)}:00`;
      const created = await firstValueFrom(
        this.api.post<{ id: string }>(`/teacher/classes/${encodeURIComponent(classId)}/batches`, {
          batchName: fields.name.trim(),
          capacity: Number(fields.capacity),
          startsOn: fields.date,
          endsOn,
          schedules: (sessionDates ?? [fields.date]).map(date => ({
              dayOfWeek: weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()],
              startTime,
              endTime,
              timeZoneId: timezone,
              effectiveFrom: date,
              effectiveTo: sessionDates ? date : endsOn,
          })),
        }),
      );
      if (owner !== this.account.currentSession()) return null;
      this.refresh();
      return created.id;
    } catch (err: unknown) {
      if (owner !== this.account.currentSession()) return null;
      const msg = (err as { error?: { detail?: string; error?: string } })?.error?.detail ||
        (err as { error?: { error?: string } })?.error?.error ||
        'Could not save batch to server.';
      this.error.set(msg);
      return null;
    }
  }
  async scheduleBatch(reference: string): Promise<boolean> {
    if (!this.api || !this.serverWritesAvailable) return false;
    const owner = this.account.currentSession();
    this.error.set('');
    try {
      await firstValueFrom(this.api.patch(`/teacher/batches/${encodeURIComponent(reference)}`, {
        status: 'Scheduled',
      }));
      if (owner !== this.account.currentSession()) return false;
      this.refresh();
      return true;
    } catch (err: unknown) {
      if (owner === this.account.currentSession()) {
        this.error.set((err as { error?: { detail?: string } })?.error?.detail || 'Could not schedule this batch.');
      }
      return false;
    }
  }

}
