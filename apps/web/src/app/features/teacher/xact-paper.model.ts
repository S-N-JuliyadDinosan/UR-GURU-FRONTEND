import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BankContext,
  BankQuestion,
  QuestionReference,
  bankId,
  bankPage,
  bankContext,
} from './xact-question-bank.model';

/** Internal normalized adapter vocabulary only. No deployed API paths/DTOs are asserted. */
export interface PaperPolicy {
  ownerId: string;
  revision: string;
  catalogue: BankContext;
  configurations: { subject: string; medium: string; syllabus: string }[];
  duration: { min: number; max: number; step: number } | null;
  questionCount: { min: number; max: number } | null;
  scoring: {
    revision: string;
    label: string;
    marks: { canonicalId: string; questionVersion: string; value: number }[];
  } | null;
  canSave: boolean;
  canPreview: boolean;
  canPublish: boolean;
}
export interface PaperInput {
  title: string;
  instructions: string;
  subject: string;
  medium: string;
  syllabus: string;
  duration: number | null;
  references: readonly QuestionReference[];
}
export interface PrivatePaper extends PaperInput {
  localId: string;
  localRevision: number;
}
export interface RemotePaper extends PaperInput {
  ownerId: string;
  id: string;
  revision: string;
  state: 'draft' | 'published';
  version: string | null;
  assignmentEligible: boolean;
}
export interface PaperEvidence {
  paperId: string;
  draftRevision: string;
  policyRevision: string;
  validationId: string;
  expiresAt: number;
  totalMarks: number | null;
  questions: readonly BankQuestion[];
}
export interface PublishedPaperHandoff {
  paperId: string;
  publishedVersion: string;
  subject: string;
  medium: string;
  assignmentEligible: true;
}
export interface TeacherPaperPort {
  readPolicy(): Observable<unknown>;
  list(): Observable<unknown>;
  read(paperId: string): Observable<unknown>;
  /** Approved adapter must reconcile multi-step metadata/item operations; partial is NEVER synchronized. */
  saveDraft(
    input: PaperInput,
    target: { id: string; revision: string } | null,
    operationId: string,
  ): Observable<unknown>;
  preview(paperId: string, draftRevision: string, policyRevision: string): Observable<unknown>;
  publish(
    paperId: string,
    draftRevision: string,
    validationId: string,
    operationId: string,
  ): Observable<unknown>;
  /** Read-only operation-status reconciliation; never replay the original mutation. */
  reconcile(operationId: string): Observable<unknown>;
}
export const TEACHER_PAPER_PORT = new InjectionToken<TeacherPaperPort | null>(
  'Approved Teacher paper adapter',
  { providedIn: 'root', factory: () => null },
);
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 20000;
export function paperPolicy(value: unknown, ownerId: string): PaperPolicy | null {
  const v = value as PaperPolicy,
    c = bankContext(v?.catalogue, ownerId);
  if (
    !v ||
    v.ownerId !== ownerId ||
    !bankId(v.revision) ||
    !c ||
    !['available', 'partial'].includes(c.state) ||
    !Array.isArray(v.configurations) ||
    !v.configurations.every(
      (x) =>
        x &&
        c.papers.some(
          (p) => p.subject === x.subject && p.medium === x.medium && p.syllabus === x.syllabus,
        ),
    ) ||
    !['canSave', 'canPreview', 'canPublish'].every(
      (k) => typeof (v as unknown as Record<string, unknown>)[k] === 'boolean',
    )
  )
    return null;
  if (
    v.duration !== null &&
    (!v.duration ||
      ![v.duration.min, v.duration.max, v.duration.step].every(Number.isFinite) ||
      v.duration.min <= 0 ||
      v.duration.max < v.duration.min ||
      v.duration.step <= 0)
  )
    return null;
  if (
    v.questionCount !== null &&
    (!v.questionCount ||
      ![v.questionCount.min, v.questionCount.max].every(Number.isSafeInteger) ||
      v.questionCount.min <= 0 ||
      v.questionCount.max < v.questionCount.min)
  )
    return null;
  if (
    v.scoring !== null &&
    (!v.scoring ||
      !bankId(v.scoring.revision) ||
      !text(v.scoring.label) ||
      !Array.isArray(v.scoring.marks) ||
      !v.scoring.marks.every(
        (m) =>
          m &&
          bankId(m.canonicalId) &&
          bankId(m.questionVersion) &&
          Number.isFinite(m.value) &&
          m.value >= 0,
      ) ||
      new Set(v.scoring.marks.map((m) => m.canonicalId + '\0' + m.questionVersion)).size !==
        v.scoring.marks.length)
  )
    return null;
  return {
    ownerId,
    revision: v.revision,
    catalogue: c,
    configurations: v.configurations.map((x) => ({
      subject: x.subject,
      medium: x.medium,
      syllabus: x.syllabus,
    })),
    duration: v.duration
      ? { min: v.duration.min, max: v.duration.max, step: v.duration.step }
      : null,
    questionCount: v.questionCount ? { min: v.questionCount.min, max: v.questionCount.max } : null,
    scoring: v.scoring
      ? {
          revision: v.scoring.revision,
          label: v.scoring.label,
          marks: v.scoring.marks.map((m) => ({
            canonicalId: m.canonicalId,
            questionVersion: m.questionVersion,
            value: m.value,
          })),
        }
      : null,
    canSave: v.canSave,
    canPreview: v.canPreview,
    canPublish: v.canPublish,
  };
}
export function validReferences(value: unknown): value is readonly QuestionReference[] {
  if (!Array.isArray(value) || value.length > 10000) return false; // Parser resource bound, not academic question-count policy.
  return (
    value.every(
      (q) =>
        q &&
        [
          'canonicalId',
          'questionVersion',
          'translationVersion',
          'sourcePaperId',
          'rightsRevision',
          'eligibilityRevision',
          'subject',
          'syllabus',
        ].every((k) => bankId(q[k])) &&
        ['en', 'ta', 'si'].includes(q.medium) &&
        Array.isArray(q.optionIds) &&
        q.optionIds.length >= 2 &&
        q.optionIds.every(bankId) &&
        new Set(q.optionIds).size === q.optionIds.length,
    ) && new Set(value.map((q) => q.canonicalId)).size === value.length
  );
}
export function copyReferences(value: readonly QuestionReference[]): readonly QuestionReference[] {
  return Object.freeze(
    value.map((q) =>
      Object.freeze({
        canonicalId: q.canonicalId,
        questionVersion: q.questionVersion,
        translationVersion: q.translationVersion,
        sourcePaperId: q.sourcePaperId,
        rightsRevision: q.rightsRevision,
        eligibilityRevision: q.eligibilityRevision,
        subject: q.subject,
        medium: q.medium,
        syllabus: q.syllabus,
        optionIds: Object.freeze([...q.optionIds]),
      }),
    ),
  );
}
export function paperInput(value: unknown): PaperInput | null {
  const v = value as PaperInput;
  if (
    !v ||
    !text(v.title) ||
    !v.title.trim() ||
    !text(v.instructions) ||
    !bankId(v.subject) ||
    !bankId(v.syllabus) ||
    !['en', 'ta', 'si'].includes(v.medium) ||
    !(v.duration === null || (Number.isFinite(v.duration) && v.duration > 0)) ||
    !validReferences(v.references) ||
    !v.references.every(
      (q) => q.subject === v.subject && q.medium === v.medium && q.syllabus === v.syllabus,
    )
  )
    return null;
  return {
    title: v.title.trim(),
    instructions: v.instructions,
    subject: v.subject,
    medium: v.medium,
    syllabus: v.syllabus,
    duration: v.duration,
    references: copyReferences(v.references),
  };
}
export function remotePaper(value: unknown, ownerId: string): RemotePaper | null {
  const v = value as RemotePaper,
    input = paperInput(v);
  if (
    !input ||
    v.ownerId !== ownerId ||
    !bankId(v.id) ||
    !bankId(v.revision) ||
    !['draft', 'published'].includes(v.state) ||
    typeof v.assignmentEligible !== 'boolean' ||
    (v.state === 'published' ? !bankId(v.version) : v.version !== null || v.assignmentEligible)
  )
    return null;
  return Object.freeze({
    ...input,
    ownerId,
    id: v.id,
    revision: v.revision,
    state: v.state,
    version: v.version,
    assignmentEligible: v.assignmentEligible,
  });
}
export function samePaper(a: PaperInput, b: PaperInput): boolean {
  return JSON.stringify(paperInput(a)) === JSON.stringify(paperInput(b));
}
export function approvedInput(input: PaperInput, policy: PaperPolicy): boolean {
  const p = paperInput(input);
  if (
    !p ||
    !policy.configurations.some(
      (c) => c.subject === p.subject && c.medium === p.medium && c.syllabus === p.syllabus,
    )
  )
    return false;
  if (
    p.duration !== null &&
    (!policy.duration ||
      p.duration < policy.duration.min ||
      p.duration > policy.duration.max ||
      Math.abs(
        (p.duration - policy.duration.min) / policy.duration.step -
          Math.round((p.duration - policy.duration.min) / policy.duration.step),
      ) > 1e-8)
  )
    return false;
  return true;
}
export function completePaper(input: PaperInput, policy: PaperPolicy): boolean {
  return (
    approvedInput(input, policy) &&
    !!policy.questionCount &&
    input.references.length >= policy.questionCount.min &&
    input.references.length <= policy.questionCount.max &&
    input.duration !== null &&
    !!policy.duration &&
    !!policy.scoring &&
    totalMarks(input, policy) !== null
  );
}
export function totalMarks(input: PaperInput, policy: PaperPolicy | null): number | null {
  if (!policy?.scoring || !input.references.length) return null;
  const values = input.references.map(
    (q) =>
      policy.scoring!.marks.find(
        (m) => m.canonicalId === q.canonicalId && m.questionVersion === q.questionVersion,
      )?.value,
  );
  return values.some((v) => v === undefined)
    ? null
    : (values as number[]).reduce((a, b) => a + b, 0);
}
export function paperEvidence(
  value: unknown,
  paper: RemotePaper,
  policy: PaperPolicy,
  origins: readonly string[],
): PaperEvidence | null {
  const v = value as PaperEvidence & { ownerId: string; eligible: boolean };
  if (
    !v ||
    v.ownerId !== paper.ownerId ||
    v.paperId !== paper.id ||
    v.draftRevision !== paper.revision ||
    v.policyRevision !== policy.revision ||
    !bankId(v.validationId) ||
    !Number.isFinite(v.expiresAt) ||
    v.expiresAt <= Date.now() ||
    v.eligible !== true ||
    !Array.isArray(v.questions) ||
    !(v.totalMarks === null || (Number.isFinite(v.totalMarks) && v.totalMarks >= 0))
  )
    return null;
  // Reuse T16 allowlist and rights/translation/media validation for authoritative preview content.
  const questions: BankQuestion[] = [];
  for (const raw of v.questions) {
    const page = bankPage(
      {
        ownerId: paper.ownerId,
        contextRevision: policy.catalogue.revision,
        items: [raw],
        nextCursor: null,
        total: 1,
      },
      policy.catalogue,
      {
        subject: paper.subject,
        medium: paper.medium,
        syllabus: paper.syllabus,
        paper: '',
        year: '',
        topic: '',
        difficulty: '',
      },
      origins,
    );
    if (!page) return null;
    questions.push(page.items[0]);
  }
  if (!sameReferences(paper.references, questions) || v.totalMarks !== totalMarks(paper, policy))
    return null;
  return Object.freeze({
    paperId: paper.id,
    draftRevision: paper.revision,
    policyRevision: policy.revision,
    validationId: v.validationId,
    expiresAt: v.expiresAt,
    totalMarks: v.totalMarks,
    questions: Object.freeze(questions),
  });
}
function sameReferences(
  refs: readonly QuestionReference[],
  questions: readonly BankQuestion[],
): boolean {
  return (
    refs.length === questions.length &&
    refs.every((r, i) => {
      const q = questions[i];
      return (
        r.canonicalId === q.canonicalId &&
        r.questionVersion === q.questionVersion &&
        r.translationVersion === q.translationVersion &&
        r.sourcePaperId === q.sourcePaperId &&
        r.rightsRevision === q.rightsRevision &&
        r.eligibilityRevision === q.eligibilityRevision &&
        r.optionIds.join('\0') === q.options.map((o) => o.id).join('\0')
      );
    })
  );
}
