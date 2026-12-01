import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, Observable, defer, take, timeout } from 'rxjs';
import { TeacherClock } from './teacher-clock.service';
import {
  NoticeInbox,
  NoticePreferences,
  NoticeQuery,
  TeacherNotice,
  PreferenceChange,
  TEACHER_NOTIFICATIONS_PORT,
  emptyNoticeQuery,
  sameNoticeQuery,
  validNoticeQuery,
  noticeInbox,
  noticePreferences,
  preferenceChanges,
  noticeReadReceipt,
  preferenceReceipt,
} from './teacher-notifications.model';

export type NoticeLoadState =
  'unavailable' | 'unauthorized' | 'loading' | 'ready' | 'error' | 'invalid' | 'denied';
export type NoticeMutationState =
  'idle' | 'pending' | 'uncertain' | 'reconciling' | 'confirmed' | 'not-applied';
type Owner = ReturnType<SessionService['current']>;
@Injectable({ providedIn: 'root' })
export class TeacherNotifications {
  private readonly session = inject(SessionService);
  private readonly destroy = inject(DestroyRef);
  private readonly clock = inject(TeacherClock);
  private readonly port = inject(TEACHER_NOTIFICATIONS_PORT);
  readonly available = !!this.port;
  readonly capabilities = this.port?.capabilities ?? {
    readFilter: false,
    categoryFilter: false,
    dates: false,
    pagination: false,
  };
  readonly readAvailable = !!this.port?.markRead && !!this.port?.reconcileRead;
  readonly readReconciliationAvailable = !!this.port?.reconcileRead;
  readonly preferencesAvailable = !!this.port?.readPreferences;
  readonly preferencesSaveAvailable =
    !!this.port?.readPreferences &&
    !!this.port?.savePreferences &&
    !!this.port?.reconcilePreferences;
  readonly preferenceReconciliationAvailable = !!this.port?.reconcilePreferences;
  private owner = signal<Owner>(null);
  private revoked = signal<Owner>(null);
  readonly authorized = computed(() => {
    this.clock.now();
    return validTeacherSession(this.session.current?.() ?? null);
  });
  private active = computed(
    () =>
      this.authorized() &&
      this.owner() === this.session.current?.() &&
      this.revoked() !== this.owner(),
  );
  private inboxData = signal<NoticeInbox | null>(null);
  private preferenceData = signal<NoticePreferences | null>(null);
  private selectedData = signal<TeacherNotice | null>(null);
  private countData = signal<number | null>(null);
  private queryData = signal<NoticeQuery>(emptyNoticeQuery());
  readonly query = this.queryData.asReadonly();
  readonly inbox = computed(() => (this.active() ? this.inboxData() : null));
  readonly preferences = computed(() => (this.active() ? this.preferenceData() : null));
  readonly selected = computed(() => (this.active() ? this.selectedData() : null));
  readonly unreadCount = computed(() => (this.active() ? this.countData() : null));
  private loadState = signal<NoticeLoadState>('unavailable');
  private prefLoadState = signal<NoticeLoadState>('unavailable');
  private exposed(s: NoticeLoadState, available: boolean): NoticeLoadState {
    return !this.authorized()
      ? 'unauthorized'
      : this.revoked() === this.session.current?.()
        ? 'denied'
        : !available
          ? 'unavailable'
          : this.active()
            ? s
            : 'unavailable';
  }
  readonly state = computed(() => this.exposed(this.loadState(), this.available));
  readonly preferenceState = computed(() =>
    this.exposed(this.prefLoadState(), this.preferencesAvailable),
  );
  readonly readState = signal<NoticeMutationState>('idle');
  readonly saveState = signal<NoticeMutationState>('idle');
  readonly readLocked = computed(() =>
    ['pending', 'uncertain', 'reconciling'].includes(this.readState()),
  );
  readonly saveLocked = computed(() =>
    ['pending', 'uncertain', 'reconciling'].includes(this.saveState()),
  );
  private draftData = signal<Partial<Record<string, boolean>>>({});
  readonly preferenceDraft = computed(() => (this.active() ? this.draftData() : {}));
  readonly changes = computed<PreferenceChange[]>(
    () =>
      this.preferences()
        ?.items.filter(
          (i) =>
            i.editable &&
            !i.mandatory &&
            this.preferenceDraft()[i.key] !== undefined &&
            this.preferenceDraft()[i.key] !== i.enabled,
        )
        .map((i) => ({ key: i.key, enabled: this.preferenceDraft()[i.key]! })) ?? [],
  );
  private inboxRequest?: Subscription;
  private prefRequest?: Subscription;
  private readRequest?: Subscription;
  private saveRequest?: Subscription;
  private inboxEpoch = 0;
  private prefEpoch = 0;
  private readEpoch = 0;
  private saveEpoch = 0;
  private minimumRevision = 0;
  private confirmedReads = new Map<string, { readAt: string; version: string }>();
  private pageHistory: NoticeQuery[] = [];
  private pageCount = signal(0);
  private visited = new Set<string>();
  readonly canBack = computed(
    () => this.pageCount() > 0 && this.state() === 'ready' && !this.readLocked(),
  );
  private readOperation: {
    id: string;
    version: string;
    createdAt: string;
    operationId: string;
  } | null = null;
  private saveOperation: {
    before: NoticePreferences;
    changes: PreferenceChange[];
    operationId: string;
  } | null = null;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.revoked.set(this.session.current?.() ?? null);
        this.clear();
      });
    effect(() => {
      const s = this.session.current?.() ?? null;
      if (s !== this.owner())
        untracked(() => {
          this.clear();
          this.owner.set(s);
          this.revoked.set(null);
          if (validTeacherSession(s)) this.refresh();
        });
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private clear(): void {
    this.inboxEpoch++;
    this.prefEpoch++;
    this.readEpoch++;
    this.saveEpoch++;
    [this.inboxRequest, this.prefRequest, this.readRequest, this.saveRequest].forEach((r) =>
      r?.unsubscribe(),
    );
    this.inboxData.set(null);
    this.preferenceData.set(null);
    this.selectedData.set(null);
    this.countData.set(null);
    this.draftData.set({});
    this.queryData.set(emptyNoticeQuery());
    this.loadState.set('unavailable');
    this.prefLoadState.set('unavailable');
    this.readState.set('idle');
    this.saveState.set('idle');
    this.readOperation = null;
    this.saveOperation = null;
    this.confirmedReads.clear();
    this.minimumRevision = 0;
    this.pageHistory = [];
    this.pageCount.set(0);
    this.visited.clear();
  }
  private context(): Owner {
    const s = this.session.current?.() ?? null;
    if (!validTeacherSession(s) || this.revoked() === s) return null;
    if (this.owner() !== s) {
      this.clear();
      this.owner.set(s);
    }
    return s;
  }
  private current(s: Owner): boolean {
    return (
      !this.destroy.destroyed &&
      this.session.current?.() === s &&
      validTeacherSession(s) &&
      this.revoked() !== s
    );
  }
  private deny(s: Owner, error: unknown): boolean {
    const status = (error as { status?: number })?.status;
    if (status !== 401 && status !== 403) return false;
    this.revoked.set(s);
    this.clear();
    return true;
  }
  ensure(): void {
    if (this.state() === 'unavailable' && this.available) this.refresh();
  }
  refresh(): void {
    const s = this.context();
    if (!s || !this.port || this.readLocked()) return;
    this.inboxRequest?.unsubscribe();
    const epoch = ++this.inboxEpoch,
      q = { ...this.query() };
    this.inboxData.set(null);
    this.countData.set(null);
    this.loadState.set('loading');
    let emitted = false;
    const current = () =>
      this.current(s) && epoch === this.inboxEpoch && sameNoticeQuery(q, this.query());
    this.inboxRequest = defer(() => this.port!.readInbox(Object.freeze({ ...q })))
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const inbox = noticeInbox(v, s.identity!.id, q);
          if (
            !inbox ||
            inbox.revision < this.minimumRevision ||
            inbox.items.some(
              (n) =>
                this.confirmedReads.has(n.id) && n.readAt !== this.confirmedReads.get(n.id)!.readAt,
            )
          ) {
            this.loadState.set('invalid');
            return;
          }
          this.minimumRevision = inbox.revision;
          this.inboxData.set(inbox);
          this.countData.set(inbox.count?.value ?? null);
          this.loadState.set('ready');
        },
        error: (e) => {
          if (current() && !this.deny(s, e)) this.loadState.set('error');
        },
        complete: () => {
          if (current() && !emitted) this.loadState.set('invalid');
        },
      });
  }
  filter(q: NoticeQuery): boolean {
    if (!this.context() || !this.port || this.readLocked() || !validNoticeQuery(q)) return false;
    const old = this.query();
    if (
      (!this.capabilities.readFilter && q.read !== old.read) ||
      (!this.capabilities.categoryFilter && q.category !== old.category) ||
      (!this.capabilities.dates && (q.from !== old.from || q.to !== old.to)) ||
      (q.category && !this.inbox()?.categories.includes(q.category))
    )
      return false;
    this.queryData.set({ ...q, cursor: null });
    this.pageHistory = [];
    this.pageCount.set(0);
    this.visited.clear();
    this.selectedData.set(null);
    this.refresh();
    return true;
  }
  next(): void {
    const next = this.inbox()?.next;
    if (
      !this.capabilities.pagination ||
      !next ||
      this.state() !== 'ready' ||
      this.readLocked() ||
      this.visited.has(next)
    )
      return;
    this.pageHistory.push({ ...this.query() });
    this.pageCount.set(this.pageHistory.length);
    this.visited.add(next);
    this.queryData.update((q) => ({ ...q, cursor: next }));
    this.selectedData.set(null);
    this.refresh();
  }
  back(): void {
    if (!this.canBack()) return;
    const q = this.pageHistory.pop();
    if (!q) return;
    if (this.query().cursor) this.visited.delete(this.query().cursor!);
    this.queryData.set(q);
    this.pageCount.set(this.pageHistory.length);
    this.selectedData.set(null);
    this.refresh();
  }
  select(id: string): boolean {
    const n = this.inbox()?.items.find((n) => n.id === id);
    if (!n) return false;
    this.selectedData.set(n);
    return true;
  }
  closeDetail(): void {
    this.selectedData.set(null);
  }
  markRead(id: string): void {
    const s = this.context(),
      n =
        this.inbox()?.items.find((n) => n.id === id) ??
        (this.selected()?.id === id ? this.selected() : null);
    if (!s || !n || n.readAt !== null || !this.readAvailable || this.readLocked()) return;
    this.inboxEpoch++;
    this.inboxRequest?.unsubscribe();
    this.countData.set(null);
    this.readOperation = {
      id,
      version: n.version,
      createdAt: n.createdAt,
      operationId: crypto.randomUUID(),
    };
    this.performRead(false, s);
  }
  reconcileRead(): void {
    const s = this.context();
    if (s && this.readState() === 'uncertain' && this.readOperation && this.port?.reconcileRead)
      this.performRead(true, s);
  }
  private performRead(reconcile: boolean, s: Owner): void {
    const op = this.readOperation!;
    const epoch = ++this.readEpoch;
    this.readState.set(reconcile ? 'reconciling' : 'pending');
    let emitted = false;
    const current = () => this.current(s) && epoch === this.readEpoch && this.readOperation === op;
    const read = () =>
      reconcile
        ? this.port!.reconcileRead!(op.id, op.operationId)
        : this.port!.markRead!(op.id, op.version, op.operationId);
    this.readRequest = defer(read)
      .pipe(take(1), timeout(15000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const receipt = noticeReadReceipt(
            v,
            s!.identity!.id,
            op.id,
            op.operationId,
            op.version,
            this.minimumRevision,
            op.createdAt,
          );
          if (!receipt || receipt.outcome === 'unknown') {
            this.readState.set('uncertain');
            return;
          }
          if (receipt.outcome === 'read') {
            this.confirmedReads.set(op.id, { readAt: receipt.readAt!, version: receipt.version! });
            if (this.selected()?.id === op.id)
              this.selectedData.update((n) =>
                n ? { ...n, readAt: receipt.readAt, version: receipt.version! } : null,
              );
            this.minimumRevision = receipt.revision;
            this.countData.set(receipt.count?.value ?? null);
            this.readState.set('confirmed');
          } else this.readState.set('not-applied');
          this.readOperation = null;
          this.refresh();
        },
        error: (e) => {
          if (current() && !this.deny(s, e)) this.readState.set('uncertain');
        },
        complete: () => {
          if (current() && !emitted) this.readState.set('uncertain');
        },
      });
  }
  loadPreferences(): void {
    const s = this.context();
    if (!s || !this.port?.readPreferences || this.saveLocked()) return;
    this.prefRequest?.unsubscribe();
    const epoch = ++this.prefEpoch;
    this.preferenceData.set(null);
    this.draftData.set({});
    this.prefLoadState.set('loading');
    let emitted = false;
    const current = () => this.current(s) && epoch === this.prefEpoch;
    this.prefRequest = defer(() => this.port!.readPreferences!())
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const p = noticePreferences(v, s.identity!.id);
          if (!p) {
            this.prefLoadState.set('invalid');
            return;
          }
          this.preferenceData.set(p);
          this.prefLoadState.set('ready');
        },
        error: (e) => {
          if (current() && !this.deny(s, e)) this.prefLoadState.set('error');
        },
        complete: () => {
          if (current() && !emitted) this.prefLoadState.set('invalid');
        },
      });
  }
  editPreference(key: string, enabled: boolean): void {
    if (
      this.saveLocked() ||
      !this.preferencesSaveAvailable ||
      !this.preferences()?.items.some((i) => i.key === key && i.editable && !i.mandatory)
    )
      return;
    this.draftData.update((d) => ({ ...d, [key]: enabled }));
    this.saveState.set('idle');
  }
  cancelPreferences(): void {
    if (!this.saveLocked()) {
      this.draftData.set({});
      this.saveState.set('idle');
    }
  }
  savePreferences(): void {
    const s = this.context(),
      before = this.preferences(),
      changes = this.changes();
    if (
      !s ||
      !before ||
      !this.preferencesSaveAvailable ||
      this.saveLocked() ||
      !preferenceChanges(before, changes)
    )
      return;
    this.prefEpoch++;
    this.prefRequest?.unsubscribe();
    this.saveOperation = {
      before,
      changes: changes.map((c) => ({ ...c })),
      operationId: crypto.randomUUID(),
    };
    this.performSave(false, s);
  }
  reconcilePreferences(): void {
    const s = this.context();
    if (
      s &&
      this.saveState() === 'uncertain' &&
      this.saveOperation &&
      this.port?.reconcilePreferences
    )
      this.performSave(true, s);
  }
  private performSave(reconcile: boolean, s: Owner): void {
    const op = this.saveOperation!,
      epoch = ++this.saveEpoch;
    this.saveState.set(reconcile ? 'reconciling' : 'pending');
    let emitted = false;
    const current = () => this.current(s) && epoch === this.saveEpoch && this.saveOperation === op;
    const save = (): Observable<unknown> =>
      reconcile
        ? this.port!.reconcilePreferences!(op.operationId)
        : this.port!.savePreferences!(
            op.before.version,
            Object.freeze(op.changes.map((c) => Object.freeze({ ...c }))),
            op.operationId,
          );
    this.saveRequest = defer(save)
      .pipe(take(1), timeout(15000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const r = preferenceReceipt(v, s!.identity!.id, op.operationId, op.before, op.changes);
          if (!r || r.outcome === 'unknown') {
            this.saveState.set('uncertain');
            return;
          }
          if (r.outcome === 'saved') {
            this.preferenceData.set(r.preferences);
            this.draftData.set({});
            this.saveState.set('confirmed');
          } else this.saveState.set('not-applied');
          this.saveOperation = null;
        },
        error: (e) => {
          if (current() && !this.deny(s, e)) this.saveState.set('uncertain');
        },
        complete: () => {
          if (current() && !emitted) this.saveState.set('uncertain');
        },
      });
  }
}
