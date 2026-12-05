import { Injectable, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Observable, Subscription, defer, take, timeout } from 'rxjs';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import { PublishedPaperHandoff } from './xact-paper.model';
import { bankId } from './xact-question-bank.model';
import {
  AssignmentContext,
  AssignmentRoster,
  AssignmentInput,
  AssignmentPage,
  AssignmentDetail,
  AssignedAttempt,
  AssignedResult,
  SubmissionPage,
  AssignmentAnalytics,
  ConfirmedAssignment,
  TEACHER_ASSIGNMENT_PORT,
  assignmentContext,
  assignmentRoster,
  assignmentInput,
  assignmentPage,
  assignmentDetail,
  assignedResult,
  submissionPage,
  assignmentAnalytics,
  confirmedAssignment,
  paperKey,
  scopeKey,
  colomboTimestamp,
  completionRate,
} from './xact-assignment.model';

interface Preparation {
  paperKey: string;
  scopeKey: string;
  title: string;
  instructions: string;
  openDate: string;
  openTime: string;
  dueDate: string;
  dueTime: string;
  duration: number | null;
  attemptLimit: number | null;
  revealPolicy: string | null;
  mode: 'individual' | 'class';
  selected: string[];
}
const empty = (): Preparation => ({
  paperKey: '',
  scopeKey: '',
  title: '',
  instructions: '',
  openDate: '',
  openTime: '',
  dueDate: '',
  dueTime: '',
  duration: null,
  attemptLimit: null,
  revealPolicy: null,
  mode: 'individual',
  selected: [],
});
@Injectable()
export class TeacherAssignments {
  readonly account = inject(TeacherAccount);
  private readonly application = inject(TeacherApplication);
  private readonly port = inject(TEACHER_ASSIGNMENT_PORT);
  private readonly destroy = inject(DestroyRef);
  readonly available = !!this.port;
  private scope = computed(() => ({
    session: this.account.currentSession(),
    approval: this.application.snapshot(),
  }));
  readonly authorized = computed(
    () =>
      validTeacherSession(this.scope().session) &&
      this.scope().approval?.ownerId === this.scope().session?.identity?.id &&
      this.scope().approval?.state === 'approved',
  );
  private owner = signal<ReturnType<typeof this.scope> | null>(null);
  private active = () =>
    !this.destroy.destroyed &&
    this.authorized() &&
    validTeacherSession(this.scope().session) &&
    this.owner()?.session === this.scope().session &&
    this.owner()?.approval === this.scope().approval;
  private contextData = signal<AssignmentContext | null>(null);
  private rosterData = signal<AssignmentRoster | null>(null);
  private listData = signal<AssignmentPage | null>(null);
  private detailData = signal<AssignmentDetail | null>(null);
  private submissionsData = signal<SubmissionPage | null>(null);
  private resultData = signal<AssignedResult | null>(null);
  private analyticsData = signal<AssignmentAnalytics | null>(null);
  private preparationData = signal<Preparation>(empty());
  readonly context = computed(() => (this.active() ? this.contextData() : null));
  readonly canRead = computed(() => this.enabled());
  readonly roster = computed(() => (this.active() ? this.rosterData() : null));
  readonly assignments = computed(() => (this.active() ? this.listData() : null));
  readonly detail = computed(() => (this.active() ? this.detailData() : null));
  readonly submissions = computed(() => (this.active() ? this.submissionsData() : null));
  readonly result = computed(() => (this.active() ? this.resultData() : null));
  readonly analytics = computed(() => (this.active() ? this.analyticsData() : null));
  readonly preparation = computed(() => (this.active() ? this.preparationData() : empty()));
  readonly rate = computed(() => completionRate(this.analytics()));
  readonly paper = computed(
    () => this.context()?.papers.find((p) => paperKey(p) === this.preparation().paperKey) ?? null,
  );
  readonly selectedScope = computed(
    () => this.context()?.scopes.find((s) => scopeKey(s) === this.preparation().scopeKey) ?? null,
  );
  readonly policy = computed(
    () =>
      this.context()?.policies.find(
        (p) =>
          p.paperId === this.paper()?.paperId &&
          p.publishedVersion === this.paper()?.publishedVersion &&
          p.classReference === this.selectedScope()?.classReference &&
          p.batchReference === this.selectedScope()?.batchReference,
      ) ?? null,
  );
  readonly compatibleScopes = computed(
    () =>
      this.context()?.scopes.filter(
        (s) => s.subject === this.paper()?.subject && s.medium === this.paper()?.medium,
      ) ?? [],
  );
  readonly busy = signal(false);
  readonly message = signal('');
  readonly confirmation = signal<'scope' | 'create' | null>(null);
  private pendingScope: Partial<Preparation> | null = null;
  private validation: { id: string; expiresAt: number; input: AssignmentInput } | null = null;
  private unknownInput: AssignmentInput | null = null;
  readonly unknownOperation = signal<string | null>(null);
  readonly outcome = signal<{
    kind: 'complete' | 'partial';
    accepted: string[] | null;
    rejected: string[] | null;
    assignmentId: string;
  } | null>(null);
  readonly search = signal('');
  readonly statusFilter = signal('');
  private request?: Subscription;
  private epoch = 0;
  private kind: 'read' | 'create' = 'read';
  private rosterCursors = new Set<string>();
  private listCursors = new Set<string>();
  private submissionCursors = new Set<string>();
  private knownAssignmentIds = new Set<string>();
  constructor() {
    let previous = this.scope();
    effect(() => {
      const now = this.scope();
      if (now !== previous) {
        previous = now;
        untracked(() => this.clear());
      }
    });
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    this.destroy.onDestroy(() => this.clear());
  }
  private cancel() {
    this.epoch++;
    this.request?.unsubscribe();
    this.busy.set(false);
  }
  private invalidate() {
    this.validation = null;
    this.confirmation.set(null);
  }
  private clearReports() {
    this.detailData.set(null);
    this.submissionsData.set(null);
    this.resultData.set(null);
    this.analyticsData.set(null);
    this.submissionCursors.clear();
  }
  private clear() {
    this.cancel();
    this.owner.set(null);
    this.contextData.set(null);
    this.rosterData.set(null);
    this.listData.set(null);
    this.clearReports();
    this.preparationData.set(empty());
    this.invalidate();
    this.unknownInput = null;
    this.unknownOperation.set(null);
    this.outcome.set(null);
    this.message.set('');
    this.rosterCursors.clear();
    this.listCursors.clear();
    this.knownAssignmentIds.clear();
  }
  private enter() {
    if (!this.authorized() || !validTeacherSession(this.scope().session) || this.destroy.destroyed)
      return false;
    if (!this.owner()) this.owner.set(this.scope());
    return this.active();
  }
  private locked() {
    return !!this.unknownOperation() || (this.busy() && this.kind === 'create');
  }
  private enabled() {
    return (
      this.active() && !!this.context() && ['available', 'partial'].includes(this.context()!.state)
    );
  }
  refresh(): void {
    if (!this.port || !this.enter() || this.busy() || this.locked()) return;
    this.contextData.set(null);
    this.rosterData.set(null);
    this.listData.set(null);
    this.clearReports();
    this.preparationData.set(empty());
    this.invalidate();
    this.outcome.set(null);
    this.listCursors.clear();
    this.rosterCursors.clear();
    this.read(
      () => this.port!.readContext(),
      (v) => {
        const c = assignmentContext(v, this.scope().session!.identity!.id);
        if (!c) return false;
        this.contextData.set(c);
        return true;
      },
    );
  }
  filter(search: string, status: string): void {
    if (
      this.locked() ||
      (search && !this.context()?.searchSupported) ||
      (status && !this.context()?.statuses.some((s) => s.id === status))
    )
      return;
    this.cancel();
    this.search.set(search);
    this.statusFilter.set(status);
    this.listData.set(null);
    this.listCursors.clear();
    this.clearReports();
  }
  loadAssignments(next = false): void {
    const c = this.context(),
      page = this.assignments(),
      cursor = next ? page?.nextCursor : null;
    if (
      !this.port ||
      !this.enabled() ||
      this.busy() ||
      (next && (!cursor || this.listCursors.has(cursor!)))
    )
      return;
    this.clearReports();
    this.listData.set(null);
    this.read(
      () =>
        this.port!.list(c!.revision, {
          search: this.search(),
          status: this.statusFilter(),
          cursor: cursor ?? null,
        }),
      (v) => {
        const data = assignmentPage(v, c!);
        if (
          !data ||
          (data.nextCursor && (data.nextCursor === cursor || this.listCursors.has(data.nextCursor)))
        )
          return false;
        if (cursor) this.listCursors.add(cursor);
        this.listData.set(data);
        for (const a of data.items) this.knownAssignmentIds.add(a.id);
        return true;
      },
    );
  }
  selectPaper(value: PublishedPaperHandoff): void {
    const p = this.context()?.papers.find(
      (p) =>
        paperKey(p) === paperKey(value) &&
        p.subject === value.subject &&
        p.medium === value.medium &&
        value.assignmentEligible === true,
    );
    if (p) this.changeScope({ paperKey: paperKey(p), scopeKey: '' });
  }
  choosePaper(key: string): void {
    const p = this.context()?.papers.find((p) => paperKey(p) === key);
    if (p) this.selectPaper(p);
  }
  chooseScope(key: string): void {
    if (this.compatibleScopes().some((s) => scopeKey(s) === key))
      this.changeScope({ scopeKey: key });
  }
  private changeScope(value: Partial<Preparation>): void {
    if (!this.enabled() || this.locked()) return;
    if (this.preparation().selected.length || this.preparation().mode === 'class') {
      this.pendingScope = value;
      this.confirmation.set('scope');
      return;
    }
    this.applyScope(value);
  }
  confirmScope(discard: boolean): void {
    if (this.confirmation() !== 'scope') return;
    const value = this.pendingScope;
    this.pendingScope = null;
    this.confirmation.set(null);
    if (discard && value && !this.locked()) this.applyScope(value);
  }
  private applyScope(value: Partial<Preparation>) {
    this.cancel();
    this.preparationData.set({
      ...this.preparation(),
      ...value,
      selected: [],
      mode: 'individual',
      duration: null,
      attemptLimit: null,
      revealPolicy: null,
    });
    this.rosterData.set(null);
    this.rosterCursors.clear();
    this.clearReports();
    this.invalidate();
  }
  loadRoster(next = false): void {
    const c = this.context(),
      p = this.paper(),
      s = this.selectedScope(),
      old = this.roster(),
      cursor = next ? old?.nextCursor : null;
    if (
      !this.port ||
      !this.enabled() ||
      !p ||
      !s ||
      !this.policy() ||
      this.busy() ||
      (next && (!cursor || this.rosterCursors.has(cursor)))
    )
      return;
    this.invalidate();
    this.read(
      () => this.port!.readRoster(c!.revision, p, s, cursor ?? null),
      (v) => {
        const data = assignmentRoster(v, c!, p, s);
        if (
          !data ||
          (data.nextCursor &&
            (data.nextCursor === cursor || this.rosterCursors.has(data.nextCursor)))
        )
          return false;
        if (cursor && old && old.revision === data.revision) {
          for (const row of data.students) {
            const prior = old.students.find((r) => r.reference === row.reference);
            if (prior && JSON.stringify(prior) !== JSON.stringify(row)) return false;
          }
          data.students = [
            ...old.students.filter((r) => !data.students.some((n) => n.reference === r.reference)),
            ...data.students,
          ];
        } else {
          this.preparationData.set({ ...this.preparation(), selected: [], mode: 'individual' });
          this.rosterCursors.clear();
        }
        if (cursor) this.rosterCursors.add(cursor);
        this.rosterData.set(data);
        return true;
      },
      () => this.rosterData.set(null),
    );
  }
  toggle(reference: string, checked: boolean): void {
    if (
      !this.enabled() ||
      this.locked() ||
      !this.roster()?.students.some((s) => s.reference === reference && s.eligible)
    )
      return;
    const selected = this.preparation().selected.filter((id) => id !== reference);
    if (checked) selected.push(reference);
    this.cancel();
    this.preparationData.set({ ...this.preparation(), mode: 'individual', selected });
    this.invalidate();
  }
  selectLoaded(): void {
    for (const row of this.roster()?.students ?? [])
      if (row.eligible) this.toggle(row.reference, true);
  }
  clearSelection(): void {
    if (this.locked()) return;
    this.cancel();
    this.preparationData.set({ ...this.preparation(), selected: [], mode: 'individual' });
    this.invalidate();
  }
  classRecipients(): void {
    if (
      !this.enabled() ||
      this.locked() ||
      !this.policy()?.canAssignClass ||
      !this.roster()?.classSnapshot
    )
      return;
    this.cancel();
    this.preparationData.set({ ...this.preparation(), selected: [], mode: 'class' });
    this.invalidate();
  }
  change(
    key:
      | 'title'
      | 'instructions'
      | 'openDate'
      | 'openTime'
      | 'dueDate'
      | 'dueTime'
      | 'duration'
      | 'attemptLimit'
      | 'revealPolicy',
    value: string | number | null,
  ): void {
    if (!this.enabled() || this.locked()) return;
    this.cancel();
    this.preparationData.set({ ...this.preparation(), [key]: value });
    this.invalidate();
  }
  input(): AssignmentInput | null {
    const c = this.context(),
      r = this.roster(),
      p = this.paper(),
      s = this.selectedScope(),
      policy = this.policy(),
      d = this.preparation();
    if (!c || !r || !p || !s || !policy) return null;
    const opensAt = colomboTimestamp(d.openDate, d.openTime),
      dueAt = colomboTimestamp(d.dueDate, d.dueTime);
    if (!opensAt || !dueAt) return null;
    return assignmentInput(
      {
        contextRevision: c.revision,
        policyId: policy.id,
        rosterRevision: r.revision,
        paper: p,
        classReference: s.classReference,
        batchReference: s.batchReference,
        title: policy.titleSupported ? d.title : null,
        instructions: policy.instructionsSupported ? d.instructions : null,
        opensAt,
        dueAt,
        timezone: 'Asia/Colombo',
        duration: d.duration,
        attemptLimit: d.attemptLimit,
        revealPolicy: policy.revealPolicies ? d.revealPolicy : null,
        recipients:
          d.mode === 'class'
            ? { mode: 'class', snapshot: r.classSnapshot }
            : {
                mode: 'individual',
                students: d.selected
                  .map((id) => r.students.find((s) => s.reference === id))
                  .filter(Boolean),
              },
      },
      c,
      r,
    );
  }
  review(): void {
    const input = this.input();
    if (!this.port || !input || !this.enabled() || this.busy() || this.locked()) {
      this.message.set('Complete approved assignment configuration');
      return;
    }
    this.invalidate();
    this.read(
      () => this.port!.review(input),
      (v) => {
        const x = v as any;
        if (
          !x ||
          x.ownerId !== this.context()?.ownerId ||
          !bankId(x.validationId) ||
          !Number.isFinite(x.expiresAt) ||
          x.expiresAt <= Date.now() ||
          x.allowed !== true ||
          JSON.stringify(assignmentInput(x.input, this.context()!, this.roster()!)) !==
            JSON.stringify(input)
        )
          return false;
        this.validation = { id: x.validationId, expiresAt: x.expiresAt, input };
        this.confirmation.set('create');
        return true;
      },
    );
  }
  cancelReview(): void {
    this.invalidate();
  }
  canCreate(): boolean {
    return (
      this.enabled() &&
      !this.busy() &&
      !this.locked() &&
      !!this.validation &&
      this.validation.expiresAt > Date.now() &&
      JSON.stringify(this.input()) === JSON.stringify(this.validation.input)
    );
  }
  create(): void {
    if (this.confirmation() !== 'create' || !this.port || !this.canCreate()) return;
    const validation = this.validation!,
      input = validation.input,
      operation = crypto.randomUUID();
    this.invalidate();
    this.outcome.set(null);
    this.kind = 'create';
    this.read(
      () => this.port!.create(input, validation.id, operation),
      (v) => this.acceptCreation(v, input, operation),
      () => {
        this.unknownOperation.set(operation);
        this.unknownInput = input;
        this.message.set('Assignment outcome unknown. Reconcile before continuing.');
      },
      true,
    );
  }
  private acceptCreation(value: unknown, input: AssignmentInput, operation: string): boolean {
    const v = value as any,
      a = confirmedAssignment(v?.assignment, this.scope().session!.identity!.id);
    if (
      !v ||
      v.operationId !== operation ||
      !['complete', 'partial'].includes(v.outcome) ||
      !a ||
      paperKey(a.paper) !== paperKey(input.paper) ||
      a.paper.subject !== input.paper.subject ||
      a.paper.medium !== input.paper.medium ||
      a.classReference !== input.classReference ||
      a.batchReference !== input.batchReference ||
      a.opensAt !== input.opensAt ||
      a.dueAt !== input.dueAt ||
      a.duration !== input.duration ||
      a.attemptLimit !== input.attemptLimit ||
      (input.title !== null && a.title !== input.title) ||
      this.knownAssignmentIds.has(a.id)
    )
      return false;
    if (input.recipients.mode === 'individual') {
      if (
        !Array.isArray(v.accepted) ||
        !Array.isArray(v.rejected) ||
        ![...v.accepted, ...v.rejected].every(
          (id) =>
            input.recipients.mode === 'individual' &&
            input.recipients.students.some((s) => s.reference === id),
        ) ||
        new Set([...v.accepted, ...v.rejected]).size !== v.accepted.length + v.rejected.length ||
        v.accepted.length + v.rejected.length !== input.recipients.students.length ||
        (v.outcome === 'complete' && v.rejected.length !== 0) ||
        a.recipientCount !== v.accepted.length
      )
        return false;
    } else if (
      v.accepted !== null ||
      v.rejected !== null ||
      v.recipientSnapshot !== input.recipients.snapshot
    )
      return false;
    this.outcome.set({
      kind: v.outcome,
      accepted: v.accepted === null ? null : [...v.accepted],
      rejected: v.rejected === null ? null : [...v.rejected],
      assignmentId: a.id,
    });
    this.knownAssignmentIds.add(a.id);
    const old = this.assignments();
    this.listData.set({
      items: [a, ...(old?.items ?? [])],
      nextCursor: old?.nextCursor ?? null,
      total: null,
      partial: true,
    });
    this.preparationData.set(empty());
    this.rosterData.set(null);
    this.clearReports();
    this.message.set(
      v.outcome === 'partial'
        ? 'Assignment partially accepted by backend'
        : 'Assignment confirmed by backend',
    );
    return true;
  }
  reconcile(): void {
    const id = this.unknownOperation(),
      input = this.unknownInput;
    if (!this.port || !id || !input || !this.active() || this.busy()) return;
    this.read(
      () => this.port!.reconcile(id),
      (v) => {
        const x = v as any;
        if (x?.operationId !== id || x.resolved !== true) return false;
        if (x.outcome === 'not-applied' && x.assignment === null) {
          this.unknownOperation.set(null);
          this.unknownInput = null;
          this.message.set('Assignment confirmed not applied');
          return true;
        }
        if (!this.acceptCreation(x, input, id)) return false;
        this.unknownOperation.set(null);
        this.unknownInput = null;
        return true;
      },
    );
  }
  openAssignment(a: ConfirmedAssignment): void {
    if (!this.port || !this.enabled() || this.locked() || !this.assignments()?.items.includes(a))
      return;
    this.clearReports();
    this.read(
      () => this.port!.detail(a.id),
      (v) => {
        const d = assignmentDetail(v, this.context()!.ownerId, a.id);
        if (!d || paperKey(d.assignment.paper) !== paperKey(a.paper)) return false;
        this.detailData.set(d);
        return true;
      },
      () => this.clearReports(),
    );
  }
  loadSubmissions(next = false): void {
    const d = this.detail(),
      cursor = next ? this.submissions()?.nextCursor : null;
    if (
      !this.port ||
      !d ||
      !this.enabled() ||
      this.busy() ||
      (next && (!cursor || this.submissionCursors.has(cursor!)))
    )
      return;
    this.submissionsData.set(null);
    this.resultData.set(null);
    this.read(
      () => this.port!.submissions(d.assignment.id, d.reportRevision, cursor ?? null),
      (v) => {
        const page = submissionPage(v, d);
        if (
          !page ||
          (page.nextCursor &&
            (page.nextCursor === cursor || this.submissionCursors.has(page.nextCursor)))
        )
          return false;
        if (cursor) this.submissionCursors.add(cursor);
        this.submissionsData.set(page);
        return true;
      },
      () => this.submissionsData.set(null),
    );
  }
  openResult(attempt: AssignedAttempt): void {
    const d = this.detail();
    if (
      !this.port ||
      !d ||
      !this.enabled() ||
      this.locked() ||
      !this.submissions()?.items.includes(attempt) ||
      !attempt.resultAvailable ||
      !attempt.resultReference
    )
      return;
    this.resultData.set(null);
    this.read(
      () =>
        this.port!.result(
          d.assignment.id,
          d.reportRevision,
          attempt.reference,
          attempt.resultReference!,
        ),
      (v) => {
        const r = assignedResult(v, d, attempt);
        if (!r) return false;
        this.resultData.set(r);
        return true;
      },
      () => this.resultData.set(null),
    );
  }
  loadAnalytics(): void {
    const d = this.detail();
    if (!this.port || !d || !this.enabled() || this.busy()) return;
    this.analyticsData.set(null);
    this.read(
      () => this.port!.analytics(d.assignment.id, d.reportRevision),
      (v) => {
        const a = assignmentAnalytics(v, d);
        if (!a) return false;
        this.analyticsData.set(a);
        return true;
      },
      () => this.analyticsData.set(null),
    );
  }
  private read(
    operation: () => Observable<unknown>,
    accept: (v: unknown) => boolean,
    failure?: () => void,
    mutation = false,
  ) {
    this.cancel();
    this.kind = mutation ? 'create' : 'read';
    const epoch = this.epoch,
      owner = this.owner();
    this.busy.set(true);
    this.message.set('');
    let responded = false;
    const current = () => this.active() && this.owner() === owner && this.epoch === epoch;
    const fail = () => {
      if (current()) {
        this.busy.set(false);
        this.invalidate();
        this.clearReports();
        this.rosterData.set(null);
        this.listData.set(null);
        this.contextData.set(null);
        this.preparationData.set({ ...this.preparation(), selected: [], mode: 'individual' });
        this.message.set('Assignment access denied or operation unavailable');
        failure?.();
      }
    };
    this.request = defer(operation)
      .pipe(take(1), timeout(20000), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (v) => {
          if (!current()) return;
          responded = true;
          if (!accept(v)) {
            fail();
            return;
          }
          this.busy.set(false);
        },
        error: fail,
        complete: () => {
          if (!responded) fail();
        },
      });
  }
}
