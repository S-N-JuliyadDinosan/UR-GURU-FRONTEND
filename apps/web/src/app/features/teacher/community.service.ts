import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, Observable, defer, take, timeout } from 'rxjs';
import { TeacherClock } from './teacher-clock.service';
import {
  ForumContext,
  ForumFeed,
  ForumThread,
  ForumPost,
  ForumTarget,
  ForumQuery,
  ForumInput,
  ForumPostInput,
  ForumReplyInput,
  ForumReportInput,
  ForumReceipt,
  TEACHER_COMMUNITY_PORT,
  emptyForumQuery,
  forumContext,
  forumFeed,
  forumThread,
  forumReceipt,
  validForumQuery,
  sameForumQuery,
  validPostInput,
  validReplyInput,
  validReportInput,
  forumInstant,
} from './community.model';

export type ForumState =
  | 'unavailable'
  | 'unauthorized'
  | 'loading'
  | 'ready'
  | 'error'
  | 'invalid'
  | 'denied'
  | 'restricted'
  | 'limited';
export type ForumOperation =
  | 'idle'
  | 'checking'
  | 'pending'
  | 'uncertain'
  | 'reconciling'
  | 'confirmed'
  | 'not-applied'
  | 'check-failed'
  | 'context-changed';
const postDraft = () => ({ subjectId: '', medium: null as string | null, title: '', body: '' });
type Owner = ReturnType<SessionService['current']>;
@Injectable({ providedIn: 'root' })
export class TeacherCommunity {
  private readonly session = inject(SessionService);
  private readonly destroy = inject(DestroyRef);
  private readonly clock = inject(TeacherClock);
  private readonly port = inject(TEACHER_COMMUNITY_PORT);
  readonly available = !!this.port;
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
  private contextData = signal<ForumContext | null>(null);
  private feedData = signal<ForumFeed | null>(null);
  private selectedData = signal<ForumPost | null>(null);
  private threadData = signal<ForumThread | null>(null);
  private targetData = signal<ForumTarget | null>(null);
  private postData = signal(postDraft());
  private replyData = signal('');
  private reportData = signal({ reasonKey: '', explanation: '' });
  private searchData = signal('');
  private queryData = signal<ForumQuery>(emptyForumQuery());
  private receiptData = signal<ForumReceipt | null>(null);
  readonly context = computed(() => (this.active() ? this.contextData() : null));
  readonly feed = computed(() => (this.active() ? this.feedData() : null));
  readonly selected = computed(() => (this.active() ? this.selectedData() : null));
  readonly thread = computed(() => (this.active() ? this.threadData() : null));
  readonly reportTarget = computed(() => (this.active() ? this.targetData() : null));
  readonly draft = computed(() => (this.active() ? this.postData() : postDraft()));
  readonly replyDraft = computed(() => (this.active() ? this.replyData() : ''));
  readonly reportDraft = computed(() =>
    this.active() ? this.reportData() : { reasonKey: '', explanation: '' },
  );
  readonly loadedSearch = computed(() => (this.active() ? this.searchData() : ''));
  readonly query = this.queryData.asReadonly();
  readonly receipt = computed(() => (this.active() ? this.receiptData() : null));
  private contextLoad = signal<ForumState>('unavailable');
  private feedLoad = signal<ForumState>('unavailable');
  private threadLoad = signal<ForumState>('unavailable');
  readonly operation = signal<ForumOperation>('idle');
  readonly message = signal('');
  readonly locked = computed(() =>
    ['checking', 'pending', 'uncertain', 'reconciling'].includes(this.operation()),
  );
  private retryAt = signal<string | null>(null);
  readonly limitedUntil = this.retryAt.asReadonly();
  readonly mayRetry = computed(
    () => !this.retryAt() || this.clock.now() >= Date.parse(this.retryAt()!),
  );
  private exposed(s: ForumState): ForumState {
    return !this.authenticated()
      ? 'unauthorized'
      : this.revoked() === this.session.current?.()
        ? 'denied'
        : !this.available
          ? 'unavailable'
          : s;
  }
  readonly state = computed(() =>
    this.exposed(this.contextLoad() !== 'ready' ? this.contextLoad() : this.feedLoad()),
  );
  readonly detailState = computed(() => this.exposed(this.threadLoad()));
  readonly canBrowse = computed(
    () =>
      this.active() &&
      this.contextLoad() === 'ready' &&
      !!this.context()?.subjects.some((s) => s.browse),
  );
  readonly canPost = computed(
    () =>
      this.canBrowse() &&
      this.context()?.participation === 'eligible' &&
      !!this.context()?.subjects.some((s) => s.post) &&
      !!this.context()?.limits.title &&
      !!this.context()?.limits.post &&
      !!this.port?.createPost &&
      !!this.port?.reconcile,
  );
  readonly canReply = computed(
    () =>
      this.canBrowse() &&
      !!this.selected()?.canReply &&
      this.detailState() === 'ready' &&
      !!this.context()?.limits.reply &&
      !!this.port?.reply &&
      !!this.port?.reconcile,
  );
  readonly canReport = computed(
    () =>
      this.canBrowse() &&
      !!this.context()?.reportReasons.length &&
      !!this.port?.report &&
      !!this.port?.reconcile,
  );
  readonly canReconcile = !!this.port?.reconcile;
  private requests: {
    context?: Subscription;
    feed?: Subscription;
    thread?: Subscription;
    check?: Subscription;
    operation?: Subscription;
  } = {};
  private contextEpoch = 0;
  private feedEpoch = 0;
  private threadEpoch = 0;
  private operationEpoch = 0;
  private feedHistory: ForumQuery[] = [];
  private threadHistory: (string | null)[] = [];
  private feedVisited = new Set<string>();
  private threadVisited = new Set<string>();
  private feedPages = signal(0);
  private threadPages = signal(0);
  private threadCursor = signal<string | null>(null);
  private deniedPosts = new Set<string>();
  private pending: {
    input: ForumInput;
    operationId: string;
    context: ForumContext;
    selected: ForumPost | null;
  } | null = null;
  readonly canPrevious = computed(
    () => this.feedPages() > 0 && this.state() === 'ready' && !this.locked(),
  );
  readonly canPreviousComments = computed(
    () => this.threadPages() > 0 && this.detailState() === 'ready' && !this.locked(),
  );
  constructor() {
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
  private clear(): void {
    this.contextEpoch++;
    this.feedEpoch++;
    this.threadEpoch++;
    this.operationEpoch++;
    Object.values(this.requests).forEach((r) => r?.unsubscribe());
    this.requests = {};
    this.contextData.set(null);
    this.feedData.set(null);
    this.selectedData.set(null);
    this.threadData.set(null);
    this.targetData.set(null);
    this.postData.set(postDraft());
    this.replyData.set('');
    this.reportData.set({ reasonKey: '', explanation: '' });
    this.searchData.set('');
    this.queryData.set(emptyForumQuery());
    this.receiptData.set(null);
    this.contextLoad.set('unavailable');
    this.feedLoad.set('unavailable');
    this.threadLoad.set('unavailable');
    this.operation.set('idle');
    this.message.set('');
    this.retryAt.set(null);
    this.pending = null;
    this.resetPages();
    this.deniedPosts.clear();
  }
  private resetPages(): void {
    this.feedHistory = [];
    this.threadHistory = [];
    this.feedVisited.clear();
    this.threadVisited.clear();
    this.feedPages.set(0);
    this.threadPages.set(0);
    this.threadCursor.set(null);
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
  private current(s: Owner, c?: ForumContext): boolean {
    return (
      !this.destroy.destroyed &&
      this.session.current?.() === s &&
      validTeacherSession(s) &&
      this.revoked() !== s &&
      (!c || this.contextData() === c)
    );
  }
  private error(s: Owner, e: unknown, set: (state: ForumState) => void, whole = true): void {
    const v = e as { status?: number; retryAt?: unknown };
    if (v?.status === 401 || (whole && v?.status === 403)) {
      this.revoked.set(s);
      this.clear();
      return;
    }
    if (v?.status === 429) {
      this.retryAt.set(forumInstant(v.retryAt) ? v.retryAt : null);
      set('limited');
      return;
    }
    set(v?.status === 403 || v?.status === 404 ? 'denied' : 'error');
  }
  ensure(): void {
    if (this.state() === 'unavailable' && this.available) this.refreshContext();
  }
  refreshContext(): void {
    const s = this.scope();
    if (!s || !this.port || this.locked() || !this.mayRetry()) return;
    this.requests.context?.unsubscribe();
    const epoch = ++this.contextEpoch,
      old = this.contextData();
    this.feedEpoch++;
    this.threadEpoch++;
    this.requests.feed?.unsubscribe();
    this.requests.thread?.unsubscribe();
    this.feedData.set(null);
    this.threadData.set(null);
    this.contextLoad.set('loading');
    this.threadLoad.set('unavailable');
    let emitted = false;
    const current = () => this.current(s) && epoch === this.contextEpoch;
    this.requests.context = defer(() => this.port!.readContext())
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const c = forumContext(v, s.identity!.id);
          if (!c) {
            this.contextLoad.set('invalid');
            return;
          }
          if (old && JSON.stringify(old) !== JSON.stringify(c)) this.changedContext(c);
          else this.contextData.set(c);
          this.retryAt.set(null);
          this.contextLoad.set(c.subjects.some((s) => s.browse) ? 'ready' : 'restricted');
          if (this.canBrowse()) this.refreshFeed();
        },
        error: (e) => {
          if (current()) this.error(s, e, (v) => this.contextLoad.set(v));
        },
        complete: () => {
          if (current() && !emitted) this.contextLoad.set('invalid');
        },
      });
  }
  private changedContext(c: ForumContext): void {
    this.feedData.set(null);
    this.selectedData.set(null);
    this.threadData.set(null);
    this.targetData.set(null);
    this.postData.set(postDraft());
    this.replyData.set('');
    this.reportData.set({ reasonKey: '', explanation: '' });
    this.searchData.set('');
    this.queryData.set(emptyForumQuery());
    this.receiptData.set(null);
    this.contextData.set(c);
    this.deniedPosts.clear();
    this.resetPages();
    this.message.set('Forum permissions changed. Private drafts were cleared.');
  }
  refreshFeed(paging = false): void {
    const s = this.scope(),
      c = this.context();
    if (
      !s ||
      !c ||
      !this.port ||
      !this.canBrowse() ||
      this.locked() ||
      !this.mayRetry() ||
      !validForumQuery(this.query(), c)
    )
      return;
    this.requests.feed?.unsubscribe();
    const epoch = ++this.feedEpoch,
      q = { ...this.query() },
      revision = paging ? this.feedData()?.revision : null;
    this.feedData.set(null);
    this.feedLoad.set('loading');
    let emitted = false;
    const current = () =>
      this.current(s, c) && epoch === this.feedEpoch && sameForumQuery(q, this.query());
    this.requests.feed = defer(() => this.port!.readPosts(c.revision, Object.freeze({ ...q })))
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const feed = forumFeed(v, c, q);
          if (!feed || (revision && feed.revision !== revision)) {
            this.feedLoad.set('invalid');
            return;
          }
          this.feedData.set(feed);
          for (const post of feed.items) {
            if (!post.body || post.visibility !== 'visible') this.purgePostPrivateState(post.id);
          }
          this.feedLoad.set('ready');
          this.retryAt.set(null);
          const selected = this.selected();
          if (selected) {
            const updated = feed.items.find((p) => p.id === selected.id);
            if (updated && (!updated.body || updated.visibility !== 'visible'))
              this.hideThread(updated);
          }
        },
        error: (e) => {
          if (current()) this.error(s, e, (v) => this.feedLoad.set(v));
        },
        complete: () => {
          if (current() && !emitted) this.feedLoad.set('invalid');
        },
      });
  }
  filter(q: ForumQuery): boolean {
    const c = this.context();
    if (!c || !this.canBrowse() || this.locked() || !validForumQuery(q, c)) return false;
    this.queryData.set({ ...q, cursor: null });
    this.feedHistory = [];
    this.feedPages.set(0);
    this.feedVisited.clear();
    this.searchData.set('');
    this.closeDiscussion();
    this.refreshFeed();
    return true;
  }
  searchLoaded(value: string): void {
    if (this.active()) this.searchData.set(value);
  }
  next(): void {
    const next = this.feed()?.next;
    if (
      !next ||
      !this.context()?.pagination ||
      this.state() !== 'ready' ||
      this.locked() ||
      this.feedVisited.has(next)
    )
      return;
    this.feedHistory.push({ ...this.query() });
    this.feedPages.set(this.feedHistory.length);
    this.feedVisited.add(next);
    this.queryData.update((q) => ({ ...q, cursor: next }));
    this.refreshFeed(true);
  }
  previous(): void {
    if (!this.canPrevious()) return;
    const q = this.feedHistory.pop();
    if (!q) return;
    if (this.query().cursor) this.feedVisited.delete(this.query().cursor!);
    this.queryData.set(q);
    this.feedPages.set(this.feedHistory.length);
    this.refreshFeed(true);
  }
  select(id: string): boolean {
    const p = this.feed()?.items.find((p) => p.id === id);
    if (!p || !p.body || p.visibility !== 'visible' || this.deniedPosts.has(id) || this.locked())
      return false;
    this.selectedData.set(p);
    this.replyData.set('');
    this.threadHistory = [];
    this.threadVisited.clear();
    this.threadPages.set(0);
    this.threadCursor.set(null);
    this.loadComments();
    return true;
  }
  closeDiscussion(): void {
    if (this.locked()) return;
    this.threadEpoch++;
    this.requests.thread?.unsubscribe();
    this.selectedData.set(null);
    this.threadData.set(null);
    this.targetData.set(null);
    this.threadLoad.set('unavailable');
    this.reportData.set({ reasonKey: '', explanation: '' });
  }
  loadComments(paging = false): void {
    const s = this.scope(),
      c = this.context(),
      p = this.selected();
    if (
      !s ||
      !c ||
      !p ||
      !this.port ||
      !this.canBrowse() ||
      this.locked() ||
      !this.mayRetry() ||
      p.visibility !== 'visible' ||
      !p.body
    )
      return;
    this.requests.thread?.unsubscribe();
    const epoch = ++this.threadEpoch,
      pageCursor = this.threadCursor(),
      revision = paging ? this.threadData()?.revision : null;
    this.threadData.set(null);
    this.threadLoad.set('loading');
    let emitted = false;
    const current = () =>
      this.current(s, c) &&
      epoch === this.threadEpoch &&
      this.selectedData()?.id === p.id &&
      this.threadCursor() === pageCursor;
    this.requests.thread = defer(() =>
      this.port!.readComments(c.revision, p.id, p.version, pageCursor),
    )
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const thread = forumThread(v, c, p, pageCursor);
          if (!thread || (revision && thread.revision !== revision)) {
            this.threadLoad.set('invalid');
            return;
          }
          this.selectedData.set(thread.post);
          this.replacePost(thread.post);
          this.threadData.set(thread);
          this.threadLoad.set('ready');
          this.retryAt.set(null);
          if (!thread.post.body || thread.post.visibility !== 'visible')
            this.hideThread(thread.post);
        },
        error: (e) => {
          if (!current()) return;
          const status = (e as { status?: number })?.status;
          if (status === 403 || status === 404) {
            this.deniedPosts.add(p.id);
            this.feedData.update((f) =>
              f ? { ...f, items: f.items.filter((row) => row.id !== p.id) } : null,
            );
            this.purgePostPrivateState(p.id);
            this.selectedData.set(null);
            this.replyData.set('');
            this.targetData.set(null);
            this.reportData.set({ reasonKey: '', explanation: '' });
            this.message.set('This discussion is no longer accessible.');
          }
          this.error(s, e, (v) => this.threadLoad.set(v), false);
        },
        complete: () => {
          if (current() && !emitted) this.threadLoad.set('invalid');
        },
      });
  }
  private hideThread(post: ForumPost): void {
    this.threadEpoch++;
    this.requests.thread?.unsubscribe();
    this.purgePostPrivateState(post.id);
    this.selectedData.set(post);
    this.threadData.set(null);
    this.replyData.set('');
    this.targetData.set(null);
    this.reportData.set({ reasonKey: '', explanation: '' });
    this.replacePost(post);
    this.threadLoad.set('restricted');
  }
  private purgePostPrivateState(id: string): void {
    if (this.reportTarget()?.postId === id) {
      this.targetData.set(null);
      this.reportData.set({ reasonKey: '', explanation: '' });
    }
    const receipt = this.receiptData();
    if (
      receipt &&
      (receipt.post?.id === id ||
        (receipt.input.kind === 'reply' && receipt.input.postId === id) ||
        (receipt.input.kind === 'report' && receipt.input.target.postId === id))
    ) {
      this.receiptData.set(null);
    }
  }
  private replacePost(p: ForumPost): void {
    this.feedData.update((f) =>
      f ? { ...f, items: f.items.map((old) => (old.id === p.id ? p : old)) } : null,
    );
  }
  nextComments(): void {
    const next = this.thread()?.next;
    if (
      !next ||
      !this.context()?.pagination ||
      this.detailState() !== 'ready' ||
      this.locked() ||
      this.threadVisited.has(next)
    )
      return;
    this.threadHistory.push(this.threadCursor());
    this.threadPages.set(this.threadHistory.length);
    this.threadVisited.add(next);
    this.threadCursor.set(next);
    this.loadComments(true);
  }
  previousComments(): void {
    if (!this.canPreviousComments()) return;
    const previous = this.threadHistory.pop();
    if (previous === undefined) return;
    if (this.threadCursor()) this.threadVisited.delete(this.threadCursor()!);
    this.threadCursor.set(previous);
    this.threadPages.set(this.threadHistory.length);
    this.loadComments(true);
  }
  editPost(changes: Partial<ReturnType<typeof postDraft>>): void {
    if (!this.active() || this.locked()) return;
    this.postData.update((p) => ({
      subjectId: typeof changes.subjectId === 'string' ? changes.subjectId : p.subjectId,
      medium:
        changes.medium === null || typeof changes.medium === 'string' ? changes.medium : p.medium,
      title: typeof changes.title === 'string' ? changes.title : p.title,
      body: typeof changes.body === 'string' ? changes.body : p.body,
    }));
    this.operation.set('idle');
  }
  cancelPost(): void {
    if (!this.locked()) {
      this.postData.set(postDraft());
      this.operation.set('idle');
    }
  }
  editReply(value: string): void {
    if (!this.active() || this.locked()) return;
    this.replyData.set(value);
    this.operation.set('idle');
  }
  cancelReply(): void {
    if (!this.locked()) this.replyData.set('');
  }
  chooseReport(kind: 'post' | 'comment', id: string): boolean {
    if (!['post', 'comment'].includes(kind) || !this.canReport() || this.locked()) return false;
    const p = this.selected() ?? this.feed()?.items.find((p) => p.id === id);
    const row =
      kind === 'post'
        ? (this.feed()?.items.find((p) => p.id === id) ?? (p?.id === id ? p : null))
        : this.thread()?.items.find((n) => n.id === id);
    if (!row || !row.canReport) return false;
    this.targetData.set({
      kind,
      id: row.id,
      postId: kind === 'post' ? row.id : (row as { postId: string }).postId,
      version: row.version,
    });
    this.reportData.set({ reasonKey: '', explanation: '' });
    this.operation.set('idle');
    return true;
  }
  editReport(changes: Partial<{ reasonKey: string; explanation: string }>): void {
    if (this.active() && !this.locked())
      this.reportData.update((r) => ({
        reasonKey: typeof changes.reasonKey === 'string' ? changes.reasonKey : r.reasonKey,
        explanation: typeof changes.explanation === 'string' ? changes.explanation : r.explanation,
      }));
  }
  cancelReport(): void {
    if (!this.locked()) {
      this.targetData.set(null);
      this.reportData.set({ reasonKey: '', explanation: '' });
    }
  }
  submitPost(): void {
    const c = this.context(),
      d = this.draft();
    if (!c || !this.canPost()) return;
    const input: ForumPostInput = { kind: 'post', contextRevision: c.revision, ...d };
    if (!validPostInput(input, c)) {
      this.message.set('Check the approved subject, medium and content limits.');
      return;
    }
    this.begin(input, c);
  }
  submitReply(): void {
    const c = this.context(),
      p = this.selected();
    if (!c || !p || !this.canReply()) return;
    const input: ForumReplyInput = {
      kind: 'reply',
      contextRevision: c.revision,
      postId: p.id,
      postVersion: p.version,
      body: this.replyDraft(),
    };
    if (!validReplyInput(input, c, p)) {
      this.message.set('Check the approved reply limits.');
      return;
    }
    this.begin(input, c);
  }
  submitReport(): void {
    const c = this.context(),
      target = this.reportTarget(),
      d = this.reportDraft();
    if (!c || !target || !this.canReport()) return;
    const input: ForumReportInput = {
      kind: 'report',
      contextRevision: c.revision,
      target: { ...target },
      reasonKey: d.reasonKey,
      explanation: d.explanation.trim() ? d.explanation : null,
    };
    if (!validReportInput(input, c, this.currentTarget(target))) {
      this.message.set('Choose an approved reason and permitted explanation.');
      return;
    }
    this.begin(input, c);
  }
  private currentTarget(t: ForumTarget): ForumTarget | null {
    const row =
      t.kind === 'post'
        ? (this.feed()?.items.find((p) => p.id === t.id) ??
          (this.selected()?.id === t.id ? this.selected() : null))
        : this.thread()?.items.find((n) => n.id === t.id);
    return row?.canReport
      ? {
          kind: t.kind,
          id: row.id,
          postId: t.kind === 'post' ? row.id : (row as { postId: string }).postId,
          version: row.version,
        }
      : null;
  }
  private begin(input: ForumInput, c: ForumContext): void {
    const s = this.scope();
    if (!s || !this.port?.reconcile || this.locked() || !this.mayRetry()) return;
    this.pending = {
      input: structuredClone(input),
      operationId: crypto.randomUUID(),
      context: c,
      selected: this.selected(),
    };
    const op = this.pending,
      epoch = ++this.operationEpoch;
    this.operation.set('checking');
    this.message.set('');
    this.receiptData.set(null);
    this.requests.check?.unsubscribe();
    this.requests.operation?.unsubscribe();
    let emitted = false;
    const current = () =>
      this.current(s, c) && epoch === this.operationEpoch && this.pending === op;
    this.requests.check = defer(() => this.port!.readContext())
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const fresh = forumContext(v, s.identity!.id);
          if (!fresh) {
            this.operation.set('check-failed');
            this.pending = null;
            return;
          }
          if (JSON.stringify(fresh) !== JSON.stringify(c)) {
            this.pending = null;
            this.changedContext(fresh);
            this.contextLoad.set(fresh.subjects.some((s) => s.browse) ? 'ready' : 'restricted');
            this.operation.set('context-changed');
            return;
          }
          this.perform(false, s, op);
        },
        error: (e) => {
          if (!current()) return;
          this.pending = null;
          this.operation.set('check-failed');
          this.error(s, e, (state) => {
            if (state === 'limited') this.feedLoad.set('limited');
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
  reconcile(): void {
    const s = this.scope();
    if (
      s &&
      this.operation() === 'uncertain' &&
      this.pending &&
      this.port?.reconcile &&
      this.mayRetry()
    )
      this.perform(true, s, this.pending);
  }
  private perform(
    reconcile: boolean,
    s: Owner,
    op: NonNullable<TeacherCommunity['pending']>,
  ): void {
    const epoch = ++this.operationEpoch;
    this.operation.set(reconcile ? 'reconciling' : 'pending');
    let emitted = false;
    const current = () =>
      this.current(s, op.context) && epoch === this.operationEpoch && this.pending === op;
    const call = (): Observable<unknown> =>
      reconcile
        ? this.port!.reconcile!(op.input.kind, op.operationId, op.context.revision)
        : op.input.kind === 'post'
          ? this.port!.createPost!(Object.freeze({ ...op.input }), op.operationId)
          : op.input.kind === 'reply'
            ? this.port!.reply!(Object.freeze({ ...op.input }), op.operationId)
            : this.port!.report!(
                Object.freeze({ ...op.input, target: Object.freeze({ ...op.input.target }) }),
                op.operationId,
              );
    this.requests.operation = defer(call)
      .pipe(take(1), timeout(15000))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          emitted = true;
          const r = forumReceipt(v, op.context, op.input, op.operationId, op.selected);
          if (!r || r.outcome === 'unknown') {
            this.operation.set('uncertain');
            return;
          }
          this.pending = null;
          this.receiptData.set(r);
          this.operation.set(r.outcome === 'accepted' ? 'confirmed' : 'not-applied');
          if (r.outcome !== 'accepted') return;
          if (op.input.kind === 'post') {
            this.postData.set(postDraft());
            this.refreshFeed();
          }
          if (op.input.kind === 'reply') {
            this.replyData.set('');
            this.selectedData.set(r.post);
            this.replacePost(r.post!);
            this.threadCursor.set(null);
            this.threadHistory = [];
            this.threadPages.set(0);
            this.threadVisited.clear();
            if (!r.post!.body || r.post!.visibility !== 'visible') this.hideThread(r.post!);
            else this.loadComments();
          }
          if (op.input.kind === 'report') {
            this.targetData.set(null);
            this.reportData.set({ reasonKey: '', explanation: '' });
          }
        },
        error: (e) => {
          if (!current()) return;
          this.operation.set('uncertain');
          this.error(s, e, (state) => {
            if (state === 'limited') this.feedLoad.set('limited');
          });
        },
        complete: () => {
          if (current() && !emitted) this.operation.set('uncertain');
        },
      });
  }
}
