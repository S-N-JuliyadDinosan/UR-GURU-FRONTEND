import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { PublishedPaperHandoff } from './xact-paper.model';
import { bankId } from './xact-question-bank.model';
import { RosterStudent, rosterSnapshot } from './roster.model';
import { validCapacity } from './class-management.model';
import { scheduleInstant } from './schedule-time';

/** Internal Teacher adapter vocabulary, NOT deployed DTOs, endpoints or raw status mappings. */
export interface AssignmentPaper extends PublishedPaperHandoff {
  ownerId: string;
  title: string;
}
export interface AssignmentScope {
  classReference: string;
  batchReference: string;
  label: string;
  subject: string;
  medium: string;
  capacity: number;
}
export interface AssignmentPolicy {
  id: string;
  paperId: string;
  publishedVersion: string;
  classReference: string;
  batchReference: string;
  durations: number[];
  attemptLimits: number[];
  revealPolicies: { id: string; label: string }[] | null;
  titleSupported: boolean;
  instructionsSupported: boolean;
  canAssignClass: boolean;
  canCreate: boolean;
}
export interface AssignmentContext {
  searchSupported: boolean;
  statuses: { id: string; label: string }[];
  ownerId: string;
  revision: string;
  state: 'available' | 'partial' | 'denied' | 'unavailable';
  papers: AssignmentPaper[];
  scopes: AssignmentScope[];
  policies: AssignmentPolicy[];
}
export interface EligibleRecipient extends RosterStudent {
  enrollmentReference: string;
  eligible: boolean;
}
export interface AssignmentRoster {
  revision: string;
  students: EligibleRecipient[];
  nextCursor: string | null;
  total: number | null;
  classSnapshot: string | null;
  eligibleCount: number | null;
}
export interface AssignmentInput {
  contextRevision: string;
  policyId: string;
  rosterRevision: string;
  paper: PublishedPaperHandoff;
  classReference: string;
  batchReference: string;
  title: string | null;
  instructions: string | null;
  opensAt: string;
  dueAt: string;
  timezone: 'Asia/Colombo';
  duration: number;
  attemptLimit: number;
  revealPolicy: string | null;
  recipients:
    | { mode: 'individual'; students: { reference: string; enrollmentReference: string }[] }
    | { mode: 'class'; snapshot: string };
}
export interface ConfirmedAssignment {
  ownerId: string;
  id: string;
  revision: string;
  title: string;
  paper: Pick<PublishedPaperHandoff, 'paperId' | 'publishedVersion' | 'subject' | 'medium'>;
  paperTitle: string;
  classReference: string;
  batchReference: string;
  scopeLabel: string;
  opensAt: string;
  dueAt: string;
  duration: number;
  attemptLimit: number;
  recipientCount: number | null;
  submittedCount: number | null;
  state: string;
}
export interface AssignmentPage {
  items: ConfirmedAssignment[];
  nextCursor: string | null;
  total: number | null;
  partial: boolean;
}
export interface AssignmentDetail {
  assignment: ConfirmedAssignment;
  reportRevision: string;
  students: { reference: string; displayName: string }[];
}
export const submissionStates = [
  'not-started',
  'in-progress',
  'submitted',
  'auto-submitted',
  'expired',
  'invalidated',
  'unknown',
] as const;
export interface AssignedAttempt {
  reference: string;
  studentReference: string;
  displayName: string;
  number: number;
  state: (typeof submissionStates)[number];
  submittedAt: string | null;
  resultAvailable: boolean;
  resultReference: string | null;
}
export interface SubmissionPage {
  items: AssignedAttempt[];
  nextCursor: string | null;
  total: number | null;
  partial: boolean;
}
export interface AssignedResult {
  attemptReference: string;
  studentReference: string;
  displayName: string;
  status: string;
  score: number | null;
  maximum: number | null;
  correct: number | null;
  incorrect: number | null;
  unanswered: number | null;
  submittedAt: string | null;
}
export interface AssignmentAnalytics {
  assigned: number | null;
  submitted: number | null;
  inProgress: number | null;
  notStarted: number | null;
  released: number | null;
  average: number | null;
  scorePolicy: string | null;
  sampleSize: number | null;
  sufficientSample: boolean;
  complete: boolean;
  performance: {
    reference: string;
    label: string;
    kind: 'topic' | 'question';
    score: number | null;
    maximum: number | null;
    sampleSize: number | null;
  }[];
}
export interface TeacherAssignmentPort {
  readContext(): Observable<unknown>;
  list(
    contextRevision: string,
    query: { search: string; status: string; cursor: string | null },
  ): Observable<unknown>;
  readRoster(
    contextRevision: string,
    paper: PublishedPaperHandoff,
    scope: AssignmentScope,
    cursor: string | null,
  ): Observable<unknown>;
  review(input: AssignmentInput): Observable<unknown>;
  create(input: AssignmentInput, validationId: string, operationId: string): Observable<unknown>;
  reconcile(operationId: string): Observable<unknown>;
  detail(assignmentId: string): Observable<unknown>;
  submissions(
    assignmentId: string,
    reportRevision: string,
    cursor: string | null,
  ): Observable<unknown>;
  result(
    assignmentId: string,
    reportRevision: string,
    attemptReference: string,
    resultReference: string,
  ): Observable<unknown>;
  analytics(assignmentId: string, reportRevision: string): Observable<unknown>;
}
export const TEACHER_ASSIGNMENT_PORT = new InjectionToken<TeacherAssignmentPort | null>(
  'Approved Teacher assignment/results adapter',
  { providedIn: 'root', factory: () => null },
);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim() && v.length <= 20000;
export const knownCount = (v: unknown): v is number | null =>
  v === null || (Number.isSafeInteger(v) && (v as number) >= 0);
