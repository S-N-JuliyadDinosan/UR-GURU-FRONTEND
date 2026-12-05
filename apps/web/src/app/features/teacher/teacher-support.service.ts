import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Observable, Subscription, defer, take, timeout } from 'rxjs';
import { TeacherClock } from './teacher-clock.service';
import {
  SupportKind,
  HistoryKind,
  SupportContext,
  SupportPage,
  SupportCase,
  SafetyDetail,
  SupportDraft,
  SupportInput,
  SupportReceipt,
  TEACHER_SUPPORT_PORT,
  emptySupportDraft,
  supportContext,
  supportPage,
  safetyDetail,
  validSupportInput,
  supportReceipt,
  supportInstant,
  supportKinds,
} from './teacher-support.model';
export type SupportLoad =
  'unavailable' | 'unauthorized' | 'loading' | 'ready' | 'error' | 'invalid' | 'denied' | 'limited';
export type SupportOperation =
  | 'idle'
  | 'checking'
  | 'pending'
  | 'uncertain'
  | 'reconciling'
  | 'confirmed'
  | 'not-applied'
  | 'check-failed'
  | 'context-changed';
type Owner = ReturnType<SessionService['current']>;
@Injectable({ providedIn: 'root' })
export class TeacherSupport {
  private readonly session = inject(SessionService);
  private readonly port = inject(TEACHER_SUPPORT_PORT);
  private readonly destroy = inject(DestroyRef);
  private readonly clock = inject(TeacherClock);
  readonly available = !!this.port;
  readonly canReconcile = !!this.port?.reconcile;
  private owner = signal<Owner>(null);
  private revoked = signal<Owner>(null);
  readonly authenticated = computed(() => {
    this.clock.now();
    return validTeacherSession(this.session.current?.() ?? null);
  });
  private active = computed(
    () =>
      this.authenticated() &&
      this.owner() === this.session.current?.() &&
      this.revoked() !== this.owner(),
  );
  private metadata = signal<SupportContext | null>(null);
  readonly context = computed(() => (this.active() ? this.metadata() : null));
  private channel = signal<SupportKind>('support');
  readonly kind = this.channel.asReadonly();
  private drafts = signal<Record<SupportKind, SupportDraft>>({
    support: emptySupportDraft(),
    complaint: emptySupportDraft(),
    safety: emptySupportDraft(),
    privacy: emptySupportDraft(),
  });
  readonly draft = computed(() =>
    this.active() ? this.drafts()[this.kind()] : emptySupportDraft(),
  );
  private records = signal<SupportPage | null>(null);
  readonly history = computed(() => (this.active() ? this.records() : null));
  private chosen = signal<SupportCase | null>(null);
  readonly selected = computed(() => (this.active() ? this.chosen() : null));
  private safeDetails = signal<SafetyDetail | null>(null);
  readonly detail = computed(() => (this.active() ? this.safeDetails() : null));
  private confirmation = signal<SupportReceipt | null>(null);
  readonly receipt = computed(() => (this.active() ? this.confirmation() : null));
  private contextState = signal<SupportLoad>('unavailable');
  private historyState = signal<SupportLoad>('unavailable');
  private detailState = signal<SupportLoad>('unavailable');
  private exposed(s: SupportLoad): SupportLoad {
    return !this.authenticated()
      ? 'unauthorized'
      : this.revoked() === this.session.current?.()
        ? 'denied'
        : !this.available
          ? 'unavailable'
          : s;
  }
  readonly state = computed(() => this.exposed(this.contextState()));
  readonly listState = computed(() => this.exposed(this.historyState()));
  readonly safetyState = computed(() => this.exposed(this.detailState()));
  readonly policy = computed(() => this.context()?.channels[this.kind()] ?? null);
  readonly canCreate = computed(
    () =>
      this.state() === 'ready' &&
      !!this.policy()?.create &&
      !!this.port?.submit &&
      !!this.policy()?.descriptionLimit &&
      (!this.policy()?.titleRequired || !!this.policy()?.titleLimit) &&
      !!this.policy()?.categories.length &&
      (this.kind() !== 'privacy' || !!this.context()?.privacyNotice),
  );
  readonly canRead = computed(
    () =>
      this.state() === 'ready' &&
      this.kind() !== 'privacy' &&
      !!this.policy()?.read &&
      !!this.port?.readOwn,
  );
  readonly operation = signal<SupportOperation>('idle');
  readonly locked = computed(() =>
    ['checking', 'pending', 'uncertain', 'reconciling'].includes(this.operation()),
  );
  readonly message = signal('');
  private retry = signal<string | null>(null);
  readonly retryAt = this.retry.asReadonly();
  readonly mayRetry = computed(
    () => !this.retry() || this.clock.now() >= Date.parse(this.retry()!),
  );
  private search = signal('');
  readonly loadedSearch = this.search.asReadonly();
  private cursor = signal<string | null>(null);
  private pages: (string | null)[] = [];
  private visited = new Set<string>();
  readonly hasPrevious = signal(false);
  private requests: {
    context?: Subscription;
    history?: Subscription;
    detail?: Subscription;
    check?: Subscription;
    mutation?: Subscription;
  } = {};
  private epoch = { context: 0, history: 0, detail: 0, mutation: 0 };
  private pending: { input: SupportInput; operationId: string; context: SupportContext } | null =
    null;
  constructor() {
    // Retire only the former demo report/chat keys; never restore confidential text.
    try {
      sessionStorage.removeItem('ur-guru.tutor-state.support-report');
      sessionStorage.removeItem('ur-guru.tutor-state.admin-messages');
    } catch {
      /* Optional browser storage. Support state stays in memory. */
    }
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.revoked.set(this.session.current?.() ?? null);
        this.clear();
      });
    effect(() => {
      this.clock.now();
      const s = this.session.current?.() ?? null;
      if (s !== this.owner())
        untracked(() => {
          this.clear();
          this.owner.set(s);
          this.revoked.set(null);
          if (validTeacherSession(s)) this.refreshContext();
        });
      else if (s && !validTeacherSession(s)) untracked(() => this.clear());
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private clear() {
    Object.keys(this.epoch).forEach((k) => this.epoch[k as keyof typeof this.epoch]++);
    Object.values(this.requests).forEach((r) => r?.unsubscribe());
    this.requests = {};
    this.metadata.set(null);
    this.records.set(null);
    this.chosen.set(null);
    this.safeDetails.set(null);
    this.confirmation.set(null);
    this.drafts.set({
      support: emptySupportDraft(),
      complaint: emptySupportDraft(),
      safety: emptySupportDraft(),
      privacy: emptySupportDraft(),
    });
    this.contextState.set('unavailable');
    this.historyState.set('unavailable');
    this.detailState.set('unavailable');
    this.operation.set('idle');
    this.message.set('');
    this.retry.set(null);
    this.pending = null;
    this.resetPages();
    this.search.set('');
  }
  private resetPages() {
    this.cursor.set(null);
    this.pages = [];
    this.visited.clear();
    this.hasPrevious.set(false);
  }
  private scope(): Owner {
    const s = this.session.current?.() ?? null;
    if (!validTeacherSession(s) || this.revoked() === s) return null;
    if (this.owner() !== s) {
      this.clear();
      this.owner.set(s);
    }
    return s;
  }
  private current(s: Owner, c?: SupportContext) {
    return (
      !this.destroy.destroyed &&
      this.session.current?.() === s &&
      validTeacherSession(s) &&
      this.revoked() !== s &&
      (!c || this.metadata() === c)
    );
  }
  private fail(s: Owner, e: unknown, set: (v: SupportLoad) => void) {
    const err = e as { status?: number; retryAt?: unknown };
    if (err?.status === 401 || err?.status === 403) {
      this.revoked.set(s);
      this.clear();
      return;
    }
    if (err?.status === 429) {
      this.retry.set(supportInstant(err.retryAt) ? err.retryAt : null);
      set('limited');
      return;
    }
    set(err?.status === 404 ? 'denied' : 'error');
  }
  ensure() {
    if (this.available && this.state() === 'unavailable') this.refreshContext();
  }
  private applyContext(c: SupportContext) {
    const changed = !!this.metadata() && JSON.stringify(this.metadata()) !== JSON.stringify(c);
    if (changed) {
      this.records.set(null);
      this.closeDetail();
      this.drafts.set({
        support: emptySupportDraft(),
        complaint: emptySupportDraft(),
        safety: emptySupportDraft(),
        privacy: emptySupportDraft(),
      });
      this.confirmation.set(null);
      this.operation.set('context-changed');
      this.resetPages();
      this.message.set('Support permissions changed. Private drafts were cleared.');
    }
    this.metadata.set(c);
    return changed;
  }
  refreshContext() {
    const s = this.scope();
    if (!s || !this.port || this.locked() || !this.mayRetry()) return;
    this.requests.context?.unsubscribe();
    this.requests.history?.unsubscribe();
    this.epoch.history++;
    this.records.set(null);
    this.closeDetail();
    this.contextState.set('loading');
    const epoch = ++this.epoch.context;
    let emitted = false;
    this.requests.context = defer(() => this.port!.readContext())
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!this.current(s) || epoch !== this.epoch.context) return;
          emitted = true;
          const c = supportContext(v, s.identity!.id);
          if (!c) {
            this.contextState.set('invalid');
            return;
          }
          this.applyContext(c);
          this.contextState.set('ready');
          this.retry.set(null);
          if (this.canRead()) this.refreshHistory();
        },
        error: (e) => {
          if (this.current(s) && epoch === this.epoch.context)
            this.fail(s, e, (v) => this.contextState.set(v));
        },
        complete: () => {
          if (this.current(s) && epoch === this.epoch.context && !emitted)
            this.contextState.set('invalid');
        },
      });
  }
  choose(kind: SupportKind) {
    if (!supportKinds.includes(kind) || this.locked()) return false;
    this.requests.history?.unsubscribe();
    this.epoch.history++;
    this.closeDetail();
    this.channel.set(kind);
    this.records.set(null);
    this.historyState.set('unavailable');
    this.confirmation.set(null);
    this.operation.set('idle');
    this.search.set('');
    this.message.set('');
    this.resetPages();
    if (this.canRead()) this.refreshHistory();
    return true;
  }
  edit(changes: Partial<SupportDraft>) {
    if (!this.active() || this.locked()) return;
    const kind = this.kind();
    this.drafts.update((all) => {
      const p = all[kind];
      return {
        ...all,
        [kind]: {
          categoryKey:
            typeof changes.categoryKey === 'string' ? changes.categoryKey : p.categoryKey,
          title: typeof changes.title === 'string' ? changes.title : p.title,
          description:
            typeof changes.description === 'string' ? changes.description : p.description,
          referenceId:
            changes.referenceId === null || typeof changes.referenceId === 'string'
              ? changes.referenceId
              : p.referenceId,
        },
      };
    });
    this.operation.set('idle');
    this.message.set('');
  }
  cancelDraft() {
    if (!this.locked()) {
      this.drafts.update((all) => ({ ...all, [this.kind()]: emptySupportDraft() }));
      this.operation.set('idle');
    }
  }
  input(): SupportInput | null {
    const c = this.context();
    return c ? { kind: this.kind(), contextRevision: c.revision, ...this.draft() } : null;
  }
  valid() {
    const i = this.input(),
      c = this.context();
    return !!i && !!c && validSupportInput(i, c);
  }
  searchLoaded(text: string) {
    if (this.active()) this.search.set(text);
  }
  refreshHistory(paging = false) {
    const s = this.scope(),
      c = this.context(),
      kind = this.kind();
    if (!s || !c || kind === 'privacy' || !this.canRead() || this.locked() || !this.mayRetry())
      return;
    this.requests.history?.unsubscribe();
    this.closeDetail();
    const epoch = ++this.epoch.history,
      pageCursor = this.cursor(),
      revision = paging ? this.records()?.revision : null;
    this.records.set(null);
    this.historyState.set('loading');
    let emitted = false;
    const current = () =>
      this.current(s, c) &&
      epoch === this.epoch.history &&
      this.kind() === kind &&
      this.cursor() === pageCursor;
    this.requests.history = defer(() => this.port!.readOwn!(kind, c.revision, pageCursor))
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const page = supportPage(v, c, kind, pageCursor);
          if (!page || (revision && revision !== page.revision)) {
            this.historyState.set('invalid');
            return;
          }
          this.records.set(page);
          this.historyState.set('ready');
          this.retry.set(null);
        },
        error: (e) => {
          if (current()) this.fail(s, e, (v) => this.historyState.set(v));
        },
        complete: () => {
          if (current() && !emitted) this.historyState.set('invalid');
        },
      });
  }
  next() {
    const page = this.history();
    if (
      !page?.next ||
      !this.policy()?.pagination ||
      this.listState() !== 'ready' ||
      this.locked() ||
      this.visited.has(page.next)
    )
      return;
    this.pages.push(this.cursor());
    this.visited.add(page.next);
    this.cursor.set(page.next);
    this.hasPrevious.set(true);
    this.refreshHistory(true);
  }
  previous() {
    if (!this.hasPrevious() || this.listState() !== 'ready' || this.locked()) return;
    const prev = this.pages.pop();
    if (prev === undefined) return;
    if (this.cursor()) this.visited.delete(this.cursor()!);
    this.cursor.set(prev);
    this.hasPrevious.set(this.pages.length > 0);
    this.refreshHistory(true);
  }
  select(id: string) {
    const row = this.history()?.items.find((r) => r.id === id);
    if (!row || !row.detailAllowed || this.listState() !== 'ready' || this.locked()) return false;
    this.chosen.set(row);
    this.safeDetails.set(null);
    if (row.kind === 'safety') this.loadSafety();
    return true;
  }
  closeDetail() {
    this.epoch.detail++;
    this.requests.detail?.unsubscribe();
    this.chosen.set(null);
    this.safeDetails.set(null);
    this.detailState.set('unavailable');
  }
  loadSafety() {
    const s = this.scope(),
      c = this.context(),
      p = this.selected();
    if (
      !s ||
      !c ||
      p?.kind !== 'safety' ||
      !p.detailAllowed ||
      !this.canRead() ||
      this.locked() ||
      !this.mayRetry()
    )
      return;
    this.requests.detail?.unsubscribe();
    this.safeDetails.set(null);
    this.detailState.set(this.port?.readSafety ? 'loading' : 'unavailable');
    if (!this.port?.readSafety) return;
    const epoch = ++this.epoch.detail;
    let emitted = false;
    const current = () =>
      this.current(s, c) && epoch === this.epoch.detail && this.selected() === p;
    this.requests.detail = defer(() => this.port!.readSafety!(p.id, p.version, c.revision))
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const detail = safetyDetail(v, c, p);
          this.safeDetails.set(detail);
          this.detailState.set(detail ? 'ready' : 'invalid');
        },
        error: (e) => {
          if (!current()) return;
          if ((e as { status?: number })?.status === 404) {
            this.records.update((page) =>
              page ? { ...page, items: page.items.filter((r) => r.id !== p.id) } : null,
            );
            this.closeDetail();
            return;
          }
          this.fail(s, e, (v) => this.detailState.set(v));
        },
        complete: () => {
          if (current() && !emitted) this.detailState.set('invalid');
        },
      });
  }
  submit() {
    const s = this.scope(),
      c = this.context(),
      input = this.input();
    if (!s || !c || !input || !this.canCreate() || this.locked() || !this.mayRetry()) return;
    if (!validSupportInput(input, c)) {
      this.message.set('Check approved categories, references and content limits.');
      return;
    }
    const pending = { input: structuredClone(input), operationId: crypto.randomUUID(), context: c };
    this.pending = pending;
    this.operation.set('checking');
    this.confirmation.set(null);
    this.message.set('');
    const epoch = ++this.epoch.mutation;
    let emitted = false;
    const current = () =>
      this.current(s, c) && epoch === this.epoch.mutation && this.pending === pending;
    this.requests.check = defer(() => this.port!.readContext())
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const fresh = supportContext(v, s.identity!.id);
          if (!fresh) {
            this.pending = null;
            this.operation.set('check-failed');
            return;
          }
          if (JSON.stringify(fresh) !== JSON.stringify(c)) {
            this.pending = null;
            this.applyContext(fresh);
            this.contextState.set('ready');
            this.operation.set('context-changed');
            return;
          }
          this.perform(false, s, pending);
        },
        error: (e) => {
          if (!current()) return;
          this.pending = null;
          this.operation.set('check-failed');
          this.fail(s, e, (v) => {
            if (v === 'limited') this.contextState.set(v);
          });
        },
        complete: () => {
          if (current() && !emitted) {
            this.pending = null;
            this.operation.set('check-failed');
          }
        },
      });
  }
  reconcile() {
    const s = this.scope();
    if (
      s &&
      this.pending &&
      this.operation() === 'uncertain' &&
      this.port?.reconcile &&
      this.mayRetry()
    )
      this.perform(true, s, this.pending);
  }
  private perform(reconcile: boolean, s: Owner, pending: NonNullable<TeacherSupport['pending']>) {
    const epoch = ++this.epoch.mutation;
    this.operation.set(reconcile ? 'reconciling' : 'pending');
    let emitted = false;
    const current = () =>
      this.current(s, pending.context) && epoch === this.epoch.mutation && this.pending === pending;
    const call = (): Observable<unknown> =>
      reconcile
        ? this.port!.reconcile!(pending.input.kind, pending.operationId, pending.context.revision)
        : this.port!.submit!(Object.freeze({ ...pending.input }), pending.operationId);
    this.requests.mutation = defer(call)
      .pipe(take(1), timeout(15000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const r = supportReceipt(v, pending.context, pending.input, pending.operationId);
          if (!r || r.outcome === 'unknown') {
            this.operation.set('uncertain');
            return;
          }
          this.pending = null;
          this.confirmation.set(r);
          this.operation.set(r.outcome === 'accepted' ? 'confirmed' : 'not-applied');
          if (r.outcome === 'accepted') {
            this.drafts.update((all) => ({ ...all, [pending.input.kind]: emptySupportDraft() }));
            if (this.canRead()) this.refreshHistory();
          }
        },
        error: (e) => {
          if (!current()) return;
          this.operation.set('uncertain');
          this.fail(s, e, (v) => {
            if (v === 'limited') this.historyState.set(v);
          });
        },
        complete: () => {
          if (current() && !emitted) this.operation.set('uncertain');
        },
      });
  }
}
