import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, defer, take, timeout } from 'rxjs';
import { TeacherClasses } from './class-management.service';
import { serverReference } from './class-change.model';
import {
  LearningMaterial,
  MATERIAL_CONFIG,
  MaterialAccessGrant,
  MaterialContext,
  MaterialInput,
  MaterialUploadGrant,
  TEACHER_MATERIAL_PORT,
  distributable,
  learningMaterial,
  materialContext,
  materialDestination,
  pdfScreen,
  preservesVersions,
} from './learning-material.model';
@Injectable()
export class TeacherLearningMaterials {
  readonly classes = inject(TeacherClasses);
  readonly account = this.classes.account;
  private readonly port = inject(TEACHER_MATERIAL_PORT);
  private readonly config = inject(MATERIAL_CONFIG);
  private readonly destroy = inject(DestroyRef);
  readonly available = !!this.port;
  readonly classId = signal('');
  readonly title = signal('');
  readonly medium = signal('');
  readonly visibility = signal('');
  readonly filename = signal('');
  readonly fileSize = signal<number | null>(null);
  readonly bytes = signal<Uint8Array | null>(null);
  readonly previewValid = signal(false);
  readonly busy = signal(false);
  readonly working = signal(false);
  readonly message = signal('');
  readonly phase = signal('No PDF selected');
  readonly loaded = signal(0);
  readonly total = signal<number | null>(null);
  private readonly contextData = signal<MaterialContext | null>(null);
  private readonly data = signal<LearningMaterial[] | null>(null);
  private readonly owner = signal<ReturnType<typeof this.account.currentSession>>(null);
  private readonly stamp = signal('');
  readonly cursor = signal<string | null>(null);
  readonly search = signal('');
  readonly filter = signal('');
  readonly replacement = signal<LearningMaterial | null>(null);
  readonly confirmation = signal<{
    record: LearningMaterial;
    action: 'publish' | 'archive';
    version: string;
  } | null>(null);
  readonly reason = signal('');
  readonly publishVisibility = signal('');
  readonly accessBytes = signal<Uint8Array | null>(null);
  readonly accessName = signal('');
  readonly accessPurpose = signal<'preview' | 'download'>('preview');
  private file: File | null = null;
  private epoch = 0;
  private fileEpoch = 0;
  private reader?: FileReader;
  private requests = new Subscription();
  private operations = new Subscription();
  private expiry?: ReturnType<typeof setTimeout>;
  private accessExpiry?: ReturnType<typeof setTimeout>;
  private accessExpiresAt = 0;
  private readonly urls = new Set<string>();
  private readonly locks = new Map<string, string>();
  private source(): string {
    return JSON.stringify(this.classes.confirmed());
  }
  private scoped(): boolean {
    return (
      !!this.account.identity() &&
      this.owner() === this.account.currentSession() &&
      this.stamp() === this.source()
    );
  }
  readonly context = computed(() => (this.scoped() ? this.contextData() : null));
  readonly records = computed(() => (this.scoped() ? this.data() : null));
  readonly parent = computed(() =>
    this.classes.confirmed()?.find((c) => c.serverReference === this.classId()),
  );
  readonly localClass = computed(() =>
    this.classes.offerings().find((c) => c.localId === this.classId()),
  );
  readonly metadata = computed(() =>
    this.context()?.classes.find(
      (c) => c.reference === this.classId() && c.classRevision === this.parent()?.version,
    ),
  );
  readonly media = computed(
    () => this.metadata()?.media ?? (this.localClass() ? [this.localClass()!.medium] : []),
  );
  readonly filtered = computed(() =>
    (this.records() ?? []).filter(
      (r) =>
        (!this.search() ||
          r.title.toLocaleLowerCase().includes(this.search().trim().toLocaleLowerCase())) &&
        (!this.filter() || r.status === this.filter()),
    ),
  );
  readonly policyMessage = computed(() => {
    this.bytes();
    const p = this.context()?.policy;
    if (!p) return 'Approved resource upload policy is unavailable. PDF preview only.';
    if (!p.pdfAllowed) return 'The approved policy does not permit PDF uploads.';
    if (p.maxBytes !== null && this.fileSize() !== null && this.fileSize()! > p.maxBytes)
      return 'PDF exceeds the approved file size limit.';
    return '';
  });
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    let previous = this.account.currentSession(),
      preview = this.account.preview();
    effect(() => {
      const owner = this.account.currentSession(),
        local = this.account.preview();
      if (owner !== previous || local !== preview) {
        previous = owner;
        preview = local;
        untracked(() => this.clear());
      }
    });
    effect(() => {
      if (this.stamp() && this.stamp() !== this.source()) untracked(() => this.clear());
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private clear(): void {
    this.epoch++;
    this.requests.unsubscribe();
    this.operations.unsubscribe();
    clearTimeout(this.expiry);
    this.remove();
    this.closeAccess();
    this.data.set(null);
    this.contextData.set(null);
    this.owner.set(null);
    this.stamp.set('');
    this.cursor.set(null);
    this.replacement.set(null);
    this.closeConfirmation();
    this.classId.set('');
    this.title.set('');
    this.medium.set('');
    this.visibility.set('');
    this.search.set('');
    this.filter.set('');
    this.locks.clear();
    this.busy.set(false);
    this.working.set(false);
    this.message.set('');
  }
  chooseClass(id: string): void {
    if (this.working()) return;
    this.classId.set(id);
    this.medium.set('');
    this.visibility.set('');
    this.replacement.set(null);
    this.remove();
  }
  private readFile(file: Blob): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      this.reader = reader;
      reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
      reader.onerror = () => reject(new Error('Read failed'));
      reader.onabort = () => reject(new Error('Cancelled'));
      reader.readAsArrayBuffer(file);
    });
  }
  async select(file?: File): Promise<void> {
    if (this.working() || !this.account.canEditLocal()) return;
    this.remove();
    this.message.set('');
    if (!file) return;
    const generation = this.fileEpoch;
    if (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name) || !file.size) {
      this.message.set(
        'Choose a non-empty PDF with a matching file type and extension. Notes and slides are not supported yet.',
      );
      return;
    }
    this.phase.set('Checking PDF');
    try {
      const bytes = await this.readFile(file);
      if (generation !== this.fileEpoch || this.destroy.destroyed) return;
      const error = pdfScreen(bytes);
      if (error) {
        this.message.set(error);
        this.phase.set('PDF validation failed');
        return;
      }
      this.file = file;
      this.filename.set(file.name);
      this.fileSize.set(file.size);
      this.bytes.set(bytes);
      this.phase.set('PDF selected locally');
    } catch {
      if (generation === this.fileEpoch) {
        this.phase.set('PDF validation failed');
        this.message.set('PDF could not be read. Select the file again.');
      }
    }
  }
  previewReady(bytes: Uint8Array): void {
    if (bytes === this.bytes()) {
      this.previewValid.set(true);
      this.phase.set('PDF preview ready');
    }
  }
  previewFailed(bytes: Uint8Array): void {
    if (bytes === this.bytes()) {
      this.previewValid.set(false);
      this.phase.set('PDF preview unavailable');
      this.message.set('PDF preview is unavailable. Replace the file or use a supported browser.');
    }
  }
  remove(): void {
    this.fileEpoch++;
    this.reader?.abort();
    this.reader = undefined;
    this.file = null;
    this.bytes.set(null);
    this.filename.set('');
    this.fileSize.set(null);
    this.previewValid.set(false);
    this.phase.set('No PDF selected');
  }
  refresh(cursor: string | null = null): void {
    if (
      !this.port ||
      !this.account.identity() ||
      this.busy() ||
      this.working() ||
      (cursor !== null && cursor !== this.cursor())
    )
      return;
    this.epoch++;
    this.requests.unsubscribe();
    this.requests = new Subscription();
    this.closeConfirmation();
    this.closeAccess();
    this.replacement.set(null);
    this.data.set(null);
    this.cursor.set(null);
    this.busy.set(true);
    this.message.set('');
    const epoch = this.epoch,
      owner = this.account.currentSession(),
      source = this.source();
    let got = false;
    const current = () =>
      !this.destroy.destroyed &&
      epoch === this.epoch &&
      owner === this.account.currentSession() &&
      source === this.source();
    const fail = (error?: unknown) => {
      if ((error as { code?: string })?.code === 'permission-denied') {
        this.clear();
        this.message.set('Learning material access denied. Refresh account permissions.');
        return;
      }
      this.busy.set(false);
      this.contextData.set(null);
      this.data.set(null);
      this.message.set('Learning materials could not be retrieved. Refresh when available.');
    };
    this.requests.add(
      defer(() => this.port!.context())
        .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            got = true;
            const c = materialContext(value, this.account.identity()!.id);
            if (
              !c ||
              !c.canManage ||
              !c.classes.every((row) =>
                this.classes
                  .confirmed()
                  ?.some(
                    (p) => p.serverReference === row.reference && p.version === row.classRevision,
                  ),
              )
            ) {
              fail({ code: 'permission-denied' });
              return;
            }
            this.owner.set(owner);
            this.stamp.set(source);
            this.contextData.set(c);
            let listed = false;
            this.requests.add(
              defer(() => this.port!.list(cursor))
                .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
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
                    const rows = v.records.map((r) => learningMaterial(r, c.ownerId));
                    if (
                      rows.some(
                        (r) =>
                          !r ||
                          !c.classes.some(
                            (p) =>
                              p.reference === r.classReference &&
                              p.subject === r.subject &&
                              p.media.includes(r.medium) &&
                              p.visibility.some((o) => o.key === r.visibilityKey),
                          ),
                      ) ||
                      new Set(rows.map((r) => r!.reference)).size !== rows.length
                    ) {
                      fail();
                      return;
                    }
                    this.data.set(rows as LearningMaterial[]);
                    this.cursor.set(v.nextCursor);
                    this.busy.set(false);
                  },
                  error: (e) => {
                    if (current()) fail(e);
                  },
                  complete: () => {
                    if (current() && !listed) fail();
                  },
                }),
            );
          },
          error: (e) => {
            if (current()) fail(e);
          },
          complete: () => {
            if (current() && !got) fail();
          },
        }),
    );
  }
  private usable(r: LearningMaterial): boolean {
    return (
      !!this.port &&
      this.scoped() &&
      !!this.context()?.canManage &&
      !!this.records()?.includes(r) &&
      !this.busy() &&
      !this.working() &&
      this.locks.get(r.reference) !== r.revision
    );
  }
  canUpload(): boolean {
    const r = this.replacement();
    return (
      !!this.port &&
      !!this.account.identity() &&
      !!this.context()?.canManage &&
      !!this.parent() &&
      !!this.metadata() &&
      this.media().includes(this.medium()) &&
      !!this.title().trim() &&
      !!this.metadata()?.visibility.some((o) => o.key === this.visibility()) &&
      !!this.file &&
      this.previewValid() &&
      !this.policyMessage() &&
      (!!this.config.apiBaseUrl || this.config.uploadOrigins.length > 0) &&
      !this.busy() &&
      !this.working() &&
      (r
        ? this.usable(r) &&
          r.permissions.replace &&
          distributable(r) &&
          r.classReference === this.classId() &&
          r.title === this.title() &&
          r.medium === this.medium() &&
          r.visibilityKey === this.visibility()
        : !!this.metadata()?.canCreate) &&
      !this.locks.has('new:' + this.classId())
    );
  }
  replace(r: LearningMaterial): void {
    if (!this.usable(r) || !r.permissions.replace || !distributable(r)) return;
    this.remove();
    this.replacement.set(r);
    this.classId.set(r.classReference);
    this.title.set(r.title);
    this.medium.set(r.medium);
    this.visibility.set(r.visibilityKey);
  }
  private begin(): { current: () => boolean; fail: (error?: unknown) => void } {
    this.epoch++;
    this.operations.unsubscribe();
    this.operations = new Subscription();
    const epoch = this.epoch,
      owner = this.account.currentSession(),
      source = this.source();
    this.working.set(true);
    this.message.set('');
    return {
      current: () =>
        !this.destroy.destroyed &&
        epoch === this.epoch &&
        owner === this.account.currentSession() &&
        source === this.source() &&
        !!this.context()?.canManage,
      fail: (error?: unknown) => {
        if ((error as { code?: string })?.code === 'permission-denied') {
          this.clear();
          this.message.set('Learning material access denied. Refresh account permissions.');
          return;
        }
        this.operations.unsubscribe();
        clearTimeout(this.expiry);
        this.working.set(false);
        this.phase.set('Resource operation unconfirmed');
        this.message.set(
          'Resource operation outcome is unconfirmed. Refresh authoritative status before retrying.',
        );
      },
    };
  }
  upload(): void {
    if (!this.canUpload()) return;
    const r = this.replacement(),
      c = this.context()!,
      p = this.parent()!,
      file = this.file!;
    const input: MaterialInput = {
      ownerId: this.account.identity()!.id,
      classReference: p.serverReference,
      classRevision: p.version,
      contextRevision: c.revision,
      title: this.title().trim(),
      medium: this.medium(),
      type: 'pdf',
      visibilityKey: this.visibility(),
      target: r ? { reference: r.reference, revision: r.revision } : null,
    };
    const subject = this.metadata()!.subject;
    const query = new URLSearchParams({ title: input.title, fileName: file.name });
    const platformDestination = this.config.apiBaseUrl &&
      `${this.config.apiBaseUrl}/teacher/classes/${encodeURIComponent(input.classReference)}/materials?${query}`;
    const lock = r?.reference ?? 'new:' + p.serverReference;
    this.locks.set(lock, r?.revision ?? c.revision);
    const { current, fail } = this.begin();
    this.phase.set('Requesting private upload');
    let authorized = false;
    this.operations.add(
      defer(() =>
        this.port!.authorizeUpload(input, {
          name: file.name,
          size: file.size,
          mime: 'application/pdf',
        }),
      )
        .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            authorized = true;
            const g = value as MaterialUploadGrant;
            if (
              !g ||
              g.ownerId !== input.ownerId ||
              g.classReference !== input.classReference ||
              g.baseRevision !== (r?.revision ?? null) ||
              ![g.resourceReference, g.versionReference, g.operationReference].every(
                serverReference,
              ) ||
              (r &&
                (g.resourceReference !== r.reference ||
                  r.versions.some((v) => v.reference === g.versionReference))) ||
              (g.platformUpload
                ? !!r || !platformDestination || g.destination !== platformDestination
                : !materialDestination(g.destination, this.config.uploadOrigins)) ||
              !Number.isFinite(g.expiresAt) ||
              g.expiresAt <= Date.now()
            ) {
              fail();
              return;
            }
            this.expiry = setTimeout(
              () => {
                if (current()) fail();
              },
              Math.min(g.expiresAt - Date.now(), 2147483647),
            );
            this.phase.set('Uploading private PDF');
            this.loaded.set(0);
            this.total.set(null);
            let transferred = false;
            this.operations.add(
              defer(() => this.port!.transfer(g, file, { subject, medium: input.medium }))
                .pipe(takeUntilDestroyed(this.destroy))
                .subscribe({
                  next: (e) => {
                    if (!current() || transferred) return;
                    if (e.kind === 'progress') {
                      if (
                        !Number.isFinite(e.loaded) ||
                        e.loaded < 0 ||
                        e.loaded < this.loaded() ||
                        e.loaded > file.size ||
                        !(e.total === null || e.total === file.size)
                      ) {
                        fail();
                        return;
                      }
                      this.loaded.set(e.loaded);
                      this.total.set(e.total);
                    } else if (e.kind === 'saved' && g.platformUpload) {
                      transferred = true;
                      const record = learningMaterial(e.record, input.ownerId);
                      if (!record || record.classReference !== input.classReference ||
                        record.title !== input.title || record.subject !== subject ||
                        record.medium !== input.medium || record.visibilityKey !== input.visibilityKey ||
                        record.status !== 'published' || record.versions[0]?.size !== file.size ||
                        record.versions[0]?.fileName !== file.name) {
                        fail();
                        return;
                      }
                      clearTimeout(this.expiry);
                      this.working.set(false);
                      this.locks.delete(lock);
                      this.remove();
                      this.data.set(null);
                      this.message.set('The file was saved for enrolled students.');
                    } else if (e.kind === 'transferred' && !g.platformUpload) {
                      transferred = true;
                      this.phase.set('Awaiting file scan status');
                      let completed = false;
                      this.operations.add(
                        defer(() => this.port!.completeUpload(g.operationReference))
                          .pipe(
                            take(1),
                            timeout({ first: 30000 }),
                            takeUntilDestroyed(this.destroy),
                          )
                          .subscribe({
                            next: (value) => {
                              if (!current()) return;
                              completed = true;
                              const v = value as { baseRevision: string | null; record: unknown };
                              const record = learningMaterial(v?.record, input.ownerId),
                                version = record?.versions.find(
                                  (v) => v.reference === g.versionReference,
                                );
                              if (
                                !v ||
                                v.baseRevision !== g.baseRevision ||
                                !record ||
                                record.reference !== g.resourceReference ||
                                record.classReference !== input.classReference ||
                                record.currentVersion !== g.versionReference ||
                                record.title !== input.title ||
                                record.medium !== input.medium ||
                                record.visibilityKey !== input.visibilityKey ||
                                record.subject !== this.metadata()?.subject ||
                                !version ||
                                version.size !== file.size ||
                                (r
                                  ? record.revision === r.revision ||
                                    !preservesVersions(r, record) ||
                                    record.publishedVersion !== r.publishedVersion ||
                                    record.status !== r.status ||
                                    version.parentVersion !== r.currentVersion
                                  : record.status !== 'draft' || record.publishedVersion !== null)
                              ) {
                                fail();
                                return;
                              }
                              clearTimeout(this.expiry);
                              this.working.set(false);
                              this.locks.delete(lock);
                              this.remove();
                              this.replacement.set(null);
                              this.data.set(null);
                              this.message.set(
                                'Private upload acknowledged. Refresh scanning and version status; the file is not automatically published.',
                              );
                            },
                            error: (error) => {
                              if (current()) fail(error);
                            },
                            complete: () => {
                              if (current() && !completed) fail();
                            },
                          }),
                      );
                    }
                  },
                  error: (error) => {
                    if (current()) fail(error);
                  },
                  complete: () => {
                    if (current() && !transferred) fail();
                  },
                }),
            );
          },
          error: (error) => {
            if (current()) fail(error);
          },
          complete: () => {
            if (current() && !authorized) fail();
          },
        }),
    );
  }
  cancel(): void {
    this.epoch++;
    this.operations.unsubscribe();
    clearTimeout(this.expiry);
    this.working.set(false);
    this.phase.set('Resource operation cancelled locally');
    this.message.set(
      'Local resource operation cancelled. Server file deletion is not confirmed. Refresh status.',
    );
  }
  canPublish(r: LearningMaterial, version: string): boolean {
    return (
      this.usable(r) &&
      distributable(r) &&
      r.permissions.publish.includes(version) &&
      r.versions.some((v) => v.reference === version && v.scan === 'clean')
    );
  }
  canArchive(r: LearningMaterial): boolean {
    return this.usable(r) && distributable(r) && r.permissions.archive && !!r.archivePolicy;
  }
  open(r: LearningMaterial, action: 'publish' | 'archive', version = r.currentVersion ?? ''): void {
    if (action === 'publish' ? !this.canPublish(r, version) : !this.canArchive(r)) return;
    this.confirmation.set({ record: r, action, version });
    this.reason.set('');
    this.publishVisibility.set(r.visibilityKey);
  }
  closeConfirmation(): void {
    this.confirmation.set(null);
    this.reason.set('');
    this.publishVisibility.set('');
  }
  validConfirmation(): boolean {
    const c = this.confirmation();
    if (!c) return false;
    if (c.action === 'publish')
      return (
        this.canPublish(c.record, c.version) &&
        !!this.context()
          ?.classes.find((p) => p.reference === c.record.classReference)
          ?.visibility.some((o) => o.key === this.publishVisibility())
      );
    const policy = c.record.archivePolicy!,
      reason = this.reason().trim();
    return (
      this.canArchive(c.record) &&
      reason.length <= policy.max &&
      (!policy.reasonRequired || reason.length >= policy.min)
    );
  }
  confirm(): void {
    const c = this.confirmation();
    if (!c || !this.validConfirmation()) return;
    const r = c.record,
      visibility = this.publishVisibility(),
      reason = this.reason().trim();
    this.locks.set(r.reference, r.revision);
    const { current, fail } = this.begin();
    let responded = false;
    this.operations.add(
      defer(() =>
        c.action === 'publish'
          ? this.port!.publish(r.reference, r.revision, c.version, visibility)
          : this.port!.archive(r.reference, r.revision, reason),
      )
        .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const v = value as { baseRevision: string; record?: unknown; archivedReference?: string },
              updated = learningMaterial(v?.record, r.ownerId);
            const archiveAcknowledged = c.action === 'archive' && v?.baseRevision === r.revision &&
              v.archivedReference === r.reference;
            if (
              !archiveAcknowledged && (!v ||
              v.baseRevision !== r.revision ||
              !updated ||
              updated.reference !== r.reference ||
              updated.revision === r.revision ||
              updated.classReference !== r.classReference ||
              updated.title !== r.title ||
              updated.medium !== r.medium ||
              updated.subject !== r.subject ||
              updated.currentVersion !== r.currentVersion ||
              !preservesVersions(r, updated) ||
              updated.versions.length !== r.versions.length ||
              (c.action === 'publish'
                ? updated.status !== 'published' ||
                  updated.publishedVersion !== c.version ||
                  updated.visibilityKey !== visibility ||
                  !updated.versions.some((v) => v.reference === c.version && v.scan === 'clean')
                : updated.status !== 'archived' || updated.publishedVersion !== r.publishedVersion))
            ) {
              fail();
              return;
            }
            this.working.set(false);
            this.closeConfirmation();
            this.closeAccess();
            this.data.set(null);
            this.message.set(
              c.action === 'publish'
                ? 'Backend confirmed resource publication. Refresh authoritative records.'
                : 'Backend confirmed resource archive. New access is disabled; previously downloaded copies cannot be recalled by this page.',
            );
          },
          error: (error) => {
            if (current()) fail(error);
          },
          complete: () => {
            if (current() && !responded) fail();
          },
        }),
    );
  }
  canAccess(r: LearningMaterial, version: string): boolean {
    return (
      this.usable(r) &&
      distributable(r) &&
      r.permissions.access.includes(version) &&
      r.versions.some((v) => v.reference === version && v.scan === 'clean') &&
      this.config.accessOrigins.length > 0
    );
  }
  access(r: LearningMaterial, versionReference: string, purpose: 'preview' | 'download'): void {
    if (!this.canAccess(r, versionReference)) return;
    const version = r.versions.find((v) => v.reference === versionReference)!;
    this.closeAccess();
    const { current, fail } = this.begin();
    let authorized = false;
    this.operations.add(
      defer(() => this.port!.authorizeAccess(r.reference, r.revision, versionReference, purpose))
        .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            authorized = true;
            const g = value as MaterialAccessGrant;
            if (
              !g ||
              g.ownerId !== r.ownerId ||
              g.resourceReference !== r.reference ||
              g.revision !== r.revision ||
              g.versionReference !== versionReference ||
              g.purpose !== purpose ||
              !materialDestination(g.url, this.config.accessOrigins) ||
              !Number.isFinite(g.expiresAt) ||
              g.expiresAt <= Date.now()
            ) {
              fail();
              return;
            }
            let received = false;
            this.operations.add(
              defer(() => this.port!.readAccess(g))
                .pipe(take(1), timeout({ first: 30000 }), takeUntilDestroyed(this.destroy))
                .subscribe({
                  next: (blob) => {
                    if (!current()) return;
                    received = true;
                    if (
                      !(blob instanceof Blob) ||
                      blob.type !== 'application/pdf' ||
                      blob.size !== version.size
                    ) {
                      fail();
                      return;
                    }
                    void this.readFile(blob)
                      .then((bytes) => {
                        if (!current()) return;
                        if (g.expiresAt <= Date.now() || pdfScreen(bytes)) {
                          fail();
                          return;
                        }
                        this.accessExpiresAt = g.expiresAt;
                        this.accessName.set(version.fileName);
                        this.accessPurpose.set(purpose);
                        this.accessBytes.set(bytes);
                        this.working.set(false);
                        this.accessExpiry = setTimeout(
                          () => {
                            this.closeAccess();
                            this.message.set(
                              'Protected resource access expired. Request access again.',
                            );
                          },
                          Math.min(g.expiresAt - Date.now(), 2147483647),
                        );
                      })
                      .catch(() => {
                        if (current()) fail();
                      });
                  },
                  error: (error) => {
                    if (current()) fail(error);
                  },
                  complete: () => {
                    if (current() && !received) fail();
                  },
                }),
            );
          },
          error: (error) => {
            if (current()) fail(error);
          },
          complete: () => {
            if (current() && !authorized) fail();
          },
        }),
    );
  }
  download(): void {
    const bytes = this.accessBytes();
    if (!bytes || this.accessPurpose() !== 'download' || Date.now() >= this.accessExpiresAt) return;
    const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: 'application/pdf' }));
    this.urls.add(url);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.accessName();
    a.click();
    setTimeout(() => {
      if (this.urls.delete(url)) URL.revokeObjectURL(url);
    }, 0);
  }
  closeAccess(): void {
    clearTimeout(this.accessExpiry);
    this.accessBytes.set(null);
    this.accessName.set('');
    this.accessExpiresAt = 0;
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.urls.clear();
  }
  classTitle(id: string): string {
    return this.classes.confirmed()?.find((c) => c.serverReference === id)?.title ?? id;
  }
  label(key: string): string {
    return (
      (
        {
          pending: 'Scan pending',
          clean: 'Scan confirmed clean',
          failed: 'Scan failed',
          quarantined: 'Quarantined',
          revoked: 'Revoked',
          unavailable: 'Unavailable',
          draft: 'Draft',
          published: 'Published',
          archived: 'Archived',
          withdrawn: 'Withdrawn',
        } as Record<string, string>
      )[key] ?? 'Unavailable'
    );
  }
}