const number = (v: unknown): v is number | null =>
  v === null || (typeof v === 'number' && Number.isFinite(v));
const cursor = (v: unknown): v is string | null => v === null || bankId(v);
const list = (v: unknown): v is any[] => Array.isArray(v) && v.length <= 10000;
export function assignmentInstant(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v))
    return false;
  try {
    return new Date(v).toISOString() === v;
  } catch {
    return false;
  }
}
export function colomboTimestamp(date: string, time: string): string | null {
  const n = scheduleInstant(date, time, 'Asia/Colombo');
  return n === null ? null : new Date(n).toISOString();
}
export function handoff(value: unknown): PublishedPaperHandoff | null {
  const v = value as PublishedPaperHandoff;
  if (
    !v ||
    !bankId(v.paperId) ||
    v.paperId.startsWith('local-') ||
    !bankId(v.publishedVersion) ||
    !bankId(v.subject) ||
    !['en', 'ta', 'si'].includes(v.medium) ||
    v.assignmentEligible !== true
  )
    return null;
  return Object.freeze({
    paperId: v.paperId,
    publishedVersion: v.publishedVersion,
    subject: v.subject,
    medium: v.medium,
    assignmentEligible: true,
  });
}
export const paperKey = (p: Pick<PublishedPaperHandoff, 'paperId' | 'publishedVersion'>) =>
  JSON.stringify([p.paperId, p.publishedVersion]);
export const scopeKey = (s: Pick<AssignmentScope, 'classReference' | 'batchReference'>) =>
  JSON.stringify([s.classReference, s.batchReference]);
