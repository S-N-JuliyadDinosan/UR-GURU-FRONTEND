import { TestBed } from '@angular/core/testing';
import { signal, computed } from '@angular/core';
import { of, Subject, throwError, EMPTY } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import { TeacherPapers } from './xact-paper.service';
import { TeacherQuestionBank } from './xact-question-bank.service';
import {
  TEACHER_QUESTION_BANK_PORT,
  bankContext,
  questionReference,
} from './xact-question-bank.model';
import {
  TEACHER_PAPER_PORT,
  paperPolicy,
  paperInput,
  remotePaper,
  completePaper,
  totalMarks,
  paperEvidence,
  validReferences,
} from './xact-paper.model';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { PaperManagerComponent } from './xact/pages/paper-manager.component';
import { paperTranslations } from './xact-paper-translations';

// Original synthetic assessment fixtures. Never bundled in production.
const catalogue = () => ({
  ownerId: 'a',
  revision: 'catalogue-v1',
  state: 'available',
  subjects: [{ id: 'science', label: 'Synthetic science' }],
  papers: [
    {
      id: 'source1',
      subject: 'science',
      medium: 'ta',
      year: 2023,
      syllabus: 'sy1',
      label: 'Original test source',
      attribution: 'Synthetic fixture',
      rightsRevision: 'rights1',
      rightsApproved: true,
      active: true,
    },
  ],
  topics: [],
  difficulties: [],
  difficultySupported: false,
});
const rawQuestion = (id = 'q1') => ({
  canonicalId: id,
  questionVersion: 'qv1',
  translationVersion: 'tv1',
  sourcePaperId: 'source1',
  rightsRevision: 'rights1',
  eligibilityRevision: 'elig1',
  subject: 'science',
  medium: 'ta',
  syllabus: 'sy1',
  text: 'சோதனை H₂O α ≤ 3',
  equation: 'x^2',
  topic: '',
  difficulty: '',
  options: [
    { id: 'a', text: 'Synthetic option one' },
    { id: 'b', text: 'Synthetic option two' },
  ],
  media: [],
  attribution: 'Original synthetic fixture',
  eligible: true,
  active: true,
  canonicalApproved: true,
  translationApproved: true,
  answerKeyApproved: true,
});
const ref = (id = 'q1') => questionReference(rawQuestion(id));
const input = () => ({
  title: 'Synthetic paper',
  instructions: 'Original fixture instructions',
  subject: 'science',
  medium: 'ta',
  syllabus: 'sy1',
  duration: 30,
  references: [ref()],
});
const policy = () => ({
  ownerId: 'a',
  revision: 'policy1',
  catalogue: catalogue(),
  configurations: [{ subject: 'science', medium: 'ta', syllabus: 'sy1' }],
  duration: { min: 10, max: 120, step: 5 },
  questionCount: { min: 1, max: 5 },
  scoring: {
    revision: 'score1',
    label: 'Approved synthetic policy',
    marks: [
      { canonicalId: 'q1', questionVersion: 'qv1', value: 2 },
      { canonicalId: 'q2', questionVersion: 'qv1', value: 3 },
    ],
  },
  canSave: true,
  canPreview: true,
  canPublish: true,
});
const remote = (overrides = {}) => ({
  ...input(),
  ownerId: 'a',
  id: 'paper1',
  revision: 'draft1',
  state: 'draft',
  version: null,
  assignmentEligible: false,
  ...overrides,
});
const evidence = () => ({
  ownerId: 'a',
  paperId: 'paper1',
  draftRevision: 'draft1',
  policyRevision: 'policy1',
  validationId: 'validation1',
  expiresAt: Date.now() + 60000,
  totalMarks: 2,
  questions: [rawQuestion()],
  eligible: true,
});
afterEach(() => TestBed.resetTestingModule());
describe('T17 policy, references and immutable receipts', () => {
  it('normalizes approved policy and does not assume one mark per question', () => {
    const p = paperPolicy(policy(), 'a')!;
    expect(totalMarks(input(), p)).toBe(2);
    expect(completePaper(input(), p)).toBe(true);
  });
  it.each(['ownerId', 'revision', 'duration', 'questionCount', 'scoring', 'configurations'])(
    'rejects malformed/missing policy %s',
    (field) => {
      const p: any = policy();
      delete p[field];
      expect(paperPolicy(p, 'a')).toBeNull();
    },
  );
  it('preserves unknown scoring and duration', () => {
    const p = paperPolicy(
      { ...policy(), scoring: null, duration: null, questionCount: null },
      'a',
    )!;
    expect(totalMarks(input(), p)).toBeNull();
    expect(completePaper({ ...input(), duration: null }, p)).toBe(false);
  });
  it.each([0, -1, 11, 121, NaN, Infinity])('rejects unapproved duration %s', (duration) =>
    expect(completePaper({ ...input(), duration }, paperPolicy(policy(), 'a')!)).toBe(false),
  );
  it('does not estimate missing item marks', () =>
    expect(
      totalMarks({ ...input(), references: [ref('missing')] }, paperPolicy(policy(), 'a')!),
    ).toBeNull());
  it('rejects duplicate canonical questions across versions', () =>
    expect(validReferences([ref(), { ...ref(), questionVersion: 'qv2' }])).toBe(false));
  it.each([
    'canonicalId',
    'questionVersion',
    'translationVersion',
    'sourcePaperId',
    'eligibilityRevision',
    'rightsRevision',
    'optionIds',
  ])('rejects missing stable reference %s', (key) => {
    const r: any = { ...ref() };
    delete r[key];
    expect(validReferences([r])).toBe(false);
  });
  it('rejects incompatible medium/syllabus', () => {
    expect(paperInput({ ...input(), medium: 'en' })).toBeNull();
    expect(paperInput({ ...input(), syllabus: 'sy2' })).toBeNull();
  });
  it('projects out answer and provider fields', () => {
    const value: any = input();
    value.answer = 'secret';
    value.references = [{ ...ref(), correctOption: 'a' }];
    expect(JSON.stringify(paperInput(value))).not.toMatch(/secret|correctOption/);
  });
  it('rejects wrong owner and fake published version', () => {
    expect(remotePaper(remote(), 'b')).toBeNull();
    expect(remotePaper(remote({ state: 'published' }), 'a')).toBeNull();
    expect(remotePaper(remote({ assignmentEligible: true }), 'a')).toBeNull();
  });
  it('freezes published reference and option identities', () => {
    const p = remotePaper(
      remote({ state: 'published', version: 'version1', assignmentEligible: true }),
      'a',
    )!;
    expect(Object.isFrozen(p)).toBe(true);
    expect(Object.isFrozen(p.references)).toBe(true);
    expect(Object.isFrozen(p.references[0].optionIds)).toBe(true);
  });
  it('accepts only exact authoritative ordered question versions', () => {
    expect(
      paperEvidence(evidence(), remotePaper(remote(), 'a')!, paperPolicy(policy(), 'a')!, []),
    ).not.toBeNull();
    const v = evidence();
    v.questions[0].translationVersion = 'new-version';
    expect(
      paperEvidence(v, remotePaper(remote(), 'a')!, paperPolicy(policy(), 'a')!, []),
    ).toBeNull();
  });
  it.each(['paperId', 'draftRevision', 'policyRevision', 'validationId'])(
    'rejects stale/missing evidence %s',
    (field) => {
      const v: any = evidence();
      v[field] = 'mismatch';
      if (field === 'validationId') v[field] = '';
      expect(
        paperEvidence(v, remotePaper(remote(), 'a')!, paperPolicy(policy(), 'a')!, []),
      ).toBeNull();
    },
  );
  it('rejects withdrawn questions and expired evidence', () => {
    const v = evidence();
    v.questions[0].active = false;
    expect(
      paperEvidence(v, remotePaper(remote(), 'a')!, paperPolicy(policy(), 'a')!, []),
    ).toBeNull();
    expect(
      paperEvidence(
        { ...evidence(), expiresAt: 1 },
        remotePaper(remote(), 'a')!,
        paperPolicy(policy(), 'a')!,
        [],
      ),
    ).toBeNull();
  });
  it('rejects fabricated total marks', () =>
    expect(
      paperEvidence(
        { ...evidence(), totalMarks: 1 },
        remotePaper(remote(), 'a')!,
        paperPolicy(policy(), 'a')!,
        [],
      ),
    ).toBeNull());
});
function setup(port: any = undefined) {
  const session = signal<any>({
      role: 'teacher',
      accessToken: 'synthetic',
      identity: { id: 'a', email: 'a@example.test' },
    }),
    approval = signal<any>({ ownerId: 'a', state: 'approved' });
  const adapter =
    port === undefined
      ? {
          readPolicy: vi.fn(() => of(policy())),
          list: vi.fn(() => of({ ownerId: 'a', papers: [remote()] })),
          read: vi.fn(() => of(remote())),
          saveDraft: vi.fn((v: any, t: any, id: string) =>
            of({ operationId: id, complete: true, orderPersisted: true, paper: remote(v) }),
          ),
          preview: vi.fn(() => of(evidence())),
          publish: vi.fn((p: any, r: any, v: any, id: string) =>
            of({
              operationId: id,
              paper: remote({
                state: 'published',
                version: 'published1',
                assignmentEligible: true,
              }),
            }),
          ),
          reconcile: vi.fn(),
        }
      : port;
  const bankPort = {
    readContext: () => of(catalogue()),
    readQuestions: () =>
      of({
        ownerId: 'a',
        contextRevision: 'catalogue-v1',
        items: [rawQuestion(), rawQuestion('q2')],
        nextCursor: null,
        total: 2,
      }),
  };
  TestBed.configureTestingModule({
    providers: [
      TeacherPapers,
      TeacherQuestionBank,
      {
        provide: TeacherAccount,
        useValue: {
          currentSession: session,
          identity: computed(() => session()?.identity ?? null),
        },
      },
      { provide: TeacherApplication, useValue: { snapshot: approval, refresh: vi.fn() } },
      { provide: TEACHER_PAPER_PORT, useValue: adapter },
      { provide: TEACHER_QUESTION_BANK_PORT, useValue: bankPort },
      { provide: LanguagePreference, useValue: { current: signal('en') } },
    ],
  });
  const papers = TestBed.inject(TeacherPapers),
    bank = TestBed.inject(TeacherQuestionBank);
  TestBed.tick();
  return { papers, bank, port: adapter, session, approval };
}
function importQuestions(papers: TeacherPapers, bank: TeacherQuestionBank) {
  bank.refresh();
  bank.change('subject', 'science');
  bank.change('medium', 'ta');
  bank.load();
  for (const q of bank.page()!.items) bank.select(q);
  papers.fromBank(bank);
  papers.change('title', 'Private synthetic paper');
}
function authoritative(papers: TeacherPapers) {
  papers.refresh();
  papers.openRemote(papers.records()![0]);
  papers.authoritativePreview();
}
describe('T17 private preparation and isolation', () => {
  it('denies unauthenticated and expired teachers before any paper read', () => {
    const { papers, session, port } = setup();
    session.set(null);
    papers.refresh();
    expect(port.readPolicy).not.toHaveBeenCalled();
    session.set({
      role: 'teacher',
      accessToken: 'synthetic',
      identity: { id: 'a', email: 'a@example.test' },
      expiresAt: 1,
    });
    papers.refresh();
    expect(port.readPolicy).not.toHaveBeenCalled();
  });
  it('rejects blank title without replacing a saved draft', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    papers.change('title', '  ');
    papers.saveLocal();
    expect(papers.drafts()).toHaveLength(1);
    expect(papers.drafts()[0].title).toBe('Private synthetic paper');
  });
  it('clears restricted preview when catalogue permissions refresh', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.openLocalPreview();
    TestBed.tick();
    expect(papers.previewQuestions()).toHaveLength(2);
    bank.refresh();
    expect(papers.previewQuestions()).toHaveLength(0);
    TestBed.tick();
    expect(papers.previewOpen()).toBe(false);
  });
  it('imports T16 references once without changing canonical options', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.fromBank(bank);
    expect(papers.editor()!.references).toHaveLength(2);
    expect(papers.editor()!.references[0].optionIds).toEqual(['a', 'b']);
  });
  it('supports stable independent drafts with edit/cancel/save', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    const first = papers.drafts()[0];
    papers.create();
    papers.change('title', 'Second draft');
    papers.saveLocal();
    expect(papers.drafts()).toHaveLength(2);
    papers.edit(first);
    papers.change('title', 'Unsaved');
    papers.cancelEdit();
    expect(papers.drafts().find((d) => d.localId === first.localId)!.title).toBe(first.title);
    papers.edit(first);
    papers.change('title', 'Saved');
    papers.saveLocal();
    expect(papers.drafts().find((d) => d.localId === first.localId)!.localRevision).toBe(2);
  });
  it('requires confirmation for discard', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    papers.discard(true);
    expect(papers.drafts()).toHaveLength(1);
    papers.requestDiscard();
    papers.discard(false);
    expect(papers.drafts()).toHaveLength(1);
    papers.requestDiscard();
    papers.discard(true);
    expect(papers.drafts()).toHaveLength(0);
  });
  it('requires explicit incompatible configuration confirmation', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.change('medium', 'en');
    expect(papers.editor()!.medium).toBe('ta');
    papers.confirmConfiguration(false);
    expect(papers.editor()!.references).toHaveLength(2);
    papers.change('medium', 'en');
    papers.confirmConfiguration(true);
    expect(papers.editor()!.references).toHaveLength(0);
    expect(papers.editor()!.medium).toBe('en');
    papers.saveLocal();
    expect(papers.drafts()).toHaveLength(0);
  });
  it('reorders, numbers and removes stable canonical items locally', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.move(0, 1);
    expect(papers.editor()!.references.map((r) => r.canonicalId)).toEqual(['q2', 'q1']);
    papers.move(0, -1);
    expect(papers.editor()!.references[0].canonicalId).toBe('q2');
    papers.remove('q2');
    expect(papers.editor()!.references).toHaveLength(1);
  });
  it('previews all ordered questions safely in memory', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.move(0, 1);
    papers.openLocalPreview();
    expect(papers.previewQuestions().map((q) => q.canonicalId)).toEqual(['q2', 'q1']);
    expect(papers.marks()).toBeNull();
    papers.change('title', 'Changed');
    expect(papers.previewOpen()).toBe(false);
  });
  it('never treats private or legacy drafts as assignable', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    papers.saveRemote();
    papers.authoritativePreview();
    papers.reviewPublication();
    papers.publish(true);
    expect(papers.handoff()).toBeNull();
    expect(papers.available).toBe(false);
  });
  it.each(['pending', 'suspended', 'rejected'])('denies %s teachers', (state) => {
    const { papers, bank, approval, port } = setup();
    approval.set({ ownerId: 'a', state });
    papers.create();
    papers.refresh();
    papers.fromBank(bank);
    expect(papers.editor()).toBeNull();
    expect(port.readPolicy).not.toHaveBeenCalled();
  });
  it('immediately hides drafts and preview after account switch', () => {
    const { papers, bank, session } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    papers.openLocalPreview();
    session.set({
      role: 'teacher',
      accessToken: 'other',
      identity: { id: 'b', email: 'b@example.test' },
    });
    expect(papers.drafts()).toEqual([]);
    expect(papers.previewQuestions()).toEqual([]);
    expect(papers.editor()).toBeNull();
    TestBed.tick();
    expect(papers.handoff()).toBeNull();
  });
  it('clears content and evidence on permission revocation', () => {
    const { papers, bank, approval } = setup(null);
    importQuestions(papers, bank);
    papers.openLocalPreview();
    approval.set({ ownerId: 'a', state: 'suspended' });
    expect(papers.previewQuestions()).toEqual([]);
    TestBed.tick();
    expect(papers.editor()).toBeNull();
  });
  it('clears private preparations on logout', () => {
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    TestBed.inject(SessionLifecycle).ended.next();
    expect(papers.drafts()).toHaveLength(0);
    expect(papers.editor()).toBeNull();
  });
  it('does not write restricted content to browser storage', () => {
    const storage = vi.spyOn(Storage.prototype, 'setItem');
    const { papers, bank } = setup(null);
    importQuestions(papers, bank);
    papers.saveLocal();
    expect(storage).not.toHaveBeenCalled();
    storage.mockRestore();
  });
});
describe('T17 remote confirmation and publication', () => {
  it('shows only owner/revision-matched affected references without substitution', () => {
    const { papers, port } = setup();
    port.preview.mockReturnValue(
      of({ ...evidence(), eligible: false, invalidCanonicalIds: ['q1', 'foreign-id'] }),
    );
    authoritative(papers);
    expect(papers.invalidItems()).toEqual(['q1']);
    expect(papers.editor()!.references[0].questionVersion).toBe('qv1');
    expect(papers.canPublish()).toBe(false);
  });
  it('rejects paper records outside backend-confirmed subject permissions', () => {
    const { papers, port } = setup();
    port.list.mockReturnValue(
      of({ ownerId: 'a', papers: [remote({ subject: 'unauthorized', references: [] })] }),
    );
    papers.refresh();
    expect(papers.records()).toBeNull();
  });
  it('denies publication when backend permission is revoked', () => {
    const { papers, port } = setup();
    port.readPolicy.mockReturnValue(of({ ...policy(), canPublish: false }));
    authoritative(papers);
    papers.reviewPublication();
    papers.publish(true);
    expect(port.publish).not.toHaveBeenCalled();
  });
  it('requires current evidence expiry at confirmation time', () => {
    const { papers } = setup();
    authoritative(papers);
    papers.reviewPublication();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 120000);
    expect(papers.canPublish()).toBe(false);
    papers.publish(true);
    expect(papers.target()!.state).toBe('draft');
    clock.mockRestore();
  });
  it('rejects an unknown save receipt without synchronized question order', () => {
    const { papers, bank, port } = setup();
    papers.refresh();
    importQuestions(papers, bank);
    port.saveDraft.mockImplementation((v: any, t: any, id: string) =>
      of({ operationId: id, complete: true, orderPersisted: false, paper: remote(v) }),
    );
    papers.saveRemote();
    expect(papers.target()).toBeNull();
    expect(papers.unknownOperation()).toBeTruthy();
  });
  it('does not accept a reconciliation with wrong operation identity', () => {
    const { papers, port } = setup();
    authoritative(papers);
    port.publish.mockReturnValue(throwError(() => new Error()));
    papers.reviewPublication();
    papers.publish(true);
    port.reconcile.mockReturnValue(
      of({
        operationId: 'other',
        resolved: true,
        outcome: 'applied',
        paper: remote({ state: 'published', version: 'v1' }),
      }),
    );
    papers.reconcile();
    expect(papers.unknownOperation()).toBeTruthy();
  });
  it('never exposes answer values in authoritative preview', () => {
    const { papers, port } = setup();
    const data: any = evidence();
    data.questions[0].answer = 'secret-answer';
    data.questions[0].options[0].correct = true;
    port.preview.mockReturnValue(of(data));
    authoritative(papers);
    expect(JSON.stringify(papers.previewQuestions())).not.toMatch(/secret-answer|correct/);
  });
  it('lists and reads owned papers; distinguishes confirmed empty', () => {
    const { papers, port } = setup();
    papers.refresh();
    expect(papers.records()).toHaveLength(1);
    port.list.mockReturnValue(of({ ownerId: 'a', papers: [] }));
    papers.refresh();
    expect(papers.records()).toEqual([]);
  });
  it('rejects cross-account records', () => {
    const { papers, port } = setup();
    port.list.mockReturnValue(of({ ownerId: 'b', papers: [remote()] }));
    papers.refresh();
    expect(papers.records()).toBeNull();
  });
  it('confirms synchronized backend draft only with complete matching receipt', () => {
    const { papers, bank } = setup();
    papers.refresh();
    importQuestions(papers, bank);
    papers.saveRemote();
    expect(papers.target()!.state).toBe('draft');
    expect(papers.message()).toBe('Backend draft confirmed');
    expect(papers.handoff()).toBeNull();
  });
  it('refuses partial saves and never automatically replays mutation', () => {
    const { papers, bank, port } = setup();
    papers.refresh();
    importQuestions(papers, bank);
    port.saveDraft.mockImplementation((v: any, t: any, id: string) =>
      of({ operationId: id, complete: false, orderPersisted: false, paper: remote(v) }),
    );
    papers.saveRemote();
    expect(papers.unknownOperation()).toBeTruthy();
    papers.saveRemote();
    expect(port.saveDraft).toHaveBeenCalledTimes(1);
    expect(papers.message()).toContain('unknown');
  });
  it('requires current authoritative evidence plus explicit confirmation', () => {
    const { papers, port } = setup();
    papers.refresh();
    papers.openRemote(papers.records()![0]);
    papers.publish(true);
    expect(port.publish).not.toHaveBeenCalled();
    papers.authoritativePreview();
    expect(papers.canPublish()).toBe(true);
    papers.reviewPublication();
    papers.publish(false);
    expect(port.publish).not.toHaveBeenCalled();
    papers.reviewPublication();
    papers.publish(true);
    expect(papers.target()!.version).toBe('published1');
    expect(papers.handoff()?.publishedVersion).toBe('published1');
  });
  it('published snapshots cannot be changed or re-published', () => {
    const { papers, port } = setup();
    authoritative(papers);
    papers.reviewPublication();
    papers.publish(true);
    const before = papers.target();
    papers.change('title', 'overwrite');
    papers.remove('q1');
    papers.move(0, 1);
    papers.saveRemote();
    papers.reviewPublication();
    papers.publish(true);
    expect(papers.target()).toBe(before);
    expect(papers.editor()!.title).toBe('Synthetic paper');
    expect(port.publish).toHaveBeenCalledTimes(1);
  });
  it('material edits invalidate preview/publication evidence', () => {
    const { papers } = setup();
    authoritative(papers);
    papers.change('instructions', 'Edited');
    expect(papers.evidence()).toBeNull();
    expect(papers.canPublish()).toBe(false);
  });
  it('does not publish with stale eligibility versions', () => {
    const { papers, port } = setup();
    port.preview.mockReturnValue(of({ ...evidence(), draftRevision: 'old' }));
    authoritative(papers);
    expect(papers.canPublish()).toBe(false);
    expect(papers.evidence()).toBeNull();
  });
  it('does not publish withdrawn content', () => {
    const { papers, port } = setup();
    const value = evidence();
    value.questions[0].active = false;
    port.preview.mockReturnValue(of(value));
    authoritative(papers);
    expect(papers.canPublish()).toBe(false);
  });
  it('rejects mismatched immutable receipt and preserves unknown outcome', () => {
    const { papers, port } = setup();
    authoritative(papers);
    port.publish.mockImplementation((p: any, r: any, e: any, id: string) =>
      of({ operationId: id, paper: remote({ id: 'other', state: 'published', version: 'v1' }) }),
    );
    papers.reviewPublication();
    papers.publish(true);
    expect(papers.unknownOperation()).toBeTruthy();
    expect(papers.target()!.state).toBe('draft');
  });
  it('network uncertainty locks mutations until authoritative read reconciliation', () => {
    const { papers, port } = setup();
    authoritative(papers);
    port.publish.mockReturnValue(throwError(() => new Error('secret')));
    papers.reviewPublication();
    papers.publish(true);
    const operation = papers.unknownOperation();
    papers.publish(true);
    expect(port.publish).toHaveBeenCalledTimes(1);
    expect(papers.message()).not.toContain('secret');
    port.reconcile.mockReturnValue(
      of({
        operationId: operation,
        resolved: true,
        outcome: 'applied',
        paper: remote({ state: 'published', version: 'v1', assignmentEligible: true }),
      }),
    );
    papers.reconcile();
    expect(papers.unknownOperation()).toBeNull();
    expect(papers.handoff()?.publishedVersion).toBe('v1');
  });
  it('rejects reconciliation for another operation or paper', () => {
    const { papers, port } = setup();
    authoritative(papers);
    port.publish.mockReturnValue(throwError(() => new Error()));
    papers.reviewPublication();
    papers.publish(true);
    port.reconcile.mockReturnValue(
      of({
        operationId: papers.unknownOperation(),
        resolved: true,
        outcome: 'applied',
        paper: remote({ id: 'foreign', state: 'published', version: 'v1' }),
      }),
    );
    papers.reconcile();
    expect(papers.unknownOperation()).toBeTruthy();
  });
  it('resolves confirmed not-applied outcome without a mutation retry', () => {
    const { papers, port } = setup();
    authoritative(papers);
    port.publish.mockReturnValue(throwError(() => new Error()));
    papers.reviewPublication();
    papers.publish(true);
    port.reconcile.mockReturnValue(
      of({
        operationId: papers.unknownOperation(),
        resolved: true,
        outcome: 'not-applied',
        paper: null,
      }),
    );
    papers.reconcile();
    expect(papers.unknownOperation()).toBeNull();
    expect(papers.target()!.state).toBe('draft');
    expect(port.publish).toHaveBeenCalledTimes(1);
  });
  it('deduplicates publication requests while in flight', () => {
    const { papers, port } = setup();
    authoritative(papers);
    const response = new Subject();
    port.publish.mockReturnValue(response);
    papers.reviewPublication();
    papers.publish(true);
    papers.reviewPublication();
    papers.publish(true);
    expect(port.publish).toHaveBeenCalledTimes(1);
  });
  it('rejects late responses after logout', () => {
    const response = new Subject();
    const { papers, port, session } = setup();
    port.readPolicy.mockReturnValue(response);
    papers.refresh();
    session.set(null);
    response.next(policy());
    expect(papers.policy()).toBeNull();
    expect(papers.records()).toBeNull();
  });
  it('handles empty read completion without fabricated success', () => {
    const { papers, port } = setup();
    port.readPolicy.mockReturnValue(EMPTY);
    papers.refresh();
    expect(papers.busy()).toBe(false);
    expect(papers.policy()).toBeNull();
  });
});
describe('T17 UI and localization', () => {
  it('renders safe complete local preview with keyboard ordering controls', () => {
    setup(null);
    const fixture = TestBed.createComponent(PaperManagerComponent),
      papers = fixture.componentInstance.papers,
      bank = TestBed.inject(TeacherQuestionBank);
    importQuestions(papers, bank);
    papers.openLocalPreview();
    fixture.detectChanges();
    const dom = fixture.nativeElement as HTMLElement;
    expect(dom.textContent).toContain('H₂O');
    expect(dom.querySelector('.preview ol')!.children).toHaveLength(2);
    expect(dom.querySelector('button')!.type).toBe('button');
    expect(dom.querySelector('[onerror]')).toBeNull();
    expect(dom.textContent).toContain('Move up');
  });
  it('has Tamil and Sinhala for all new messages', () => {
    for (const pair of Object.values(paperTranslations)) {
      expect(pair[0].trim()).toBeTruthy();
      expect(pair[1].trim()).toBeTruthy();
    }
  });
});
