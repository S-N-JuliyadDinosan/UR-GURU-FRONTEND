import { Injectable, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { validTeacherSession } from '@ur/core/auth/session.service';
import { defer, Subscription, take, timeout } from 'rxjs';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import {
  BankContext,
  BankFilter,
  BankPage,
  BankQuestion,
  QuestionReference,
  QuestionSelection,
  TEACHER_QUESTION_BANK_PORT,
  QUESTION_MEDIA_ORIGINS,
  bankContext,
  bankPage,
  emptyBankFilter,
  validBankFilter,
  questionReference,
} from './xact-question-bank.model';

@Injectable()
export class TeacherQuestionBank {
  readonly account = inject(TeacherAccount);
  private readonly application = inject(TeacherApplication);
  private readonly port = inject(TEACHER_QUESTION_BANK_PORT);
  private readonly origins = inject(QUESTION_MEDIA_ORIGINS);
  private readonly destroy = inject(DestroyRef);
  readonly available = !!this.port;
  private scope = computed(() => ({
    session: this.account.currentSession(),
    identity: this.account.identity(),
    approval: this.application.snapshot(),
  }));
  readonly authorized = computed(
    () =>
      validTeacherSession(this.scope().session) &&
      !!this.scope().identity &&
      this.scope().approval?.ownerId === this.scope().identity?.id &&
      this.scope().approval?.state === 'approved',
  );
  private owner = signal<ReturnType<typeof this.scope> | null>(null);
  private contextData = signal<BankContext | null>(null);
  private pageData = signal<BankPage | null>(null);
  private selectionData = signal<readonly QuestionReference[]>([]);
  private contentData = signal<readonly BankQuestion[]>([]);
  readonly selectedContent = computed(() =>
    this.current()
      ? this.contentData().filter((q) =>
          this.selection().some((r) => r.canonicalId === q.canonicalId),
        )
      : [],
  );
  private previewData = signal<BankQuestion | null>(null);
  readonly context = computed(() => (this.current() ? this.contextData() : null));
  readonly page = computed(() => (this.current() ? this.pageData() : null));
  readonly selection = computed(() => (this.current() ? this.selectionData() : []));
  readonly preview = computed(() => (this.current() ? this.previewData() : null));
  readonly filter = signal<BankFilter>(emptyBankFilter());
  readonly pendingFilter = signal<BankFilter | null>(null);
  readonly busy = signal(false);
  readonly message = signal('');
  readonly status = computed(() =>
    !this.available
      ? 'Catalogue contract unavailable'
      : !this.authorized()
        ? 'Approved Teacher access required'
        : this.busy()
          ? 'Loading catalogue'
          : this.message() ||
            (this.context()?.state === 'denied'
              ? 'Question catalogue permission denied'
              : this.context()?.state === 'unavailable'
                ? 'External question source unavailable'
                : this.context()?.state === 'partial'
                  ? 'Partial catalogue capability'
                  : this.context()
                    ? 'Approved catalogue available'
                    : 'Refresh catalogue permissions'),
  );
  private request?: Subscription;
  private revision = 0;
  private seenCursors = new Set<string>();
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    let previous = this.scope();
    effect(() => {
      const now = this.scope();
      if (now !== previous) {
        previous = now;
        untracked(() => this.clear());
      }
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private current(): boolean {
    const now = this.scope(),
      owner = this.owner();
    return (
      !!owner &&
      this.authorized() &&
      validTeacherSession(now.session) &&
      now.session === owner.session &&
      now.identity === owner.identity &&
      now.approval === owner.approval &&
      !this.destroy.destroyed
    );
  }
  private cancel(): void {
    this.revision++;
    this.request?.unsubscribe();
    this.busy.set(false);
  }
  private clear(): void {
    this.cancel();
    this.owner.set(null);
    this.contextData.set(null);
    this.pageData.set(null);
    this.previewData.set(null);
    this.selectionData.set([]);
    this.contentData.set([]);
    this.filter.set(emptyBankFilter());
    this.pendingFilter.set(null);
    this.message.set('');
    this.seenCursors.clear();
  }
  refresh(): void {
    if (
      !this.port ||
      !this.authorized() ||
      !validTeacherSession(this.scope().session) ||
      this.busy()
    )
      return;
    // A refreshed permission snapshot invalidates old content/references, never silently upgrades versions.
    this.clear();
    this.owner.set(this.scope());
    this.read(
      () => this.port!.readContext(),
      (value) => {
        const context = bankContext(value, this.owner()!.identity!.id);
        if (!context) return false;
        this.contextData.set(context);
        return true;
      },
    );
  }
  change(key: keyof BankFilter, value: string): void {
    const next = { ...this.filter(), [key]: value };
    if (key === 'subject')
      Object.assign(next, {
        paper: '',
        year: '',
        medium: '',
        syllabus: '',
        topic: '',
        difficulty: '',
      });
    if (key === 'year' || key === 'medium' || key === 'syllabus') next.paper = '';
    if (key === 'year') Object.assign(next, { medium: '', syllabus: '' });
    if (key === 'paper' && value) {
      const paper = this.context()?.papers.find(
        (p) => p.id === value && p.subject === next.subject,
      );
      if (!paper) return;
      Object.assign(next, {
        year: String(paper.year),
        medium: paper.medium,
        syllabus: paper.syllabus,
      });
    }
    if (
      this.selection().some(
        (q) =>
          q.subject !== next.subject ||
          q.medium !== next.medium ||
          (next.syllabus && q.syllabus !== next.syllabus),
      )
    ) {
      this.pendingFilter.set(next);
      return;
    }
    this.apply(next);
  }
  confirmFilter(discard: boolean): void {
    const next = this.pendingFilter();
    this.pendingFilter.set(null);
    if (next && discard) {
      this.selectionData.set([]);
      this.contentData.set([]);
      this.apply(next);
    }
  }
  private apply(next: BankFilter): void {
    this.cancel();
    this.pageData.set(null);
    this.previewData.set(null);
    this.filter.set(next);
    this.seenCursors.clear();
    this.message.set('');
  }
  load(next = false): void {
    if (!this.current()) {
      this.clear();
      return;
    }
    const context = this.context(),
      filter = { ...this.filter() },
      cursor = next ? this.page()?.nextCursor : null;
    if (
      !this.port ||
      !context ||
      !['available', 'partial'].includes(context.state) ||
      this.busy() ||
      !validBankFilter(filter, context) ||
      (next && (!cursor || this.seenCursors.has(cursor)))
    )
      return;
    this.pageData.set(null);
    this.previewData.set(null);
    this.read(
      () => this.port!.readQuestions(context.revision, filter, cursor ?? null),
      (value) => {
        const page = bankPage(value, context, filter, this.origins);
        if (
          !page ||
          (page.nextCursor && (page.nextCursor === cursor || this.seenCursors.has(page.nextCursor)))
        )
          return false;
        if (cursor) this.seenCursors.add(cursor);
        this.pageData.set(page);
        return true;
      },
    );
  }
  private read(
    operation: () => import('rxjs').Observable<unknown>,
    accept: (value: unknown) => boolean,
  ): void {
    this.cancel();
    const revision = this.revision;
    this.busy.set(true);
    this.message.set('');
    let responded = false;
    const valid = () => this.current() && revision === this.revision;
    const fail = () => {
      if (valid()) {
        this.busy.set(false);
        this.pageData.set(null);
        this.previewData.set(null);
        this.selectionData.set([]);
        this.contentData.set([]);
        this.contextData.set(null);
        this.message.set('Catalogue response unavailable. Retry the read.');
      }
    };
    this.request = defer(operation)
      .pipe(take(1), timeout(20000), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (value) => {
          if (!valid()) return;
          responded = true;
          if (!accept(value)) {
            fail();
            return;
          }
          this.busy.set(false);
        },
        error: () => fail(),
        complete: () => {
          if (!responded) fail();
        },
      });
  }
  show(q: BankQuestion): void {
    if (this.current() && this.page()?.items.includes(q)) this.previewData.set(q);
  }
  close(): void {
    this.previewData.set(null);
  }
  select(q: BankQuestion): void {
    if (
      !this.current() ||
      !this.page()?.items.includes(q) ||
      this.selection().some((s) => s.canonicalId === q.canonicalId)
    )
      return;
    if (
      this.selection().some(
        (s) => s.subject !== q.subject || s.medium !== q.medium || s.syllabus !== q.syllabus,
      )
    ) {
      this.message.set('Choose a compatible question syllabus');
      return;
    }
    this.selectionData.set([...this.selection(), questionReference(q)]);
    this.contentData.set([...this.selectedContent(), q]);
  }
  remove(id: string): void {
    this.selectionData.set(this.selection().filter((q) => q.canonicalId !== id));
    this.contentData.set(this.contentData().filter((q) => q.canonicalId !== id));
  }
  selected(id: string): boolean {
    return this.selection().some((q) => q.canonicalId === id);
  }
  /** References only. T17 MUST revalidate rights, permission and all immutable versions before use. */
  preparationReferences(): QuestionSelection | null {
    const c = this.context();
    if (!this.current() || !c || !this.selection().length) return null;
    return Object.freeze({
      ownerId: c.ownerId,
      authorizationRevision: c.revision,
      references: Object.freeze([...this.selection()]),
      requiresRevalidation: true,
    });
  }
}