export function assignmentContext(value: unknown, ownerId: string): AssignmentContext | null {
  const v = value as AssignmentContext;
  if (
    !v ||
    v.ownerId !== ownerId ||
    !bankId(v.revision) ||
    !['available', 'partial', 'denied', 'unavailable'].includes(v.state) ||
    !list(v.papers) ||
    !list(v.scopes) ||
    !list(v.policies)
  )
    return null;
  const papers: AssignmentPaper[] = [];
  for (const raw of v.papers) {
    const p = handoff(raw);
    if (
      !p ||
      raw.ownerId !== ownerId ||
      (raw as AssignmentPaper & { state: unknown }).state !== 'published' ||
      !text(raw.title)
    )
      return null;
    papers.push({ ...p, ownerId, title: raw.title });
  }
  if (new Set(papers.map(paperKey)).size !== papers.length) return null;
  const scopes: AssignmentScope[] = [];
  for (const s of v.scopes) {
    if (
      !s ||
      !bankId(s.classReference) ||
      s.classReference.startsWith('local-') ||
      !bankId(s.batchReference) ||
      s.batchReference.startsWith('local-') ||
      !text(s.label) ||
      !bankId(s.subject) ||
      !['en', 'ta', 'si'].includes(s.medium) ||
      !validCapacity(s.capacity)
    )
      return null;
    scopes.push({
      classReference: s.classReference,
      batchReference: s.batchReference,
      label: s.label,
      subject: s.subject,
      medium: s.medium,
      capacity: s.capacity,
    });
  }
  if (new Set(scopes.map(scopeKey)).size !== scopes.length) return null;
  const policies: AssignmentPolicy[] = [];
  for (const p of v.policies) {
    const paper = papers.find(
        (q) => q.paperId === p?.paperId && q.publishedVersion === p.publishedVersion,
      ),
      s = scopes.find(
        (s) => s.classReference === p?.classReference && s.batchReference === p.batchReference,
      );
    if (
      !p ||
      !bankId(p.id) ||
      !paper ||
      !s ||
      paper.subject !== s.subject ||
      paper.medium !== s.medium ||
      !list(p.durations) ||
      !p.durations.every((n) => Number.isFinite(n) && n > 0) ||
      !list(p.attemptLimits) ||
      !p.attemptLimits.every((n) => Number.isSafeInteger(n) && n > 0) ||
      !['titleSupported', 'instructionsSupported', 'canAssignClass', 'canCreate'].every(
        (k) => typeof (p as any)[k] === 'boolean',
      ) ||
      !(
        p.revealPolicies === null ||
        (list(p.revealPolicies) &&
          p.revealPolicies.every((r) => r && bankId(r.id) && text(r.label)) &&
          new Set(p.revealPolicies.map((r) => r.id)).size === p.revealPolicies.length)
      )
    )
      return null;
    policies.push({
      id: p.id,
      paperId: paper.paperId,
      publishedVersion: paper.publishedVersion,
      classReference: s.classReference,
      batchReference: s.batchReference,
      durations: [...new Set(p.durations)],
      attemptLimits: [...new Set(p.attemptLimits)],
      revealPolicies: p.revealPolicies?.map((r) => ({ id: r.id, label: r.label })) ?? null,
      titleSupported: p.titleSupported,
      instructionsSupported: p.instructionsSupported,
      canAssignClass: p.canAssignClass,
      canCreate: p.canCreate,
    });
  }
  if (new Set(policies.map((p) => p.id)).size !== policies.length) return null;
  if (
    (v.searchSupported !== undefined && typeof v.searchSupported !== 'boolean') ||
    (v.statuses !== undefined &&
      (!list(v.statuses) ||
        !v.statuses.every((s) => s && bankId(s.id) && text(s.label)) ||
        new Set(v.statuses.map((s) => s.id)).size !== v.statuses.length))
  )
    return null;
  return {
    ownerId,
    revision: v.revision,
    state: v.state,
    papers,
    scopes,
    policies,
    searchSupported: v.searchSupported === true,
    statuses: v.statuses?.map((s) => ({ id: s.id, label: s.label })) ?? [],
  };
}
export function assignmentRoster(
  value: unknown,
  c: AssignmentContext,
  paper: PublishedPaperHandoff,
  scope: AssignmentScope,
): AssignmentRoster | null {
  const v = value as any,
    base = rosterSnapshot(
      v?.roster,
      c.ownerId,
      scope.classReference,
      scope.batchReference,
      scope.capacity,
    );
  if (
    !v ||
    v.contextRevision !== c.revision ||
    v.paperId !== paper.paperId ||
    v.publishedVersion !== paper.publishedVersion ||
    !bankId(v.revision) ||
    !base ||
    !list(v.eligibility) ||
    !cursor(base.nextCursor) ||
    !knownCount(v.total) ||
    !knownCount(v.eligibleCount) ||
    !cursor(v.classSnapshot)
  )
    return null;
  if (
    v.eligibility.length !== base.students.length ||
    new Set(v.eligibility.map((e: any) => e?.reference)).size !== v.eligibility.length
  )
    return null;
  const students: EligibleRecipient[] = [];
  for (const s of base.students) {
    const e = v.eligibility.find((e: any) => e?.reference === s.reference);
    if (!e || !bankId(e.enrollmentReference) || typeof e.eligible !== 'boolean') return null;
    students.push({ ...s, enrollmentReference: e.enrollmentReference, eligible: e.eligible });
  }
  if (v.total !== null && v.total < students.length) return null;
  return {
    revision: v.revision,
    students,
    nextCursor: base.nextCursor,
    total: v.total,
    classSnapshot: v.classSnapshot,
    eligibleCount: v.eligibleCount,
  };
}
export function assignmentInput(
  value: unknown,
  c: AssignmentContext,
  roster: AssignmentRoster,
): AssignmentInput | null {
  const v = value as AssignmentInput,
    p = handoff(v?.paper),
    scope = c.scopes.find(
      (s) => s.classReference === v?.classReference && s.batchReference === v?.batchReference,
    ),
    policy = c.policies.find((x) => x.id === v?.policyId);
  if (
    !v ||
    !p ||
    !scope ||
    !policy ||
    !policy.canCreate ||
    !['available', 'partial'].includes(c.state) ||
    v.contextRevision !== c.revision ||
    v.rosterRevision !== roster.revision ||
    !c.papers.some(
      (q) => paperKey(q) === paperKey(p) && q.subject === p.subject && q.medium === p.medium,
    ) ||
    policy.paperId !== p.paperId ||
    policy.publishedVersion !== p.publishedVersion ||
    policy.classReference !== scope.classReference ||
    policy.batchReference !== scope.batchReference ||
    v.timezone !== 'Asia/Colombo' ||
    !assignmentInstant(v.opensAt) ||
    !assignmentInstant(v.dueAt) ||
    Date.parse(v.dueAt) <= Date.parse(v.opensAt) ||
    !policy.durations.includes(v.duration) ||
    !policy.attemptLimits.includes(v.attemptLimit) ||
    !(policy.titleSupported ? text(v.title) : v.title === null) ||
    !(policy.instructionsSupported
      ? typeof v.instructions === 'string' && v.instructions.length <= 20000
      : v.instructions === null) ||
    !(policy.revealPolicies === null
      ? v.revealPolicy === null
      : policy.revealPolicies.some((r) => r.id === v.revealPolicy))
  )
    return null;
  let recipients: AssignmentInput['recipients'];
  if (v.recipients?.mode === 'class') {
    if (
      !policy.canAssignClass ||
      !roster.classSnapshot ||
      v.recipients.snapshot !== roster.classSnapshot
    )
      return null;
    recipients = { mode: 'class', snapshot: roster.classSnapshot };
  } else if (v.recipients?.mode === 'individual') {
    if (
      !list(v.recipients.students) ||
      !v.recipients.students.length ||
      new Set(v.recipients.students.map((s) => s?.reference)).size !==
        v.recipients.students.length ||
      !v.recipients.students.every(
        (s) =>
          s &&
          roster.students.some(
            (r) =>
              r.reference === s.reference &&
              r.enrollmentReference === s.enrollmentReference &&
              r.eligible,
          ),
      )
    )
      return null;
    recipients = {
      mode: 'individual',
      students: v.recipients.students.map((s) => ({
        reference: s.reference,
        enrollmentReference: s.enrollmentReference,
      })),
    };
  } else return null;
  return {
    contextRevision: c.revision,
    policyId: policy.id,
    rosterRevision: roster.revision,
    paper: p,
    classReference: scope.classReference,
    batchReference: scope.batchReference,
    title: v.title,
    instructions: v.instructions,
    opensAt: v.opensAt,
    dueAt: v.dueAt,
    timezone: 'Asia/Colombo',
    duration: v.duration,
    attemptLimit: v.attemptLimit,
    revealPolicy: v.revealPolicy,
    recipients,
  };
}
export function confirmedAssignment(value: unknown, ownerId: string): ConfirmedAssignment | null {
  const v = value as ConfirmedAssignment,
    checked = handoff(v?.paper ? { ...v.paper, assignmentEligible: true } : null),
    p = checked
      ? {
          paperId: checked.paperId,
          publishedVersion: checked.publishedVersion,
          subject: checked.subject,
          medium: checked.medium,
        }
      : null;
  if (
    !v ||
    v.ownerId !== ownerId ||
    !bankId(v.id) ||
    !bankId(v.revision) ||
    !p ||
    !text(v.title) ||
    !text(v.paperTitle) ||
    !bankId(v.classReference) ||
    !bankId(v.batchReference) ||
    !text(v.scopeLabel) ||
    !assignmentInstant(v.opensAt) ||
    !assignmentInstant(v.dueAt) ||
    v.dueAt <= v.opensAt ||
    !Number.isFinite(v.duration) ||
    v.duration <= 0 ||
    !Number.isSafeInteger(v.attemptLimit) ||
    v.attemptLimit <= 0 ||
    !knownCount(v.recipientCount) ||
    !knownCount(v.submittedCount) ||
    (v.recipientCount !== null &&
      v.submittedCount !== null &&
      v.submittedCount > v.recipientCount) ||
    !text(v.state)
  )
    return null;
  return Object.freeze({
    ownerId,
    id: v.id,
    revision: v.revision,
    title: v.title,
    paper: p,
    paperTitle: v.paperTitle,
    classReference: v.classReference,
    batchReference: v.batchReference,
    scopeLabel: v.scopeLabel,
    opensAt: v.opensAt,
    dueAt: v.dueAt,
    duration: v.duration,
    attemptLimit: v.attemptLimit,
    recipientCount: v.recipientCount,
    submittedCount: v.submittedCount,
    state: v.state,
  });
}
export function assignmentPage(value: unknown, c: AssignmentContext): AssignmentPage | null {
  const v = value as any;
  if (
    !v ||
    v.ownerId !== c.ownerId ||
    v.contextRevision !== c.revision ||
    !list(v.items) ||
    !cursor(v.nextCursor) ||
    !knownCount(v.total) ||
    typeof v.partial !== 'boolean'
  )
    return null;
  const items = v.items.map((r: unknown) => confirmedAssignment(r, c.ownerId));
  if (
    items.some((r: ConfirmedAssignment | null) => !r) ||
    new Set(items.map((r: ConfirmedAssignment) => r.id)).size !== items.length ||
    (v.total !== null && v.total < items.length)
  )
    return null;
  return { items, nextCursor: v.nextCursor, total: v.total, partial: v.partial };
}
export function assignmentDetail(
  value: unknown,
  ownerId: string,
  id: string,
): AssignmentDetail | null {
  const v = value as any,
    a = confirmedAssignment(v?.assignment, ownerId);
  if (
    !v ||
    !a ||
    a.id !== id ||
    !bankId(v.reportRevision) ||
    !list(v.students) ||
    !v.students.every((s: any) => s && bankId(s.reference) && text(s.displayName)) ||
    new Set(v.students.map((s: any) => s.reference)).size !== v.students.length
  )
    return null;
  return {
    assignment: a,
    reportRevision: v.reportRevision,
    students: v.students.map((s: any) => ({ reference: s.reference, displayName: s.displayName })),
  };
}
function reportScope(v: any, d: AssignmentDetail): boolean {
  return (
    !!v &&
    v.ownerId === d.assignment.ownerId &&
    v.assignmentId === d.assignment.id &&
    v.publishedVersion === d.assignment.paper.publishedVersion &&
    v.reportRevision === d.reportRevision
  );
}
export function submissionPage(value: unknown, d: AssignmentDetail): SubmissionPage | null {
  const v = value as any;
  if (
    !reportScope(v, d) ||
    !list(v.items) ||
    !cursor(v.nextCursor) ||
    !knownCount(v.total) ||
    typeof v.partial !== 'boolean'
  )
    return null;
  const items: AssignedAttempt[] = [];
  for (const r of v.items) {
    const student = d.students.find((s) => s.reference === r?.studentReference);
    if (
      !r ||
      !student ||
      !bankId(r.reference) ||
      !Number.isSafeInteger(r.number) ||
      r.number <= 0 ||
      r.number > d.assignment.attemptLimit ||
      !(r.submittedAt === null || assignmentInstant(r.submittedAt)) ||
      typeof r.resultAvailable !== 'boolean' ||
      !cursor(r.resultReference) ||
      r.resultAvailable !== !!r.resultReference
    )
      return null;
    items.push({
      reference: r.reference,
      studentReference: student.reference,
      displayName: student.displayName,
      number: r.number,
      state: submissionStates.includes(r.state) ? r.state : 'unknown',
      submittedAt: r.submittedAt,
      resultAvailable: r.resultAvailable,
      resultReference: r.resultReference,
    });
  }
  if (
    new Set(items.map((r) => r.reference)).size !== items.length ||
    new Set(items.map((r) => r.studentReference + '\0' + r.number)).size !== items.length ||
    (v.total !== null && v.total < items.length)
  )
    return null;
  return { items, nextCursor: v.nextCursor, total: v.total, partial: v.partial };
}
export function assignedResult(
  value: unknown,
  d: AssignmentDetail,
  attempt: AssignedAttempt,
): AssignedResult | null {
  const v = value as any;
  if (
    !reportScope(v, d) ||
    v.attemptReference !== attempt.reference ||
    v.studentReference !== attempt.studentReference ||
    v.resultReference !== attempt.resultReference ||
    v.authorized !== true ||
    !text(v.status) ||
    ![v.score, v.maximum].every(number) ||
    (v.maximum !== null && v.maximum < 0) ||
    (v.score !== null && v.maximum !== null && v.score > v.maximum) ||
    ![v.correct, v.incorrect, v.unanswered].every(knownCount) ||
    !(v.submittedAt === null || assignmentInstant(v.submittedAt))
  )
    return null;
  if (
    !['submitted', 'auto-submitted'].includes(attempt.state) &&
    (v.score !== null || v.correct !== null || v.incorrect !== null || v.unanswered !== null)
  )
    return null;
  return {
    attemptReference: attempt.reference,
    studentReference: attempt.studentReference,
    displayName: attempt.displayName,
    status: v.status,
    score: v.score,
    maximum: v.maximum,
    correct: v.correct,
    incorrect: v.incorrect,
    unanswered: v.unanswered,
    submittedAt: v.submittedAt,
  };
}
export function assignmentAnalytics(
  value: unknown,
  d: AssignmentDetail,
): AssignmentAnalytics | null {
  const v = value as any;
  if (
    !reportScope(v, d) ||
    v.unit !== 'unique-recipients' ||
    (v.average !== null && v.averageScope !== 'assignment') ||
    v.authorized !== true ||
    ![v.assigned, v.submitted, v.inProgress, v.notStarted, v.released, v.sampleSize].every(
      knownCount,
    ) ||
    !number(v.average) ||
    !(v.scorePolicy === null || bankId(v.scorePolicy)) ||
    (v.average !== null && v.scorePolicy === null) ||
    typeof v.complete !== 'boolean' ||
    typeof v.sufficientSample !== 'boolean' ||
    !list(v.performance)
  )
    return null;
  if (
    (v.assigned !== null &&
      [v.submitted, v.inProgress, v.notStarted, v.released].some(
        (n) => n !== null && n > v.assigned,
      )) ||
    (v.released !== null && v.submitted !== null && v.released > v.submitted)
  )
    return null;
  const performance: AssignmentAnalytics['performance'] = [];
  for (const p of v.performance) {
    if (
      !p ||
      !bankId(p.reference) ||
      !text(p.label) ||
      !['topic', 'question'].includes(p.kind) ||
      !number(p.score) ||
      !number(p.maximum) ||
      (p.maximum !== null && p.maximum < 0) ||
      (p.score !== null && p.maximum !== null && p.score > p.maximum) ||
      !knownCount(p.sampleSize)
    )
      return null;
    performance.push({
      reference: p.reference,
      label: p.label,
      kind: p.kind,
      score: p.score,
      maximum: p.maximum,
      sampleSize: p.sampleSize,
    });
  }
  if (new Set(performance.map((p) => p.kind + '\0' + p.reference)).size !== performance.length)
    return null;
  return {
    assigned: v.assigned,
    submitted: v.submitted,
    inProgress: v.inProgress,
    notStarted: v.notStarted,
    released: v.released,
    average: v.average,
    scorePolicy: v.scorePolicy,
    sampleSize: v.sampleSize,
    sufficientSample: v.sufficientSample,
    complete: v.complete,
    performance,
  };
}
export function completionRate(value: AssignmentAnalytics | null): number | null {
  return value?.complete &&
    value.assigned !== null &&
    value.assigned > 0 &&
    value.submitted !== null
    ? (100 * value.submitted) / value.assigned
    : null;
}
