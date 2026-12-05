import { TestBed } from '@angular/core/testing';
import { signal, computed } from '@angular/core';
import { of, Subject, EMPTY, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TeacherAssignments } from './xact-assignment.service';
import {
  TEACHER_ASSIGNMENT_PORT,
  assignmentContext,
  assignmentRoster,
  assignmentInput,
  confirmedAssignment,
  assignmentPage,
  assignmentDetail,
  submissionPage,
  assignedResult,
  assignmentAnalytics,
  completionRate,
  colomboTimestamp,
  handoff,
  paperKey,
  scopeKey,
} from './xact-assignment.model';
import { XactAssignmentComponent } from './assignments/pages/xact-assignment.component';
import { xactAssignmentTranslations } from './xact-assignment-translations';

// Original synthetic people/assessment metadata, isolated to tests only.
const rawContext = () => ({
  ownerId: 'a',
  revision: 'context1',
  state: 'available',
  papers: [
    {
      ownerId: 'a',
      state: 'published',
      paperId: 'paper1',
      publishedVersion: 'v1',
      subject: 'science',
      medium: 'ta',
      assignmentEligible: true,
      title: 'Synthetic paper',
    },
  ],
  scopes: [
    {
      classReference: 'class1',
      batchReference: 'batch1',
      label: 'Synthetic class',
      subject: 'science',
      medium: 'ta',
      capacity: 20,
    },
  ],
  policies: [
    {
      id: 'policy1',
      paperId: 'paper1',
      publishedVersion: 'v1',
      classReference: 'class1',
      batchReference: 'batch1',
      durations: [30],
      attemptLimits: [1, 2],
      revealPolicies: null,
      titleSupported: true,
      instructionsSupported: true,
      canAssignClass: true,
      canCreate: true,
    },
  ],
});
const rawRoster = () => ({
  contextRevision: 'context1',
  paperId: 'paper1',
  publishedVersion: 'v1',
  revision: 'roster1',
  roster: {
    ownerId: 'a',
    classReference: 'class1',
    batchReference: 'batch1',
    capacity: 20,
    enrolledCount: 2,
    reservedCount: null,
    availableSeats: null,
    nextCursor: null as string | null,
    students: [
      {
        reference: 'student1',
        displayName: 'Synthetic Learner One',
        enrollmentLabel: 'Enrolled',
        nic: 'not-permitted',
      },
      {
        reference: 'student2',
        displayName: 'Synthetic Learner Two',
        enrollmentLabel: 'Enrolled',
        phone: 'not-permitted',
      },
    ],
  },
  eligibility: [
    { reference: 'student1', enrollmentReference: 'enrollment1', eligible: true },
    { reference: 'student2', enrollmentReference: 'enrollment2', eligible: true },
  ],
  total: 2 as number | null,
  classSnapshot: 'snapshot1' as string | null,
  eligibleCount: 2 as number | null,
});
const c = () => assignmentContext(rawContext(), 'a')!;
const roster = () => assignmentRoster(rawRoster(), c(), c().papers[0], c().scopes[0])!;
const input = () => ({
  contextRevision: 'context1',
  policyId: 'policy1',
  rosterRevision: 'roster1',
  paper: handoff(rawContext().papers[0])!,
  classReference: 'class1',
  batchReference: 'batch1',
  title: 'Synthetic assignment',
  instructions: 'Original fixture',
  opensAt: '2030-01-01T04:30:00.000Z',
  dueAt: '2030-01-01T06:30:00.000Z',
  timezone: 'Asia/Colombo' as const,
  duration: 30,
  attemptLimit: 2,
  revealPolicy: null,
  recipients: {
    mode: 'individual' as const,
    students: [
      { reference: 'student1', enrollmentReference: 'enrollment1' },
      { reference: 'student2', enrollmentReference: 'enrollment2' },
    ],
  },
});
const record = (id = 'assignment1') => ({
  ownerId: 'a',
  id,
  revision: 'assignment-rev1',
  title: 'Synthetic assignment',
  paper: input().paper,
  paperTitle: 'Synthetic paper',
  classReference: 'class1',
  batchReference: 'batch1',
  scopeLabel: 'Synthetic class',
  opensAt: input().opensAt,
  dueAt: input().dueAt,
  duration: 30,
  attemptLimit: 2,
  recipientCount: 2 as number | null,
  submittedCount: 1 as number | null,
  state: 'open',
});
const rawDetail = () => ({
  assignment: record(),
  reportRevision: 'report1',
  students: [
    { reference: 'student1', displayName: 'Synthetic Learner One', address: 'private' },
    { reference: 'student2', displayName: 'Synthetic Learner Two' },
  ],
});
const detail = () => assignmentDetail(rawDetail(), 'a', 'assignment1')!;
const reportScope = () => ({
  ownerId: 'a',
  assignmentId: 'assignment1',
  publishedVersion: 'v1',
  reportRevision: 'report1',
});
const rawSubmissions = () => ({
  ...reportScope(),
  items: [
    {
      reference: 'attempt1',
      studentReference: 'student1',
      number: 1,
      state: 'submitted',
      submittedAt: '2030-01-01T05:00:00.000Z',
      resultAvailable: true,
      resultReference: 'result1',
    },
    {
      reference: 'attempt2',
      studentReference: 'student2',
      number: 1,
      state: 'not-started',
      submittedAt: null,
      resultAvailable: false,
      resultReference: null,
    },
  ],
  nextCursor: null as string | null,
  total: 2 as number | null,
  partial: false,
});
const attempt = () => submissionPage(rawSubmissions(), detail())!.items[0];
const rawResult = () => ({
  ...reportScope(),
  authorized: true,
  attemptReference: 'attempt1',
  studentReference: 'student1',
  resultReference: 'result1',
  status: 'released',
  score: 7 as number | null,
  maximum: 10 as number | null,
  correct: 7 as number | null,
  incorrect: 2 as number | null,
  unanswered: 1 as number | null,
  submittedAt: '2030-01-01T05:00:00.000Z',
  answerKey: 'must-not-copy',
  guardian: 'private',
});
const rawAnalytics = () => ({
  ...reportScope(),
  authorized: true,
  unit: 'unique-recipients',
  averageScope: 'assignment',
  assigned: 2 as number | null,
  submitted: 1 as number | null,
  inProgress: 0 as number | null,
  notStarted: 1 as number | null,
  released: 1 as number | null,
  average: 7 as number | null,
  scorePolicy: 'score1' as string | null,
  sampleSize: 1 as number | null,
  sufficientSample: false,
  complete: true,
  performance: [
    {
      reference: 'topic1',
      label: 'Synthetic topic',
      kind: 'topic',
      score: 7,
      maximum: 10,
      sampleSize: 1,
    },
  ],
});
afterEach(() => TestBed.resetTestingModule());
describe('T18 published paper, recipient and timing boundaries', () => {
  it('accepts confirmed T17 published-version handoff and exact scope', () => {
    expect(c().papers[0].publishedVersion).toBe('v1');
    expect(assignmentInput(input(), c(), roster())).not.toBeNull();
  });
  it.each(['draft', 'withdrawn'])('rejects %s paper state', (state) => {
    const v = rawContext();
    v.papers[0].state = state;
    expect(assignmentContext(v, 'a')).toBeNull();
  });
  it.each(['publishedVersion', 'paperId'])('rejects missing %s', (key) => {
    const v: any = rawContext();
    delete v.papers[0][key];
    expect(assignmentContext(v, 'a')).toBeNull();
  });
  it('rejects private drafts and ineligible published paper', () => {
    expect(handoff({ ...rawContext().papers[0], paperId: 'local-paper-one' })).toBeNull();
    expect(handoff({ ...rawContext().papers[0], assignmentEligible: false })).toBeNull();
  });
  it('rejects cross-owner context and paper', () => {
    expect(assignmentContext(rawContext(), 'b')).toBeNull();
    const v = rawContext();
    v.papers[0].ownerId = 'b';
    expect(assignmentContext(v, 'a')).toBeNull();
  });
  it('rejects local classes and mismatched medium policy', () => {
    const v = rawContext();
    v.scopes[0].classReference = 'local-class-one';
    expect(assignmentContext(v, 'a')).toBeNull();
    v.scopes[0].classReference = 'class1';
    v.scopes[0].medium = 'en';
    expect(assignmentContext(v, 'a')).toBeNull();
  });
  it('reuses T10 minimal roster projection and removes private fields', () => {
    expect(JSON.stringify(roster())).not.toMatch(/nic|phone|not-permitted/);
  });
  it('does not infer assignment eligibility from enrollment', () => {
    const v = rawRoster();
    v.eligibility[0].eligible = false;
    const r = assignmentRoster(v, c(), c().papers[0], c().scopes[0])!;
    expect(assignmentInput(input(), c(), r)).toBeNull();
  });
  it('rejects stale roster/paper version and missing eligibility', () => {
    const v: any = rawRoster();
    v.publishedVersion = 'v2';
    expect(assignmentRoster(v, c(), c().papers[0], c().scopes[0])).toBeNull();
    v.publishedVersion = 'v1';
    v.eligibility = [];
    expect(assignmentRoster(v, c(), c().papers[0], c().scopes[0])).toBeNull();
  });
  it('rejects duplicate students and duplicate recipients', () => {
    const v = rawRoster();
    v.roster.students.push(v.roster.students[0]);
    expect(assignmentRoster(v, c(), c().papers[0], c().scopes[0])).toBeNull();
    const i = input();
    i.recipients.students.push(i.recipients.students[0]);
    expect(assignmentInput(i, c(), roster())).toBeNull();
  });
  it('requires approved class snapshot, not a loaded-page assumption', () => {
    const i = { ...input(), recipients: { mode: 'class', snapshot: 'snapshot1' } };
    expect(assignmentInput(i, c(), roster())).not.toBeNull();
    expect(assignmentInput(i, c(), { ...roster(), classSnapshot: null })).toBeNull();
  });
  it('serializes valid Colombo wall time without local timezone dependence', () =>
    expect(colomboTimestamp('2030-01-01', '10:00')).toBe('2030-01-01T04:30:00.000Z'));
  it.each([
    ['2030-02-30', '10:00'],
    ['2030-01-01', '25:00'],
    ['bad', '10:00'],
  ])('rejects calendar/time %s %s', (date, time) =>
    expect(colomboTimestamp(date, time)).toBeNull(),
  );
  it('rejects equal/reversed assignment windows', () => {
    expect(assignmentInput({ ...input(), dueAt: input().opensAt }, c(), roster())).toBeNull();
    expect(
      assignmentInput({ ...input(), dueAt: '2029-01-01T00:00:00.000Z' }, c(), roster()),
    ).toBeNull();
  });
  it.each([0, 31, NaN, Infinity])('rejects unapproved duration %s', (duration) =>
    expect(assignmentInput({ ...input(), duration }, c(), roster())).toBeNull(),
  );
  it.each([0, 3, 1.5])('rejects unapproved attempt limit %s', (attemptLimit) =>
    expect(assignmentInput({ ...input(), attemptLimit }, c(), roster())).toBeNull(),
  );
  it('does not invent duration/attempt defaults when policy is absent', () => {
    const v = rawContext();
    v.policies[0].durations = [];
    v.policies[0].attemptLimits = [];
    expect(assignmentInput(input(), assignmentContext(v, 'a')!, roster())).toBeNull();
  });
  it('omits unsupported title/instruction/reveal fields', () => {
    const v = rawContext();
    v.policies[0].titleSupported = false;
    v.policies[0].instructionsSupported = false;
    expect(assignmentInput(input(), assignmentContext(v, 'a')!, roster())).toBeNull();
    expect(
      assignmentInput(
        { ...input(), title: null, instructions: null },
        assignmentContext(v, 'a')!,
        roster(),
      ),
    ).not.toBeNull();
  });
});
describe('T18 authorized historical submissions/results', () => {
  it('preserves historical paper reference without granting new assignment eligibility', () => {
    const v = record();
    v.paper = { ...v.paper, assignmentEligible: false as any };
    expect(confirmedAssignment(v, 'a')!.paper.publishedVersion).toBe('v1');
  });
  it('represents unknown counts as null and distinguishes confirmed empty', () => {
    const a = record();
    a.recipientCount = null;
    a.submittedCount = null;
    expect(confirmedAssignment(a, 'a')!.submittedCount).toBeNull();
    expect(
      assignmentPage(
        {
          ownerId: 'a',
          contextRevision: 'context1',
          items: [],
          nextCursor: null,
          total: 0,
          partial: false,
        },
        c(),
      )!.items,
    ).toEqual([]);
  });
  it('does not expose private roster/detail fields', () =>
    expect(JSON.stringify(detail())).not.toContain('address'));
  it.each(['not-started', 'in-progress', 'submitted', 'auto-submitted', 'expired', 'invalidated'])(
    'presents normalized state %s without local inference',
    (state) => {
      const v = rawSubmissions();
      v.items[0].state = state;
      expect(submissionPage(v, detail())!.items[0].state).toBe(state);
    },
  );
  it('maps unknown attempt status to explicit unknown', () => {
    const v = rawSubmissions();
    v.items[0].state = 'wire-unapproved';
    expect(submissionPage(v, detail())!.items[0].state).toBe('unknown');
  });
  it('supports separate attempt identities for multiple attempts', () => {
    const v = rawSubmissions();
    v.items.push({ ...v.items[0], reference: 'attempt3', number: 2 });
    v.total = 3;
    expect(submissionPage(v, detail())!.items).toHaveLength(3);
  });
  it('rejects another student or paper-version report', () => {
    const v = rawSubmissions();
    v.items[0].studentReference = 'foreign';
    expect(submissionPage(v, detail())).toBeNull();
    expect(submissionPage({ ...rawSubmissions(), publishedVersion: 'v2' }, detail())).toBeNull();
  });
  it('rejects duplicated attempt number per student', () => {
    const v = rawSubmissions();
    v.items.push({ ...v.items[0], reference: 'other' });
    v.total = 3;
    expect(submissionPage(v, detail())).toBeNull();
  });
  it('allowlists result fields and excludes answer/guardian data', () => {
    const r = assignedResult(rawResult(), detail(), attempt())!;
    expect(r.score).toBe(7);
    expect(JSON.stringify(r)).not.toMatch(/answerKey|guardian/);
  });
  it('never scores an unsubmitted attempt as zero', () => {
    const a = { ...attempt(), state: 'not-started' as const };
    expect(assignedResult({ ...rawResult(), score: 0 }, detail(), a)).toBeNull();
    expect(
      assignedResult(
        { ...rawResult(), score: null, correct: null, incorrect: null, unanswered: null },
        detail(),
        a,
      )!.score,
    ).toBeNull();
  });
  it.each([
    'ownerId',
    'assignmentId',
    'publishedVersion',
    'reportRevision',
    'studentReference',
    'attemptReference',
  ])('rejects foreign result %s', (key) => {
    const v: any = rawResult();
    v[key] = 'foreign';
    expect(assignedResult(v, detail(), attempt())).toBeNull();
  });
  it('requires explicit result authorization', () =>
    expect(assignedResult({ ...rawResult(), authorized: false }, detail(), attempt())).toBeNull());
  it('uses only complete compatible unique-recipient ratios', () => {
    const a = assignmentAnalytics(rawAnalytics(), detail())!;
    expect(completionRate(a)).toBe(50);
    expect(completionRate({ ...a, complete: false })).toBeNull();
    expect(completionRate({ ...a, assigned: 0 })).toBeNull();
    expect(completionRate({ ...a, submitted: null })).toBeNull();
  });
  it('rejects attempt-count denominators and page-average substitution', () => {
    expect(assignmentAnalytics({ ...rawAnalytics(), unit: 'attempts' }, detail())).toBeNull();
    expect(
      assignmentAnalytics({ ...rawAnalytics(), averageScope: 'current-page' }, detail()),
    ).toBeNull();
  });
  it('rejects incompatible/incomplete score policy and impossible counts', () => {
    expect(assignmentAnalytics({ ...rawAnalytics(), scorePolicy: null }, detail())).toBeNull();
    expect(assignmentAnalytics({ ...rawAnalytics(), submitted: 3 }, detail())).toBeNull();
  });
  it('preserves insufficient sample disclosure and unknown scores', () => {
    const a = assignmentAnalytics(
      { ...rawAnalytics(), average: null, sampleSize: null },
      detail(),
    )!;
    expect(a.sufficientSample).toBe(false);
    expect(a.average).toBeNull();
  });
});
function setup(port: any = undefined) {
  const session = signal<any>({
      role: 'teacher',
      accessToken: 'synthetic',
      identity: { id: 'a', email: 'a@example.test' },
    }),
    approval = signal<any>({ ownerId: 'a', state: 'approved' }),
    language = signal('en');
  let sequence = 0;
  const adapter =
    port === undefined
      ? {
          readContext: vi.fn(() => of(rawContext())),
          list: vi.fn(() =>
            of({
              ownerId: 'a',
              contextRevision: 'context1',
              items: [record('previous')],
              nextCursor: null,
              total: 1,
              partial: false,
            }),
          ),
          readRoster: vi.fn(() => of(rawRoster())),
          review: vi.fn((i: any) =>
            of({
              ownerId: 'a',
              validationId: 'validation1',
              expiresAt: Date.now() + 60000,
              allowed: true,
              input: i,
            }),
          ),
          create: vi.fn((i: any, v: any, id: string) =>
            of({
              operationId: id,
              outcome: 'complete',
              assignment: { ...record('created' + ++sequence), title: i.title ?? 'Backend title' },
              accepted: ['student1', 'student2'],
              rejected: [],
            }),
          ),
          reconcile: vi.fn(),
          detail: vi.fn(() => of(rawDetail())),
          submissions: vi.fn(() => of(rawSubmissions())),
          result: vi.fn(() => of(rawResult())),
          analytics: vi.fn(() => of(rawAnalytics())),
        }
      : port;
  TestBed.configureTestingModule({
    providers: [
      TeacherAssignments,
      {
        provide: TeacherAccount,
        useValue: {
          currentSession: session,
          identity: computed(() => session()?.identity ?? null),
        },
      },
      { provide: TeacherApplication, useValue: { snapshot: approval } },
      { provide: TEACHER_ASSIGNMENT_PORT, useValue: adapter },
      { provide: LanguagePreference, useValue: { current: language } },
    ],
  });
  const flow = TestBed.inject(TeacherAssignments);
  TestBed.tick();
  return { flow, port: adapter, session, approval, language };
}
function prepare(flow: TeacherAssignments) {
  flow.refresh();
  flow.choosePaper(paperKey(c().papers[0]));
  flow.chooseScope(scopeKey(c().scopes[0]));
  flow.loadRoster();
  flow.selectLoaded();
  flow.change('title', 'Synthetic assignment');
  flow.change('instructions', 'Original fixture');
  flow.change('openDate', '2030-01-01');
  flow.change('openTime', '10:00');
  flow.change('dueDate', '2030-01-01');
  flow.change('dueTime', '12:00');
  flow.change('duration', 30);
  flow.change('attemptLimit', 2);
}
function reports(flow: TeacherAssignments, port: any) {
  flow.refresh();
  port.list.mockReturnValue(
    of({
      ownerId: 'a',
      contextRevision: 'context1',
      items: [record()],
      nextCursor: null,
      total: 1,
      partial: false,
    }),
  );
  flow.loadAssignments();
  flow.openAssignment(flow.assignments()!.items[0]);
}
describe('T18 preparation, creation and lifecycle', () => {
  it('uses search/status filters only when explicitly advertised', () => {
    const { flow, port } = setup();
    flow.refresh();
    flow.filter('secret-search', 'open');
    expect(flow.search()).toBe('');
    port.readContext.mockReturnValue(
      of({ ...rawContext(), searchSupported: true, statuses: [{ id: 'open', label: 'Open' }] }),
    );
    flow.refresh();
    flow.filter('revision', 'open');
    flow.loadAssignments();
    expect(port.list).toHaveBeenLastCalledWith('context1', {
      search: 'revision',
      status: 'open',
      cursor: null,
    });
  });
  it('keeps loaded roster selection distinct from the complete server roster', () => {
    const { flow, port } = setup();
    const first = rawRoster();
    first.roster.students = [first.roster.students[0]];
    first.eligibility = [first.eligibility[0]];
    first.roster.nextCursor = 'next1';
    port.readRoster.mockReturnValue(of(first));
    prepare(flow);
    expect(flow.preparation().selected).toEqual(['student1']);
    expect(flow.roster()!.total).toBe(2);
    const second = rawRoster();
    second.roster.students = [second.roster.students[1]];
    second.eligibility = [second.eligibility[1]];
    port.readRoster.mockReturnValue(of(second));
    flow.loadRoster(true);
    flow.selectLoaded();
    expect(flow.preparation().selected).toHaveLength(2);
    expect(port.readRoster).toHaveBeenLastCalledWith(
      'context1',
      expect.anything(),
      expect.anything(),
      'next1',
    );
  });
  it('rejects repeated assignment cursors without exposing incomplete data as totals', () => {
    const { flow, port } = setup();
    flow.refresh();
    port.list.mockReturnValue(
      of({
        ownerId: 'a',
        contextRevision: 'context1',
        items: [record()],
        nextCursor: 'loop',
        total: null,
        partial: true,
      }),
    );
    flow.loadAssignments();
    expect(flow.assignments()!.total).toBeNull();
    flow.loadAssignments(true);
    expect(flow.assignments()).toBeNull();
  });
  it('rejects class-level assignment without explicit snapshot permission', () => {
    const { flow, port } = setup();
    const policy = rawContext();
    policy.policies[0].canAssignClass = false;
    port.readContext.mockReturnValue(of(policy));
    prepare(flow);
    flow.classRecipients();
    expect(flow.preparation().mode).toBe('individual');
  });
  it('rejects expired confirmation evidence without creating an assignment', () => {
    const { flow, port } = setup();
    prepare(flow);
    flow.review();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 120000);
    flow.create();
    expect(port.create).not.toHaveBeenCalled();
    clock.mockRestore();
  });
  it('rejects stale detail results after another assignment is opened', () => {
    const { flow, port } = setup();
    reports(flow, port);
    flow.loadSubmissions();
    const response = new Subject();
    port.result.mockReturnValue(response);
    flow.openResult(flow.submissions()!.items[0]);
    flow.openAssignment(flow.assignments()!.items[0]);
    response.next(rawResult());
    expect(flow.result()).toBeNull();
  });
  it('preserves an earlier result snapshot when the same paper is reused', () => {
    const { flow, port } = setup();
    reports(flow, port);
    flow.loadSubmissions();
    flow.openResult(flow.submissions()!.items[0]);
    const prior = flow.result()!;
    prepare(flow);
    flow.review();
    flow.create();
    expect(prior.score).toBe(7);
    expect(prior.attemptReference).toBe('attempt1');
    expect(flow.outcome()!.assignmentId).not.toBe('assignment1');
  });
  it('does not accept reconciliation for another operation', () => {
    const { flow, port } = setup();
    prepare(flow);
    port.create.mockReturnValue(throwError(() => new Error()));
    flow.review();
    flow.create();
    port.reconcile.mockReturnValue(
      of({ operationId: 'foreign', resolved: true, outcome: 'not-applied', assignment: null }),
    );
    flow.reconcile();
    expect(flow.unknownOperation()).toBeTruthy();
  });
  it('gates absent contract and never creates from local drafts', () => {
    const { flow } = setup(null);
    flow.refresh();
    flow.choosePaper('local');
    flow.review();
    flow.create();
    expect(flow.context()).toBeNull();
    expect(flow.outcome()).toBeNull();
  });
  it.each(['pending', 'suspended', 'rejected'])('denies %s teacher', (state) => {
    const { flow, approval, port } = setup();
    approval.set({ ownerId: 'a', state });
    flow.refresh();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('denies unauthenticated or expired session', () => {
    const { flow, session, port } = setup();
    session.set(null);
    flow.refresh();
    session.set({
      role: 'teacher',
      accessToken: 'x',
      identity: { id: 'a', email: 'a@example.test' },
      expiresAt: 1,
    });
    flow.refresh();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('prevents duplicate recipients and labels loaded selection separately', () => {
    const { flow } = setup();
    prepare(flow);
    flow.selectLoaded();
    flow.toggle('student1', true);
    expect(flow.preparation().selected).toEqual(['student2', 'student1']);
    expect(flow.input()!.recipients.mode).toBe('individual');
  });
  it('supports explicit authorized class snapshot without pretending loaded students are complete', () => {
    const { flow } = setup();
    prepare(flow);
    flow.classRecipients();
    expect(flow.input()!.recipients).toEqual({ mode: 'class', snapshot: 'snapshot1' });
  });
  it('requires explicit discard for a paper/scope change', () => {
    const { flow } = setup();
    prepare(flow);
    flow.chooseScope(scopeKey(c().scopes[0]));
    expect(flow.confirmation()).toBe('scope');
    flow.confirmScope(false);
    expect(flow.preparation().selected).toHaveLength(2);
    flow.chooseScope(scopeKey(c().scopes[0]));
    flow.confirmScope(true);
    expect(flow.preparation().selected).toHaveLength(0);
    expect(flow.roster()).toBeNull();
  });
  it('refreshes roster eligibility and clears obsolete selections', () => {
    const { flow, port } = setup();
    prepare(flow);
    const changed = rawRoster();
    changed.revision = 'roster2';
    changed.eligibility[0].eligible = false;
    port.readRoster.mockReturnValue(of(changed));
    flow.loadRoster();
    expect(flow.preparation().selected).toHaveLength(0);
    flow.toggle('student1', true);
    expect(flow.preparation().selected).toHaveLength(0);
  });
  it('review/cancel does not mutate and retains preparation', () => {
    const { flow, port } = setup();
    prepare(flow);
    flow.review();
    expect(flow.confirmation()).toBe('create');
    expect(port.create).not.toHaveBeenCalled();
    flow.cancelReview();
    expect(flow.preparation().selected).toHaveLength(2);
    expect(flow.preparation().title).toBe('Synthetic assignment');
  });
  it('invalidates stale review when timing or selection changes', () => {
    const response = new Subject();
    const { flow, port } = setup();
    prepare(flow);
    const i = flow.input();
    port.review.mockReturnValue(response);
    flow.review();
    flow.toggle('student1', false);
    response.next({
      ownerId: 'a',
      allowed: true,
      validationId: 'v',
      expiresAt: Date.now() + 60000,
      input: i,
    });
    expect(flow.confirmation()).toBeNull();
    expect(flow.canCreate()).toBe(false);
  });
  it('AC-23 confirms multiple recipients only after backend response', () => {
    const { flow } = setup();
    prepare(flow);
    flow.review();
    flow.create();
    expect(flow.outcome()!.accepted).toEqual(['student1', 'student2']);
    expect(flow.outcome()!.kind).toBe('complete');
  });
  it('does not claim complete assignment after partial acceptance', () => {
    const { flow, port } = setup();
    prepare(flow);
    port.create.mockImplementation((i: any, v: any, id: string) =>
      of({
        operationId: id,
        outcome: 'partial',
        assignment: { ...record('partial1'), recipientCount: 1 },
        accepted: ['student1'],
        rejected: ['student2'],
      }),
    );
    flow.review();
    flow.create();
    expect(flow.outcome()!.kind).toBe('partial');
    expect(flow.outcome()!.rejected).toEqual(['student2']);
  });
  it('deduplicates in-flight create without mutation replay', () => {
    const { flow, port } = setup();
    prepare(flow);
    port.create.mockReturnValue(new Subject());
    flow.review();
    flow.create();
    flow.create();
    flow.review();
    expect(port.create).toHaveBeenCalledTimes(1);
  });
  it('rejects mismatched receipts and unrelated recipient acceptance', () => {
    const { flow, port } = setup();
    prepare(flow);
    port.create.mockImplementation((i: any, v: any, id: string) =>
      of({
        operationId: id,
        outcome: 'complete',
        assignment: record('bad'),
        accepted: ['student1', 'foreign'],
        rejected: [],
      }),
    );
    flow.review();
    flow.create();
    expect(flow.outcome()).toBeNull();
    expect(flow.unknownOperation()).toBeTruthy();
  });
  it('unknown mutation outcome requires explicit read reconciliation', () => {
    const { flow, port } = setup();
    prepare(flow);
    port.create.mockReturnValue(throwError(() => new Error('private-error')));
    flow.review();
    flow.create();
    const id = flow.unknownOperation();
    expect(id).toBeTruthy();
    flow.create();
    expect(port.create).toHaveBeenCalledTimes(1);
    expect(flow.message()).not.toContain('private-error');
    port.reconcile.mockReturnValue(
      of({
        operationId: id,
        resolved: true,
        outcome: 'complete',
        assignment: record('reconciled'),
        accepted: ['student1', 'student2'],
        rejected: [],
      }),
    );
    flow.reconcile();
    expect(flow.unknownOperation()).toBeNull();
    expect(flow.outcome()!.assignmentId).toBe('reconciled');
  });
  it('can confirm a not-applied outcome without replaying assignment creation', () => {
    const { flow, port } = setup();
    prepare(flow);
    port.create.mockReturnValue(throwError(() => new Error()));
    flow.review();
    flow.create();
    port.reconcile.mockReturnValue(
      of({
        operationId: flow.unknownOperation(),
        resolved: true,
        outcome: 'not-applied',
        assignment: null,
      }),
    );
    flow.reconcile();
    expect(flow.unknownOperation()).toBeNull();
    expect(port.create).toHaveBeenCalledTimes(1);
  });
  it('AC-24 paper reuse creates new identity and never overwrites old assignments', () => {
    const { flow } = setup();
    flow.refresh();
    flow.loadAssignments();
    const old = flow.assignments()!.items[0];
    prepare(flow);
    flow.loadAssignments();
    flow.review();
    flow.create();
    const first = flow.outcome()!.assignmentId;
    prepare(flow);
    flow.review();
    flow.create();
    expect(flow.outcome()!.assignmentId).not.toBe(first);
    expect(old.id).toBe('previous');
    expect(old.paper.publishedVersion).toBe('v1');
  });
  it('rejects reused assignment identity even after another list page', () => {
    const { flow, port } = setup();
    flow.refresh();
    flow.loadAssignments();
    prepare(flow);
    port.create.mockImplementation((i: any, v: any, id: string) =>
      of({
        operationId: id,
        outcome: 'complete',
        assignment: record('previous'),
        accepted: ['student1', 'student2'],
        rejected: [],
      }),
    );
    flow.review();
    flow.create();
    expect(flow.outcome()).toBeNull();
  });
  it('AC-21 scoped reports show backend values without client grading', () => {
    const { flow, port } = setup();
    reports(flow, port);
    flow.loadSubmissions();
    flow.openResult(flow.submissions()!.items[0]);
    flow.loadAnalytics();
    expect(flow.result()!.score).toBe(7);
    expect(flow.rate()).toBe(50);
    expect(flow.analytics()!.sufficientSample).toBe(false);
  });
  it('AC-21 denies foreign result and clears protected reports', () => {
    const { flow, port } = setup();
    reports(flow, port);
    flow.loadSubmissions();
    port.result.mockReturnValue(of({ ...rawResult(), studentReference: 'foreign' }));
    flow.openResult(flow.submissions()!.items[0]);
    expect(flow.result()).toBeNull();
    expect(flow.detail()).toBeNull();
  });
  it('rejects stale results after assignment switch or logout', () => {
    const { flow, port, session } = setup();
    reports(flow, port);
    flow.loadSubmissions();
    const response = new Subject();
    port.result.mockReturnValue(response);
    flow.openResult(flow.submissions()!.items[0]);
    session.set(null);
    response.next(rawResult());
    expect(flow.result()).toBeNull();
    expect(flow.detail()).toBeNull();
    TestBed.tick();
    expect(flow.roster()).toBeNull();
  });
  it('immediately hides student and score data after account or approval change', () => {
    const { flow, port, approval } = setup();
    reports(flow, port);
    flow.loadSubmissions();
    flow.openResult(flow.submissions()!.items[0]);
    approval.set({ ownerId: 'a', state: 'suspended' });
    expect(flow.result()).toBeNull();
    expect(flow.submissions()).toBeNull();
    TestBed.tick();
    expect(flow.context()).toBeNull();
  });
  it('cancels obsolete roster reads when scope changes rapidly', () => {
    const { flow, port } = setup();
    flow.refresh();
    flow.choosePaper(paperKey(c().papers[0]));
    flow.chooseScope(scopeKey(c().scopes[0]));
    const response = new Subject();
    port.readRoster.mockReturnValue(response);
    flow.loadRoster();
    flow.choosePaper(paperKey(c().papers[0]));
    response.next(rawRoster());
    expect(flow.roster()).toBeNull();
  });
  it('treats empty completion and read failure as unavailable, with no sensitive diagnostics', () => {
    const { flow, port } = setup();
    port.readContext.mockReturnValue(EMPTY);
    flow.refresh();
    expect(flow.busy()).toBe(false);
    expect(flow.context()).toBeNull();
  });
  it('does not persist protected recipient/result records', () => {
    const storage = vi.spyOn(Storage.prototype, 'setItem');
    const { flow, port } = setup();
    prepare(flow);
    flow.review();
    flow.create();
    reports(flow, port);
    flow.loadSubmissions();
    flow.openResult(flow.submissions()!.items[0]);
    expect(storage).not.toHaveBeenCalled();
    storage.mockRestore();
  });
  it('does not change academic paper medium on UI language selection', () => {
    const { flow, language } = setup();
    prepare(flow);
    language.set('si');
    expect(flow.paper()!.medium).toBe('ta');
    expect(flow.paper()!.publishedVersion).toBe('v1');
  });
});
describe('T18 accessible read-only UI', () => {
  it('renders authorized results and insufficient sample warning with no grading/export controls', () => {
    setup();
    const fixture = TestBed.createComponent(XactAssignmentComponent),
      flow = fixture.componentInstance.flow,
      port = TestBed.inject(TEACHER_ASSIGNMENT_PORT) as any;
    reports(flow, port);
    flow.loadSubmissions();
    flow.openResult(flow.submissions()!.items[0]);
    flow.loadAnalytics();
    fixture.detectChanges();
    const dom = fixture.nativeElement as HTMLElement;
    expect(dom.textContent).toContain('Synthetic Learner One');
    expect(dom.textContent).toContain('Insufficient sample size');
    expect(dom.querySelector('dl dt')).not.toBeNull();
    expect(dom.textContent).not.toContain('must-not-copy');
    expect(dom.querySelector('a[download]')).toBeNull();
  });
  it('has complete Tamil and Sinhala copy for new messages', () => {
    for (const pair of Object.values(xactAssignmentTranslations)) {
      expect(pair[0].trim()).toBeTruthy();
      expect(pair[1].trim()).toBeTruthy();
    }
  });
});
