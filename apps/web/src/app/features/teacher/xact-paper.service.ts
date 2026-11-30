import { Injectable, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { validTeacherSession } from '@ur/core/auth/session.service';
import { defer, Observable, Subscription, take, timeout } from 'rxjs';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import { TeacherQuestionBank } from './xact-question-bank.service';
import {
  BankQuestion,
  QUESTION_MEDIA_ORIGINS,
  QuestionReference,
  questionReference,
} from './xact-question-bank.model';
import {
  PaperInput,
  PrivatePaper,
  RemotePaper,
  PaperEvidence,
  PaperPolicy,
  PublishedPaperHandoff,
  TEACHER_PAPER_PORT,
  paperInput,
  paperPolicy,
  remotePaper,
  approvedInput,
  completePaper,
  totalMarks,
  samePaper,
  paperEvidence,
} from './xact-paper.model';

@Injectable()
export class TeacherPapers {
  readonly account = inject(TeacherAccount);
  private readonly application = inject(TeacherApplication);
  private readonly port = inject(TEACHER_PAPER_PORT);
  private readonly origins = inject(QUESTION_MEDIA_ORIGINS);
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
  private draftsData = signal<PrivatePaper[]>([]);
  private recordsData = signal<RemotePaper[] | null>(null);
  private policyData = signal<PaperPolicy | null>(null);
  private bankSource = signal<TeacherQuestionBank | null>(null);
  private bankContextStamp: ReturnType<TeacherQuestionBank['context']> = null;
  readonly policy = computed(() => (this.active() ? this.policyData() : null));
  readonly records = computed(() => (this.active() ? this.recordsData() : null));
  readonly drafts = computed(() => (this.active() ? this.draftsData() : []));
  readonly configurations = computed(
    () =>
      this.policy()?.configurations ??
      this.bankSource()
        ?.context()
        ?.papers.map((p) => ({ subject: p.subject, medium: p.medium, syllabus: p.syllabus })) ??
      [],
  );
  private editorData = signal<PrivatePaper | null>(null);
  readonly editor = computed(() => (this.active() ? this.editorData() : null));
  private targetData = signal<RemotePaper | null>(null);
  readonly target = computed(() => (this.active() ? this.targetData() : null));
  readonly busy = signal(false);
  readonly message = signal('');
  readonly confirmation = signal<'discard' | 'configure' | 'publish' | null>(null);
  private pendingConfiguration: Partial<PaperInput> | null = null;
  private evidenceData = signal<PaperEvidence | null>(null);
  private invalidItemsData = signal<readonly string[]>([]);
  readonly invalidItems = computed(() => (this.active() ? this.invalidItemsData() : []));
  readonly evidence = computed(() => (this.active() ? this.evidenceData() : null));
  readonly unknownOperation = signal<string | null>(null);
  private pendingMutation: {
    id: string;
    paperId: string | null;
    input: PaperInput;
    publication: boolean;
  } | null = null;
  readonly previewOpen = signal(false);
  private content = new Map<string, BankQuestion>();
  private request?: Subscription;
  private epoch = 0;
  readonly marks = computed(() =>
    this.editor() ? totalMarks(this.editor()!, this.policy()) : null,
  );
  readonly readonly = computed(() => this.target()?.state === 'published');
  readonly previewQuestions = computed(() => {
    if (!this.active() || !this.editor() || !this.previewOpen()) return [];
    if (this.evidence()) return this.evidence()!.questions;
    if (!this.bankSource()?.context() || this.bankSource()?.context() !== this.bankContextStamp)
      return [];
    return this.editor()!
      .references.map((r) => this.content.get(this.key(r)))
      .filter((q): q is BankQuestion => !!q);
  });
  constructor() {
    let previous = this.scope();
    effect(() => {
      const now = this.scope();
      if (now !== previous) {
        previous = now;
        untracked(() => this.clear());
      }
    });
    effect(() => {
      const bank = this.bankSource();
      const c = bank?.context();
      if (bank && c !== this.bankContextStamp)
        untracked(() => {
          this.bankContextStamp = c ?? null;
          this.content.clear();
          this.invalidate();
        });
    });
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    this.destroy.onDestroy(() => this.clear());
  }
  private clear() {
    this.cancel();
    this.owner.set(null);
    this.draftsData.set([]);
    this.recordsData.set(null);
    this.policyData.set(null);
    this.bankSource.set(null);
    this.bankContextStamp = null;
    this.editorData.set(null);
    this.targetData.set(null);
    this.content.clear();
    this.unknownOperation.set(null);
    this.pendingMutation = null;
    this.message.set('');
    this.invalidate();
  }
  private cancel() {
    this.epoch++;
    this.request?.unsubscribe();
    this.busy.set(false);
  }
  private invalidate() {
    this.invalidItemsData.set([]);
    this.evidenceData.set(null);
    this.previewOpen.set(false);
    this.confirmation.set(null);
  }
  private key(r: QuestionReference) {
    return [
      r.canonicalId,
      r.questionVersion,
      r.translationVersion,
      r.sourcePaperId,
      r.rightsRevision,
      r.eligibilityRevision,
    ].join('\0');
  }
  private enter() {
    if (!this.authorized() || !validTeacherSession(this.scope().session)) return false;
    if (!this.owner()) this.owner.set(this.scope());
    return this.active();
  }
  private mutable() {
    return (
      this.active() &&
      !!this.editor() &&
      !this.readonly() &&
      !this.busy() &&
      !this.unknownOperation()
    );
  }
  fromBank(bank: TeacherQuestionBank): void {
    if (!this.enter() || this.busy() || this.unknownOperation() || this.readonly()) return;
    const selection = bank.preparationReferences(),
      context = bank.context();
    if (
      !selection ||
      !context ||
      selection.ownerId !== this.scope().session!.identity!.id ||
      selection.authorizationRevision !== context.revision
    )
      return;
    const questions = bank.selectedContent();
    if (
      selection.references.length !== questions.length ||
      !selection.references.every((r) =>
        questions.some((q) => JSON.stringify(questionReference(q)) === JSON.stringify(r)),
      )
    )
      return;
    const first = selection.references[0];
    if (
      !first ||
      !selection.references.every(
        (r) =>
          r.subject === first.subject && r.medium === first.medium && r.syllabus === first.syllabus,
      )
    )
      return;
    this.bankContextStamp = context;
    this.bankSource.set(bank);
    if (!this.editor()) this.create(first);
    const current = this.editor();
    if (!current) return;
    if (
      current.subject !== first.subject ||
      current.medium !== first.medium ||
      current.syllabus !== first.syllabus
    ) {
      this.message.set('Paper and question context must match');
      return;
    }
    const refs = [...current.references];
    for (const ref of selection.references)
      if (!refs.some((r) => r.canonicalId === ref.canonicalId)) refs.push(ref);
    for (const q of questions) this.content.set(this.key(questionReference(q)), q);
    this.editorData.set({ ...current, references: refs });
    this.invalidate();
    this.message.set('Questions added to private preparation');
  }
  create(configuration?: { subject: string; medium: string; syllabus: string }): void {
    if (!this.enter() || this.busy() || this.unknownOperation()) return;
    const c = configuration ?? this.configurations()[0];
    if (
      !c ||
      !this.configurations().some(
        (p) => p.subject === c.subject && p.medium === c.medium && p.syllabus === c.syllabus,
      )
    )
      return;
    this.targetData.set(null);
    this.editorData.set({
      localId: 'local-paper-' + crypto.randomUUID(),
      localRevision: 0,
      title: '',
      instructions: '',
      ...c,
      duration: null,
      references: [],
    });
    this.invalidate();
    this.message.set('Private preparation is memory only');
  }
  edit(draft: PrivatePaper): void {
    if (!this.active() || this.busy() || this.unknownOperation() || !this.drafts().includes(draft))
      return;
    this.targetData.set(null);
    this.editorData.set({ ...draft, references: [...draft.references] });
    this.invalidate();
  }
  change(
    key: 'title' | 'instructions' | 'duration' | 'subject' | 'medium' | 'syllabus',
    value: string | number | null,
  ): void {
    if (!this.mutable()) return;
    const next = { ...this.editor()!, [key]: value };
    if (
      ['subject', 'medium', 'syllabus'].includes(key) &&
      next.references.some(
        (r) =>
          r.subject !== next.subject || r.medium !== next.medium || r.syllabus !== next.syllabus,
      )
    ) {
      this.pendingConfiguration = { [key]: value };
      this.confirmation.set('configure');
      return;
    }
    this.editorData.set(next);
    this.invalidate();
  }
  confirmConfiguration(discard: boolean): void {
    if (this.confirmation() !== 'configure') return;
    const next = this.pendingConfiguration;
    this.pendingConfiguration = null;
    this.confirmation.set(null);
    if (discard && this.mutable() && next) {
      this.editorData.set({ ...this.editor()!, ...next, references: [] });
      this.invalidate();
    }
  }
  move(index: number, delta: number): void {
    if (!this.mutable()) return;
    const refs = [...this.editor()!.references],
      to = index + delta;
    if (
      !Number.isInteger(index) ||
      ![-1, 1].includes(delta) ||
      index < 0 ||
      to < 0 ||
      index >= refs.length ||
      to >= refs.length
    )
      return;
    [refs[index], refs[to]] = [refs[to], refs[index]];
    this.editorData.set({ ...this.editor()!, references: refs });
    this.invalidate();
  }
  remove(id: string): void {
    if (!this.mutable()) return;
    this.editorData.set({
      ...this.editor()!,
      references: this.editor()!.references.filter((r) => r.canonicalId !== id),
    });
    this.invalidate();
  }
  saveLocal(): void {
    if (!this.mutable()) return;
    const draft = this.editor()!,
      input = paperInput(draft);
    if (
      !input ||
      !this.configurations().some(
        (c) =>
          c.subject === input.subject && c.medium === input.medium && c.syllabus === input.syllabus,
      ) ||
      (this.policy() && !approvedInput(input, this.policy()!))
    ) {
      this.message.set('Paper metadata or configuration is invalid');
      return;
    }
    const prior = this.drafts().find((d) => d.localId === draft.localId);
    if (prior && prior.localRevision !== draft.localRevision) {
      this.message.set('Draft revision conflict');
      return;
    }
    const saved = { ...input, localId: draft.localId, localRevision: draft.localRevision + 1 };
    this.draftsData.set([...this.drafts().filter((d) => d.localId !== saved.localId), saved]);
    this.editorData.set({ ...saved });
    this.invalidate();
    this.message.set('Private draft saved in memory');
  }
  cancelEdit(): void {
    if (this.busy() || this.unknownOperation()) return;
    this.editorData.set(null);
    this.targetData.set(null);
    this.invalidate();
  }
  requestDiscard(): void {
    if (this.mutable()) this.confirmation.set('discard');
  }
  discard(confirmed: boolean): void {
    if (this.confirmation() !== 'discard') return;
    this.confirmation.set(null);
    if (!confirmed || !this.mutable()) return;
    const id = this.editor()!.localId;
    this.draftsData.set(this.drafts().filter((d) => d.localId !== id));
    this.cancelEdit();
  }
  openLocalPreview(): void {
    if (this.active() && this.editor() && !this.readonly()) {
      this.evidenceData.set(null);
      this.previewOpen.set(true);
    }
  }
  refresh(): void {
    if (!this.port || !this.enter() || this.busy() || this.unknownOperation()) return;
    this.policyData.set(null);
    this.recordsData.set(null);
    this.invalidate();
    this.read(
      () => this.port!.readPolicy(),
      (value) => {
        const policy = paperPolicy(value, this.scope().session!.identity!.id);
        if (!policy) return false;
        this.policyData.set(policy);
        return true;
      },
      () => this.list(),
    );
  }
  private list(): void {
    this.read(
      () => this.port!.list(),
      (value) => {
        const v = value as { ownerId: string; papers: unknown[] };
        if (!v || v.ownerId !== this.scope().session!.identity!.id || !Array.isArray(v.papers))
          return false;
        const records = v.papers.map((p) => remotePaper(p, v.ownerId));
        if (
          records.some((p) => !p || !this.permittedPaper(p)) ||
          new Set(records.map((p) => p!.id)).size !== records.length
        )
          return false;
        this.recordsData.set(records as RemotePaper[]);
        return true;
      },
    );
  }
  openRemote(p: RemotePaper): void {
    if (
      !this.port ||
      !this.active() ||
      this.busy() ||
      this.unknownOperation() ||
      !this.records()?.includes(p)
    )
      return;
    this.read(
      () => this.port!.read(p.id),
      (value) => {
        const paper = remotePaper(value, p.ownerId);
        if (!paper || paper.id !== p.id || !this.permittedPaper(paper)) return false;
        this.targetData.set(paper);
        this.editorData.set({ ...paper, localId: 'remote-' + paper.id, localRevision: 0 });
        this.invalidate();
        return true;
      },
    );
  }
  saveRemote(): void {
    const input = paperInput(this.editor()),
      policy = this.policy(),
      target = this.target();
    if (
      !this.port ||
      !this.mutable() ||
      !input ||
      !policy?.canSave ||
      !approvedInput(input, policy)
    )
      return;
    const operationId = crypto.randomUUID();
    this.invalidate();
    this.mutate(
      operationId,
      () =>
        this.port!.saveDraft(
          input,
          target ? { id: target.id, revision: target.revision } : null,
          operationId,
        ),
      (value) => {
        const v = value as {
          operationId: string;
          complete: boolean;
          orderPersisted: boolean;
          paper: unknown;
        };
        const paper = remotePaper(v?.paper, policy.ownerId);
        if (
          !v ||
          v.operationId !== operationId ||
          !v.complete ||
          !v.orderPersisted ||
          !paper ||
          paper.state !== 'draft' ||
          (target && paper.id !== target.id) ||
          !samePaper(input, paper)
        )
          return false;
        this.install(paper);
        this.message.set('Backend draft confirmed');
        return true;
      },
    );
  }
  private permittedPaper(p: RemotePaper): boolean {
    return !!this.policy()?.configurations.some(
      (c) => c.subject === p.subject && c.medium === p.medium && c.syllabus === p.syllabus,
    );
  }
  private install(p: RemotePaper) {
    this.targetData.set(p);
    this.editorData.set({ ...p, localId: 'remote-' + p.id, localRevision: 0 });
    this.recordsData.set([...(this.records() ?? []).filter((r) => r.id !== p.id), p]);
  }
  authoritativePreview(): void {
    const p = this.target(),
      policy = this.policy();
    if (
      !this.port ||
      !this.active() ||
      !p ||
      p.state !== 'draft' ||
      !policy?.canPreview ||
      !this.editor() ||
      !samePaper(this.editor()!, p) ||
      !completePaper(p, policy) ||
      this.busy() ||
      this.unknownOperation()
    )
      return;
    this.invalidate();
    this.read(
      () => this.port!.preview(p.id, p.revision, policy.revision),
      (value) => {
        const rejected = value as {
          ownerId: string;
          paperId: string;
          draftRevision: string;
          policyRevision: string;
          eligible: boolean;
          invalidCanonicalIds: unknown;
        };
        if (
          rejected?.ownerId === p.ownerId &&
          rejected.paperId === p.id &&
          rejected.draftRevision === p.revision &&
          rejected.policyRevision === policy.revision &&
          rejected.eligible === false &&
          Array.isArray(rejected.invalidCanonicalIds)
        ) {
          this.invalidItemsData.set([
            ...new Set(
              rejected.invalidCanonicalIds.filter(
                (id): id is string =>
                  typeof id === 'string' && p.references.some((r) => r.canonicalId === id),
              ),
            ),
          ]);
          this.message.set('Question eligibility could not be confirmed');
          return true;
        }
        const evidence = paperEvidence(value, p, policy, this.origins);
        if (!evidence) return false;
        this.evidenceData.set(evidence);
        this.previewOpen.set(true);
        return true;
      },
    );
  }
  canPublish(): boolean {
    const p = this.target(),
      e = this.evidence(),
      policy = this.policy();
    return !!(
      this.active() &&
      !this.busy() &&
      !this.unknownOperation() &&
      p?.state === 'draft' &&
      policy?.canPublish &&
      e &&
      e.expiresAt > Date.now() &&
      e.paperId === p.id &&
      e.draftRevision === p.revision &&
      e.policyRevision === policy.revision &&
      this.editor() &&
      samePaper(this.editor()!, p) &&
      completePaper(p, policy)
    );
  }
  reviewPublication(): void {
    if (this.canPublish()) this.confirmation.set('publish');
  }
  publish(confirmed: boolean): void {
    if (this.confirmation() !== 'publish') return;
    this.confirmation.set(null);
    if (!confirmed || !this.canPublish() || !this.port) return;
    const p = this.target()!,
      e = this.evidence()!,
      id = crypto.randomUUID();
    this.invalidate();
    this.mutate(
      id,
      () => this.port!.publish(p.id, p.revision, e.validationId, id),
      (value) => {
        const v = value as { operationId: string; paper: unknown },
          published = remotePaper(v?.paper, p.ownerId);
        if (
          v?.operationId !== id ||
          !published ||
          published.id !== p.id ||
          published.state !== 'published' ||
          !samePaper(p, published)
        )
          return false;
        this.install(published);
        this.message.set('Immutable published version confirmed');
        return true;
      },
      true,
    );
  }
  reconcile(): void {
    const operation = this.unknownOperation();
    if (!this.port || !operation || !this.active() || this.busy()) return;
    this.read(
      () => this.port!.reconcile(operation),
      (value) => {
        const v = value as {
          operationId: string;
          resolved: boolean;
          outcome: 'applied' | 'not-applied';
          paper: unknown;
        };
        const pending = this.pendingMutation;
        if (v?.operationId !== operation || !v.resolved || !pending || pending.id !== operation)
          return false;
        if (v.outcome === 'not-applied' && v.paper === null) {
          this.unknownOperation.set(null);
          this.pendingMutation = null;
          this.invalidate();
          this.message.set('Operation confirmed not applied');
          return true;
        }
        const paper = remotePaper(v.paper, this.scope().session!.identity!.id);
        if (
          v.outcome !== 'applied' ||
          !paper ||
          (pending.paperId && paper.id !== pending.paperId) ||
          !samePaper(paper, pending.input) ||
          paper.state !== (pending.publication ? 'published' : 'draft')
        )
          return false;
        this.install(paper);
        this.unknownOperation.set(null);
        this.pendingMutation = null;
        this.invalidate();
        this.message.set('Operation reconciled by backend read');
        return true;
      },
    );
  }
  handoff(): PublishedPaperHandoff | null {
    const p = this.target();
    return this.active() &&
      !!this.policy() &&
      p?.state === 'published' &&
      approvedInput(p, this.policy()!) &&
      !!p.version &&
      p.assignmentEligible
      ? Object.freeze({
          paperId: p.id,
          publishedVersion: p.version,
          subject: p.subject,
          medium: p.medium,
          assignmentEligible: true,
        })
      : null;
  }
  private mutate(
    id: string,
    operation: () => Observable<unknown>,
    accept: (value: unknown) => boolean,
    publication = false,
  ) {
    const pending = {
      id,
      paperId: this.target()?.id ?? null,
      input: paperInput(this.editor())!,
      publication,
    };
    this.read(operation, accept, undefined, () => {
      this.pendingMutation = pending;
      this.unknownOperation.set(id);
      this.invalidate();
      this.message.set('Operation outcome unknown. Reconcile before continuing.');
    });
  }
  private read(
    operation: () => Observable<unknown>,
    accept: (value: unknown) => boolean,
    after?: () => void,
    onFailure?: () => void,
  ) {
    this.cancel();
    const epoch = this.epoch,
      owner = this.owner();
    this.busy.set(true);
    let responded = false;
    const current = () =>
      !this.destroy.destroyed && this.active() && this.owner() === owner && epoch === this.epoch;
    const fail = () => {
      if (current()) {
        this.busy.set(false);
        this.invalidate();
        this.content.clear();
        this.message.set('Paper operation unavailable or response invalid');
        onFailure?.();
      }
    };
    this.request = defer(operation)
      .pipe(take(1), timeout(20000), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (value) => {
          if (!current()) return;
          responded = true;
          if (!accept(value)) {
            fail();
            return;
          }
          this.busy.set(false);
          after?.();
        },
        error: fail,
        complete: () => {
          if (!responded) fail();
        },
      });
  }
}
