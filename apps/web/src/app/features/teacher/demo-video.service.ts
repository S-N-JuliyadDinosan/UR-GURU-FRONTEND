import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Observable, defer, Subscription, take, timeout } from 'rxjs';
import { TeacherClasses } from './class-management.service';
import { serverReference } from './class-change.model';
import { TeacherApplication } from './teacher-application.service';
import {
  DEMO_CONFIG,
  DEMO_MEDIA,
  DemoContext,
  DemoInput,
  DemoRecord,
  DemoUploadGrant,
  TEACHER_DEMO_PORT,
  demoContext,
  demoDestination,
  demoRecord,
  demoVisible,
  videoPolicyError,
} from './demo-video.model';
@Injectable()
export class TeacherDemoVideos {
  readonly classes = inject(TeacherClasses);
  readonly account = this.classes.account;
  readonly application = inject(TeacherApplication);
  private readonly port = inject(TEACHER_DEMO_PORT);
  private readonly media = inject(DEMO_MEDIA);
  private readonly config = inject(DEMO_CONFIG);
  private readonly destroy = inject(DestroyRef);
  readonly available = !!this.port;
  readonly classId = signal('');
  readonly title = signal('');
  readonly medium = signal('');
  readonly rights = signal(false);
  readonly busy = signal(false);
  readonly working = signal(false);
  readonly message = signal('');
  readonly phase = signal('No video selected');
  readonly loaded = signal(0);
  readonly total = signal<number | null>(null);
  readonly preview = signal('');
  readonly filename = signal('');
  readonly duration = signal<number | null>(null);
  readonly previewValid = signal(false);
  private readonly contextData = signal<DemoContext | null>(null);
  private readonly recordsData = signal<DemoRecord[] | null>(null);
  readonly nextCursor = signal<string | null>(null);
  private readonly owner = signal<ReturnType<typeof this.account.currentSession>>(null);
  private readonly source = signal('');
  readonly approved = computed(
    () =>
      !!this.account.identity() &&
      this.application.snapshot()?.ownerId === this.account.identity()?.id &&
      this.application.snapshot()?.state === 'approved',
  );
  private fingerprint(): string {
    return JSON.stringify(this.classes.confirmed());
  }
  private scoped(): boolean {
    return (
      !!this.account.identity() &&
      this.owner() === this.account.currentSession() &&
      this.source() === this.fingerprint()
    );
  }
  readonly context = computed(() => (this.scoped() ? this.contextData() : null));
  readonly records = computed(() => (this.scoped() ? this.recordsData() : null));
  readonly parent = computed(() =>
    this.classes.confirmed()?.find((c) => c.serverReference === this.classId()),
  );
  readonly localClass = computed(() =>
    this.classes.offerings().find((c) => c.localId === this.classId()),
  );
  readonly classMetadata = computed(() =>
    this.context()?.classes.find(
      (c) => c.reference === this.classId() && c.classVersion === this.parent()?.version,
    ),
  );
  readonly mediaOptions = computed(
    () => this.classMetadata()?.media ?? (this.localClass() ? [this.localClass()!.medium] : []),
  );
  readonly policyError = computed(() => {
    this.preview();
    const duration = this.duration();
    return this.file
      ? videoPolicyError(this.file, duration, this.context()?.policy ?? null)
      : 'Choose a video first.';
  });
  readonly selectedRecord = signal<DemoRecord | null>(null);
  readonly editRecord = signal<DemoRecord | null>(null);
  readonly reviewRights = signal(false);
  readonly reviewConfirmed = signal(false);
  readonly playbackUrl = signal('');
  readonly playbackRecord = signal<DemoRecord | null>(null);
  visible(record: DemoRecord): boolean {
    return demoVisible(record);
  }
  statusLabel(value: string): string {
    return (
      (
        {
          queued: 'Queued for processing',
          processing: 'Processing',
          ready: 'Ready for review',
          failed: 'Processing failed',
          draft: 'Draft',
          pending: 'Pending review',
          'changes-requested': 'Changes requested',
          rejected: 'Rejected',
          approved: 'Approved',
          unpublished: 'Unpublished',
          published: 'Published',
          withdrawn: 'Withdrawn',
        } as Record<string, string>
      )[value] ?? 'Unavailable'
    );
  }
  classTitle(reference: string): string {
    return (
      this.classes.confirmed()?.find((c) => c.serverReference === reference)?.title ?? reference
    );
  }
  private file: File | null = null;
  private epoch = 0;
  private reads = new Subscription();
  private operations = new Subscription();
  private expiry?: ReturnType<typeof setTimeout>;
  private playbackExpiry?: ReturnType<typeof setTimeout>;
  private get read(): Subscription {
    return this.reads;
  }
  private set read(s: Subscription) {
    this.reads.add(s);
  }
  private get operation(): Subscription {
    return this.operations;
  }
  private set operation(s: Subscription) {
    this.operations.add(s);
  }
  private readonly uncertain = new Map<string, string>();
  constructor() {
    let previouslyApproved = this.approved();
    effect(() => {
      const approved = this.approved();
      if (previouslyApproved && !approved) untracked(() => this.clear());
      previouslyApproved = approved;
    });
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    let last = this.account.currentSession(),
      preview = this.account.preview();
    effect(() => {
      const current = this.account.currentSession(),
        local = this.account.preview();
      if (current !== last || local !== preview) {
        last = current;
        preview = local;
        untracked(() => this.clear());
      }
    });
    effect(() => {
      const fingerprint = this.fingerprint(),
        approved = this.approved();
      if (this.source() && this.source() !== fingerprint) untracked(() => this.clear());
      if (this.working() && !approved)
        untracked(() => {
          this.cancel();
          this.message.set('Teacher approval is required for demo submission.');
        });
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private clear(): void {
    this.epoch++;
    this.read?.unsubscribe();
    this.operation?.unsubscribe();
    clearTimeout(this.expiry);
    this.remove();
    this.closePlayback();
    this.contextData.set(null);
    this.recordsData.set(null);
    this.nextCursor.set(null);
    this.owner.set(null);
    this.source.set('');
    this.classId.set('');
    this.title.set('');
    this.medium.set('');
    this.rights.set(false);
    this.closeReview();
    this.editRecord.set(null);
    this.uncertain.clear();
    this.busy.set(false);
    this.working.set(false);
    this.message.set('');
  }
  chooseClass(id: string): void {
    if (this.working()) return;
    this.classId.set(id);
    this.medium.set('');
    this.rights.set(false);
    this.editRecord.set(null);
    this.previewValid.set(false);
    this.remove();
  }
  metadataChanged(): void {
    this.rights.set(false);
    this.reviewConfirmed.set(false);
  }
  select(file?: File): void {
    if (this.working() || !this.account.canEditLocal()) return;
    this.remove();
    this.message.set('');
    if (!file) return;
    if (!file.size || !file.type.startsWith('video/')) {
      this.message.set('Choose a non-empty video file.');
      return;
    }
    if (!this.media.supports(file.type)) {
      this.message.set('This browser cannot preview the selected video format.');
      return;
    }
    try {
      this.file = file;
      this.filename.set(file.name);
      this.preview.set(this.media.create(file));
      this.phase.set('Checking local video');
    } catch {
      this.remove();
      this.message.set('Local video preview is unavailable.');
    }
  }
  metadata(url: string, seconds: number): void {
    if (url !== this.preview() || !url || this.destroy.destroyed) return;
    if (!Number.isFinite(seconds) || seconds <= 0) {
      this.previewFailed(url);
      return;
    }
    this.duration.set(seconds);
    this.previewValid.set(true);
    this.phase.set('Selected locally');
  }
  previewFailed(url: string): void {
    if (url !== this.preview() || !url) return;
    this.previewValid.set(false);
    this.duration.set(null);
    this.phase.set('Local preview failed');
    this.message.set(
      'Video playback failed. Replace the file with a compatible prerecorded video.',
    );
  }
  remove(): void {
    const url = this.preview();
    this.preview.set('');
    if (url) this.media.revoke(url);
    this.file = null;
    this.filename.set('');
    this.duration.set(null);
    this.previewValid.set(false);
    this.rights.set(false);
    this.phase.set('No video selected');
  }
  refresh(cursor: string | null = null): void {
    if (!this.port || !this.account.identity() || this.busy() || this.working()) return;
    if (cursor !== null && cursor !== this.nextCursor()) return;
    const owner = this.account.currentSession(),
      epoch = ++this.epoch,
      source = this.fingerprint();
    this.read.unsubscribe();
    this.reads = new Subscription();
    this.closeReview();
    this.closePlayback();
    this.recordsData.set(null);
    this.nextCursor.set(null);
    this.busy.set(true);
    this.message.set('');
    const current = () =>
      !this.destroy.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      source === this.fingerprint();
    const fail = (error?: unknown) => {
      if ((error as { code?: string })?.code === 'permission-denied') {
        this.clear();
        this.message.set('Demo access denied. Refresh account permissions.');
        return;
      }
      this.busy.set(false);
      this.contextData.set(null);
      this.recordsData.set(null);
      this.message.set('Demo records could not be retrieved. Refresh when available.');
    };
    let got = false;
    try {
      this.read = defer(() => this.port!.readContext())
        .pipe(take(1), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            got = true;
            const c = demoContext(value, this.account.identity()!.id);
            if (
              !c ||
              !c.classes.every((row) =>
                this.classes
                  .confirmed()
                  ?.some(
                    (p) => p.serverReference === row.reference && p.version === row.classVersion,
                  ),
              )
            ) {
              fail();
              return;
            }
            this.owner.set(owner);
            this.source.set(source);
            this.contextData.set(c);
            let listed = false;
            this.read = defer(() => this.port!.list(cursor))
              .pipe(take(1), takeUntilDestroyed(this.destroy))
              .subscribe({
                next: (value) => {
                  if (!current()) return;
                  listed = true;
                  const v = value as {
                    ownerId: string;
                    records: unknown[];
                    nextCursor: string | null;
                  };
                  if (
                    !v ||
                    v.ownerId !== c.ownerId ||
                    !Array.isArray(v.records) ||
                    !(
                      v.nextCursor === null ||
                      (typeof v.nextCursor === 'string' && !!v.nextCursor.trim())
                    )
                  ) {
                    fail();
                    return;
                  }
                  const rows = v.records.map((r) => demoRecord(r, c.ownerId));
                  if (
                    rows.some(
                      (r) =>
                        !r ||
                        !c.classes.some(
                          (p) =>
                            p.reference === r.classReference &&
                            p.subject === r.subject &&
                            p.media.includes(r.medium),
                        ),
                    ) ||
                    new Set(rows.map((r) => r!.reference)).size !== rows.length
                  ) {
                    fail();
                    return;
                  }
                  this.recordsData.set(rows as DemoRecord[]);
                  this.nextCursor.set(v.nextCursor);
                  this.busy.set(false);
                },
                error: (error) => {
                  if (current()) fail(error);
                },
                complete: () => {
                  if (current() && !listed) fail();
                },
              });
          },
          error: (error) => {
            if (current()) fail(error);
          },
          complete: () => {
            if (current() && !got) fail();
          },
        });
    } catch (error) {
      if (current()) fail(error);
    }
  }
  private usable(r: DemoRecord): boolean {
    return (
      !!this.port &&
      this.scoped() &&
      !!this.records()?.includes(r) &&
      !this.working() &&
      !this.busy() &&
      this.uncertain.get(r.reference) !== r.version
    );
  }
  canUpload(): boolean {
    const edit = this.editRecord();
    return (
      !!this.port &&
      this.approved() &&
      !!this.parent() &&
      !!this.classMetadata() &&
      !!this.context()?.rights &&
      !!this.context()?.policy &&
      (!!this.config.apiBaseUrl || this.config.uploadOrigins.length > 0) &&
      this.mediaOptions().includes(this.medium()) &&
      !!this.title().trim() &&
      this.rights() &&
      this.previewValid() &&
      !this.policyError() &&
      !this.working() &&
      !this.busy() &&
      (edit
        ? this.usable(edit) &&
          edit.classReference === this.classId() &&
          edit.permissions.replace &&
          edit.publication !== 'published' &&
          (edit.permissions.editable.includes('title') || this.title() === edit.title) &&
          (edit.permissions.editable.includes('medium') || this.medium() === edit.medium)
        : !!this.classMetadata()?.canCreate) &&
      !this.uncertain.has('new:' + this.classId())
    );
  }
  private begin(): { current: () => boolean; fail: () => void } {
    this.operations.unsubscribe();
    this.operations = new Subscription();
    const epoch = ++this.epoch,
      owner = this.account.currentSession(),
      source = this.fingerprint();
    this.working.set(true);
    this.message.set('');
    return {
      current: () =>
        !this.destroy.destroyed &&
        epoch === this.epoch &&
        owner === this.account.currentSession() &&
        source === this.fingerprint() &&
        this.approved(),
      fail: () => {
        clearTimeout(this.expiry);
        this.operation.unsubscribe();
        this.working.set(false);
        this.phase.set('Operation unconfirmed');
        this.message.set(
          'Operation outcome is unconfirmed. Refresh server status before another attempt.',
        );
      },
    };
  }
  upload(): void {
    if (!this.canUpload()) return;
    const file = this.file!,
      edit = this.editRecord(),
      context = this.context()!,
      parent = this.parent()!;
    const input: DemoInput = {
      ownerId: this.account.identity()!.id,
      classReference: parent.serverReference,
      classVersion: parent.version,
      contextVersion: context.version,
      title: this.title().trim(),
      medium: this.medium(),
      rightsVersion: context.rights!.version,
      rightsAccepted: true,
      target: edit ? { reference: edit.reference, version: edit.version } : null,
    };
    const lock = edit?.reference ?? 'new:' + input.classReference;
    this.uncertain.set(lock, edit?.version ?? context.version);
    const { current, fail } = this.begin();
    this.phase.set('Requesting upload authorization');
    let got = false;
    try {
      this.operation = this.port!.authorizeUpload(input, {
        name: file.name,
        type: file.type,
        size: file.size,
        durationSeconds: this.duration()!,
      })
        .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            got = true;
            const g = value as DemoUploadGrant;
            if (
              !g ||
              g.ownerId !== input.ownerId ||
              g.classReference !== input.classReference ||
              g.targetVersion !== (edit?.version ?? null) ||
              !serverReference(g.demoReference) ||
              !serverReference(g.mediaReference) ||
              !serverReference(g.operationReference) ||
              (edit && g.demoReference !== edit.reference) ||
              !(demoDestination(g.destination, this.config.uploadOrigins) ||
                (this.config.apiBaseUrl &&
                  g.destination === `${this.config.apiBaseUrl}/teacher/demos/${encodeURIComponent(g.demoReference)}/upload`)) ||
              !Number.isFinite(g.expiresAt) ||
              g.expiresAt <= Date.now()
            ) {
              fail();
              return;
            }
            this.phase.set('Uploading video');
            this.loaded.set(0);
            this.total.set(null);
            this.expiry = setTimeout(
              () => {
                if (current()) fail();
              },
              Math.min(g.expiresAt - Date.now(), 2147483647),
            );
            let transferred = false;
            this.operation = defer(() => this.port!.transfer(g, file))
              .pipe(takeUntilDestroyed(this.destroy))
              .subscribe({
                next: (e) => {
                  if (!current() || transferred) return;
                  if (e.kind === 'progress') {
                    if (
                      !Number.isFinite(e.loaded) ||
                      e.loaded < this.loaded() ||
                      e.loaded < 0 ||
                      e.loaded > file.size ||
                      !(e.total === null || (Number.isFinite(e.total) && e.total === file.size))
                    ) {
                      fail();
                      return;
                    }
                    this.loaded.set(e.loaded);
                    this.total.set(e.total);
                  } else if (e.kind === 'transferred') {
                    transferred = true;
                    this.phase.set('Awaiting server processing');
                    let complete = false;
                    this.operation = defer(() => this.port!.completeUpload(g.operationReference, {
                      subject: this.classMetadata()!.subject,
                      medium: input.medium,
                    }))
                      .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
                      .subscribe({
                        next: (value) => {
                          if (!current()) return;
                          complete = true;
                          const r = demoRecord(value, input.ownerId);
                          if (
                            !r ||
                            r.reference !== g.demoReference ||
                            r.mediaReference !== g.mediaReference ||
                            r.classReference !== input.classReference ||
                            r.title !== input.title ||
                            r.medium !== input.medium ||
                            r.subject !== this.classMetadata()?.subject ||
                            r.publication === 'published' ||
                            (edit && r.version === edit.version)
                          ) {
                            fail();
                            return;
                          }
                          clearTimeout(this.expiry);
                          this.working.set(false);
                          this.uncertain.delete(lock);
                          this.recordsData.set(null);
                          this.remove();
                          this.editRecord.set(null);
                          this.phase.set('Upload acknowledged by backend');
                          this.message.set(
                            'Upload acknowledged. Refresh processing and review status; this is not approval or publication.',
                          );
                        },
                        error: () => {
                          if (current()) fail();
                        },
                        complete: () => {
                          if (current() && !complete) fail();
                        },
                      });
                  }
                },
                error: () => {
                  if (current()) fail();
                },
                complete: () => {
                  if (current() && !transferred) fail();
                },
              });
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current() && !got) fail();
          },
        });
    } catch {
      if (current()) fail();
    }
  }
  cancel(): void {
    this.epoch++;
    this.operation?.unsubscribe();
    clearTimeout(this.expiry);
    this.working.set(false);
    this.phase.set('Cancelled locally');
    this.message.set(
      'Local transfer cancelled. Server asset removal is not confirmed. Refresh status before retrying.',
    );
  }
  canReview(r: DemoRecord): boolean {
    return (
      this.usable(r) &&
      this.approved() &&
      r.processing === 'ready' &&
      r.durationSeconds !== null &&
      !!this.context()?.rights &&
      (r.permissions.submit || r.permissions.resubmit)
    );
  }
  openReview(r: DemoRecord): void {
    if (!this.canReview(r)) return;
    this.selectedRecord.set(r);
    this.reviewRights.set(false);
    this.reviewConfirmed.set(false);
  }
  closeReview(): void {
    this.selectedRecord.set(null);
    this.reviewRights.set(false);
    this.reviewConfirmed.set(false);
  }
  submitReview(): void {
    const r = this.selectedRecord();
    if (!r || !this.canReview(r) || !this.reviewRights() || !this.reviewConfirmed()) return;
    const rights = this.context()!.rights!;
    this.mutate(
      r,
      () =>
        this.port!.submitReview(
          r.reference,
          r.version,
          { version: rights.version, accepted: true },
          r.permissions.resubmit,
        ),
      'review',
    );
  }
  edit(r: DemoRecord): void {
    if (
      !this.usable(r) ||
      !this.approved() ||
      r.publication === 'published' ||
      (!r.permissions.editable.length && !r.permissions.replace)
    )
      return;
    this.remove();
    this.editRecord.set(r);
    this.classId.set(r.classReference);
    this.title.set(r.title);
    this.medium.set(r.medium);
    this.rights.set(false);
  }
  canSave(): boolean {
    const r = this.editRecord();
    return (
      !!r &&
      this.usable(r) &&
      this.approved() &&
      r.classReference === this.classId() &&
      r.publication !== 'published' &&
      !!this.context()?.rights &&
      this.rights() &&
      !this.file &&
      !!this.title().trim() &&
      this.mediaOptions().includes(this.medium()) &&
      ((r.permissions.editable.includes('title') && this.title().trim() !== r.title) ||
        (r.permissions.editable.includes('medium') && this.medium() !== r.medium)) &&
      (!r.permissions.editable.includes('title') ? this.title() === r.title : true) &&
      (!r.permissions.editable.includes('medium') ? this.medium() === r.medium : true)
    );
  }
  save(): void {
    if (!this.canSave()) return;
    const r = this.editRecord()!,
      changes: { title?: string; medium?: string } = {};
    if (r.permissions.editable.includes('title')) changes.title = this.title().trim();
    if (r.permissions.editable.includes('medium')) changes.medium = this.medium();
    const rights = this.context()!.rights!;
    this.mutate(
      r,
      () =>
        this.port!.update(r.reference, r.version, changes, {
          version: rights.version,
          accepted: true,
        }),
      'edit',
      changes,
    );
  }
  private mutate(
    r: DemoRecord,
    request: () => Observable<unknown>,
    kind: 'review' | 'edit',
    changes: { title?: string; medium?: string } = {},
  ): void {
    this.uncertain.set(r.reference, r.version);
    const { current, fail } = this.begin();
    let got = false;
    try {
      this.operation = request()
        .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            got = true;
            const v = value as { baseVersion: string; record: unknown };
            const updated = demoRecord(v?.record, r.ownerId);
            if (
              !v ||
              v.baseVersion !== r.version ||
              !updated ||
              updated.reference !== r.reference ||
              updated.classReference !== r.classReference ||
              updated.mediaReference !== r.mediaReference ||
              updated.version === r.version ||
              updated.subject !== r.subject ||
              updated.title !== (changes.title ?? r.title) ||
              updated.medium !== (changes.medium ?? r.medium) ||
              (kind === 'review' && updated.review !== 'pending') ||
              updated.publication !== r.publication ||
              (kind === 'edit' &&
                (updated.review !== r.review ||
                  updated.feedback !== r.feedback ||
                  updated.auditReference !== r.auditReference ||
                  updated.reviewedAt !== r.reviewedAt))
            ) {
              fail();
              return;
            }
            this.working.set(false);
            this.closeReview();
            this.editRecord.set(null);
            this.rights.set(false);
            this.recordsData.set(null);
            this.message.set(
              'Backend confirmed the change. Refresh demo status. Admin review and publication remain independent.',
            );
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current() && !got) fail();
          },
        });
    } catch {
      if (current()) fail();
    }
  }
  canPlayback(r: DemoRecord): boolean {
    return this.usable(r) && r.permissions.playback && this.config.playbackOrigins.length > 0;
  }
  play(r: DemoRecord): void {
    if (!this.canPlayback(r)) return;
    this.closePlayback();
    const epoch = this.epoch,
      owner = this.account.currentSession();
    let got = false;
    this.busy.set(true);
    const current = () =>
      !this.destroy.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      this.records()?.includes(r) === true;
    const fail = () => {
      this.busy.set(false);
      this.message.set('Authorized demo playback is unavailable.');
    };
    try {
      this.read = defer(() => this.port!.playback(r.reference, r.version))
        .pipe(take(1), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            got = true;
            const v = value as {
              ownerId: string;
              demoReference: string;
              version: string;
              url: string;
              expiresAt: number;
            };
            if (
              !v ||
              v.ownerId !== r.ownerId ||
              v.demoReference !== r.reference ||
              v.version !== r.version ||
              !((this.config.apiBaseUrl && typeof v.url === 'string' &&
                  v.url.startsWith(`${this.config.apiBaseUrl}/demos/${encodeURIComponent(r.reference)}/stream?token=`)) ||
                demoDestination(v.url, this.config.playbackOrigins)) ||
              !Number.isFinite(v.expiresAt) ||
              v.expiresAt <= Date.now()
            ) {
              fail();
              return;
            }
            this.busy.set(false);
            this.playbackRecord.set(r);
            this.playbackUrl.set(v.url);
            this.playbackExpiry = setTimeout(
              () => {
                this.closePlayback();
                this.message.set('Authorized demo playback expired. Request access again.');
              },
              Math.min(v.expiresAt - Date.now(), 2147483647),
            );
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current() && !got) fail();
          },
        });
    } catch {
      if (current()) fail();
    }
  }
  closePlayback(): void {
    clearTimeout(this.playbackExpiry);
    this.playbackUrl.set('');
    this.playbackRecord.set(null);
  }
  playbackFailed(url: string): void {
    if (url !== this.playbackUrl()) return;
    this.closePlayback();
    this.message.set('Authorized demo playback is unavailable.');
  }
}
