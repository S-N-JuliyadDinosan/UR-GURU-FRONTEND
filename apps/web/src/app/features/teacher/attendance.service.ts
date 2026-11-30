import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, take, timeout } from 'rxjs';
import { TeacherClasses } from './class-management.service';
import {
  AttendanceCommand,
  AttendanceRecord,
  AttendanceScope,
  AttendanceSession,
  AttendanceSnapshot,
  TEACHER_ATTENDANCE_PORT,
  attendanceRecord,
  attendanceSessions,
  attendanceSnapshot,
} from './attendance.model';
@Injectable()
export class TeacherAttendance {
  readonly classes = inject(TeacherClasses);
  readonly account = this.classes.account;
  private readonly port = inject(TEACHER_ATTENDANCE_PORT);
  private readonly destroy = inject(DestroyRef);
  readonly available = !!this.port;
  readonly classId = signal('');
  readonly batchId = signal('');
  readonly sessionId = signal('');
  readonly parent = computed(() =>
    this.account.identity()
      ? this.classes.confirmed()?.find((c) => c.serverReference === this.classId())
      : undefined,
  );
  readonly batch = computed(() =>
    this.parent()?.batches.find((b) => b.serverReference === this.batchId()),
  );
  private readonly sessionsData = signal<AttendanceSession[]>([]);
  private readonly data = signal<AttendanceSnapshot | null>(null);
  private readonly stamp = signal('');
  private readonly boundOwner = signal<ReturnType<typeof this.account.currentSession>>(null);
  readonly sessions = computed(() => (this.validSource() ? this.sessionsData() : []));
  readonly selected = computed(() => this.sessions().find((s) => s.reference === this.sessionId()));
  readonly snapshot = computed(() =>
    this.validSource() &&
    this.selected()?.canRead &&
    this.data()?.sessionReference === this.sessionId()
      ? this.data()
      : null,
  );
  readonly busy = signal(false);
  readonly sessionsLoaded = signal(false);
  readonly writing = signal(false);
  readonly message = signal('');
  readonly search = signal('');
  readonly status = signal('');
  readonly correction = signal<AttendanceRecord | null>(null);
  readonly proposed = signal('');
  readonly reason = signal('');
  readonly reviewed = signal(false);
  readonly filtered = computed(() =>
    (this.snapshot()?.records ?? []).filter(
      (r) =>
        (!this.search() ||
          r.displayName.toLocaleLowerCase().includes(this.search().toLocaleLowerCase().trim())) &&
        (!this.status() || r.statusKey === this.status()),
    ),
  );
  readonly statuses = computed(() =>
    Array.from(
      new Map(
        (this.snapshot()?.records ?? []).map((r) => [
          r.statusKey,
          { key: r.statusKey, label: r.statusLabel },
        ]),
      ).values(),
    ),
  );
  private epoch = 0;
  private reads?: Subscription;
  private mutation?: Subscription;
  private readonly blocked = new Map<string, string>();
  private fingerprint(): string {
    return JSON.stringify([this.parent(), this.batch()]);
  }
  private validSource(): boolean {
    return (
      !!this.account.identity() &&
      this.boundOwner() === this.account.currentSession() &&
      !!this.batch() &&
      this.stamp() === this.fingerprint()
    );
  }
  constructor() {
    let previousOwner = this.account.currentSession();
    effect(() => {
      const owner = this.account.currentSession();
      if (owner !== previousOwner) {
        previousOwner = owner;
        untracked(() => {
          this.blocked.clear();
          this.reset(true);
          this.classId.set('');
          this.batchId.set('');
        });
      }
    });
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.blocked.clear();
        this.reset(true);
        this.classId.set('');
        this.batchId.set('');
      });
    effect(() => {
      const fingerprint = this.fingerprint(),
        owner = this.account.currentSession();
      if (this.stamp() && (this.stamp() !== fingerprint || this.boundOwner() !== owner))
        untracked(() => this.reset(true));
    });
    this.destroy.onDestroy(() => this.reset(true));
  }
  private reset(all = false): void {
    this.epoch++;
    this.reads?.unsubscribe();
    this.mutation?.unsubscribe();
    this.data.set(null);
    this.sessionId.set('');
    this.busy.set(false);
    this.writing.set(false);
    this.message.set('');
    this.closeCorrection();
    this.search.set('');
    this.status.set('');
    if (all) {
      this.sessionsData.set([]);
      this.sessionsLoaded.set(false);
      this.stamp.set('');
    }
  }
  selectClass(id: string): void {
    this.reset(true);
    this.classId.set(id);
    this.batchId.set('');
  }
  selectBatch(id: string): void {
    this.reset(true);
    this.batchId.set(id);
  }
  selectSession(id: string): void {
    this.reset();
    this.sessionId.set(id);
  }
  private scope(): AttendanceScope | null {
    return this.account.identity() && this.parent() && this.batch()
      ? {
          ownerId: this.account.identity()!.id,
          classReference: this.classId(),
          batchReference: this.batchId(),
        }
      : null;
  }
  private safeError(error: unknown): string {
    const code = (error as { code?: string })?.code;
    return code === 'permission-denied'
      ? 'Attendance access denied.'
      : code === 'session-unavailable'
        ? 'Attendance session unavailable.'
        : 'Attendance could not be retrieved. Retry when available.';
  }
  loadSessions(): void {
    const scope = this.scope();
    if (!this.port || !scope || this.busy() || this.writing()) return;
    this.reset(true);
    this.stamp.set(this.fingerprint());
    this.boundOwner.set(this.account.currentSession());
    this.busy.set(true);
    const owner = this.account.currentSession(),
      epoch = this.epoch,
      source = this.fingerprint();
    let responded = false;
    const current = () =>
      !this.destroy.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      source === this.fingerprint();
    const fail = (e?: unknown) => {
      this.busy.set(false);
      this.sessionsData.set([]);
      this.message.set(this.safeError(e));
    };
    try {
      this.reads = this.port
        .readSessions(scope)
        .pipe(take(1), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const rows = attendanceSessions(value, scope);
            if (!rows) {
              fail();
              return;
            }
            this.sessionsData.set(rows);
            this.sessionsLoaded.set(true);
            this.busy.set(false);
          },
          error: (e) => {
            if (current()) fail(e);
          },
          complete: () => {
            if (current() && !responded) fail();
          },
        });
    } catch (e) {
      if (current()) fail(e);
    }
  }
  load(cursor: string | null = null): void {
    const scope = this.scope(),
      selected = this.selected();
    if (
      !this.port ||
      !scope ||
      !this.validSource() ||
      !selected?.canRead ||
      this.busy() ||
      this.writing()
    )
      return;
    if (cursor !== null && cursor !== this.snapshot()?.nextCursor) return;
    this.epoch++;
    this.reads?.unsubscribe();
    this.closeCorrection();
    this.data.set(null);
    this.busy.set(true);
    this.message.set('');
    this.status.set('');
    const epoch = this.epoch,
      owner = this.account.currentSession(),
      source = this.fingerprint();
    let responded = false;
    const current = () =>
      !this.destroy.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      source === this.fingerprint() &&
      selected === this.selected();
    const fail = (e?: unknown) => {
      this.data.set(null);
      this.busy.set(false);
      this.message.set(this.safeError(e));
    };
    try {
      this.reads = this.port
        .readAttendance(scope, selected.reference, cursor)
        .pipe(take(1), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const snapshot = attendanceSnapshot(value, scope, selected.reference, cursor);
            if (!snapshot) {
              fail();
              return;
            }
            this.data.set(snapshot);
            this.busy.set(false);
          },
          error: (e) => {
            if (current()) fail(e);
          },
          complete: () => {
            if (current() && !responded) fail();
          },
        });
    } catch (e) {
      if (current()) fail(e);
    }
  }
  private recordKey(r: AttendanceRecord): string {
    return JSON.stringify([
      this.account.identity()?.id,
      this.classId(),
      this.batchId(),
      this.sessionId(),
      r.studentReference,
    ]);
  }
  canCorrect(r: AttendanceRecord): boolean {
    return (
      !!this.port &&
      !!this.snapshot() &&
      this.snapshot()!.state === 'ready' &&
      this.snapshot()!.records.includes(r) &&
      r.correction.allowed &&
      !this.writing() &&
      !this.busy() &&
      this.blocked.get(this.recordKey(r)) !== r.version
    );
  }
  openCorrection(r: AttendanceRecord): void {
    if (!this.canCorrect(r)) return;
    this.correction.set(r);
    this.reason.set('');
    this.proposed.set('');
    this.reviewed.set(false);
  }
  closeCorrection(): void {
    this.correction.set(null);
    this.proposed.set('');
    this.reason.set('');
    this.reviewed.set(false);
  }
  validCorrection(): boolean {
    const r = this.correction(),
      reason = this.reason().trim();
    return (
      !!r &&
      this.canCorrect(r) &&
      r.correction.options.some((o) => o.key === this.proposed() && o.key !== r.statusKey) &&
      reason.length >= r.correction.reasonMin &&
      reason.length <= r.correction.reasonMax
    );
  }
  review(): void {
    if (this.validCorrection()) this.reviewed.set(true);
  }
  submit(): void {
    const r = this.correction(),
      scope = this.scope();
    if (!r || !scope || !this.validCorrection() || !this.reviewed()) return;
    const command: AttendanceCommand = {
      ...scope,
      sessionReference: this.sessionId(),
      studentReference: r.studentReference,
      version: r.version,
      statusKey: this.proposed(),
      reason: this.reason().trim(),
    };
    const epoch = this.epoch,
      owner = this.account.currentSession(),
      source = this.fingerprint(),
      key = this.recordKey(r);
    this.blocked.set(key, r.version);
    this.writing.set(true);
    this.message.set('');
    let responded = false;
    const current = () =>
      !this.destroy.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      source === this.fingerprint() &&
      this.sessionId() === command.sessionReference &&
      this.correction() === r;
    const unknown = () => {
      this.writing.set(false);
      this.closeCorrection();
      this.data.set(null);
      this.message.set(
        'Correction outcome is unconfirmed. Refresh attendance before taking further action.',
      );
    };
    // Timeout limits the UI wait only; the server operation may still have completed. Never replay.
    try {
      this.mutation = this.port!.correct(command)
        .pipe(timeout({ first: 30000 }), take(1), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const v = value as AttendanceScope & {
              sessionReference: string;
              studentReference: string;
              baseVersion: string;
              outcome: string;
              record: unknown;
            };
            if (
              !v ||
              v.ownerId !== scope.ownerId ||
              v.classReference !== scope.classReference ||
              v.batchReference !== scope.batchReference ||
              v.sessionReference !== command.sessionReference ||
              v.studentReference !== r.studentReference ||
              v.baseVersion !== r.version
            ) {
              unknown();
              return;
            }
            if (v.outcome === 'rejected') {
              this.writing.set(false);
              this.blocked.delete(key);
              this.reviewed.set(false);
              this.message.set('Correction rejected. Review the permitted values and reason.');
              return;
            }
            const updated = attendanceRecord(v.record);
            if (
              v.outcome !== 'confirmed' ||
              !updated ||
              updated.studentReference !== r.studentReference ||
              updated.version === r.version ||
              updated.statusKey !== command.statusKey ||
              updated.originalStatusLabel !== r.originalStatusLabel ||
              JSON.stringify(updated.intervals) !== JSON.stringify(r.intervals) ||
              (updated.audit?.length ?? 0) <= (r.audit?.length ?? 0) ||
              !updated.audit?.some(
                (a) =>
                  a.reason === command.reason &&
                  a.previousLabel === r.statusLabel &&
                  a.resultLabel === updated.statusLabel,
              ) ||
              (r.audit &&
                !r.audit.every((a) =>
                  updated.audit!.some((b) => JSON.stringify(a) === JSON.stringify(b)),
                ))
            ) {
              unknown();
              return;
            }
            this.writing.set(false);
            this.closeCorrection();
            this.data.set(null);
            this.message.set(
              'Correction confirmed. Refresh attendance for the reconciled records and summary.',
            );
          },
          error: (e) => {
            if (!current()) return;
            const code = (e as { code?: string })?.code;
            unknown();
            if (code === 'permission-denied') {
              this.sessionsData.set([]);
              this.message.set('Attendance access denied.');
            } else if (code === 'conflict')
              this.message.set('Attendance changed. Refresh before reviewing another correction.');
          },
          complete: () => {
            if (current() && !responded) unknown();
          },
        });
    } catch {
      if (current()) unknown();
    }
  }
}
