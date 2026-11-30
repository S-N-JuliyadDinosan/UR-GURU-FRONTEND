import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { demoDestination } from './demo-video.model';

/** Normalized read-only boundary, NOT approved production endpoints or wire DTOs. */
export interface BankPaper {
  id: string;
  subject: string;
  year: number;
  medium: string;
  syllabus: string;
  label: string;
  attribution: string;
  rightsRevision: string;
}
export interface BankContext {
  ownerId: string;
  revision: string;
  state: 'available' | 'unavailable' | 'denied' | 'partial';
  subjects: { id: string; label: string }[];
  papers: BankPaper[];
  topics: { id: string; subject: string; label: string }[];
  difficulties: { id: string; label: string }[];
  difficultySupported: boolean;
}
export interface BankFilter {
  subject: string;
  paper: string;
  year: string;
  medium: string;
  syllabus: string;
  topic: string;
  difficulty: string;
}
export interface QuestionReference {
  canonicalId: string;
  questionVersion: string;
  translationVersion: string;
  sourcePaperId: string;
  rightsRevision: string;
  eligibilityRevision: string;
  subject: string;
  medium: string;
  syllabus: string;
  optionIds: readonly string[];
}
export interface BankQuestion extends Omit<QuestionReference, 'optionIds'> {
  text: string;
  equation: string | null;
  topic: string;
  difficulty: string;
  options: { id: string; text: string }[];
  media: { url: string; alt: string }[];
  attribution: string;
}
export interface BankPage {
  items: BankQuestion[];
  nextCursor: string | null;
  total: number | null;
}
export interface QuestionSelection {
  ownerId: string;
  authorizationRevision: string;
  references: readonly QuestionReference[];
  requiresRevalidation: true;
}
export interface TeacherQuestionBankPort {
  readContext(): Observable<unknown>;
  readQuestions(
    contextRevision: string,
    filter: Readonly<BankFilter>,
    cursor: string | null,
  ): Observable<unknown>;
}
export const TEACHER_QUESTION_BANK_PORT = new InjectionToken<TeacherQuestionBankPort | null>(
  'Approved Teacher question catalogue adapter',
  { providedIn: 'root', factory: () => null },
);
export const QUESTION_MEDIA_ORIGINS = new InjectionToken<readonly string[]>(
  'Approved public question diagram origins',
  { providedIn: 'root', factory: () => [] },
);
export const emptyBankFilter = (): BankFilter => ({
  subject: '',
  paper: '',
  year: '',
  medium: '',
  syllabus: '',
  topic: '',
  difficulty: '',
});
const object = (v: unknown): Record<string, any> | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : null;
export const bankId = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(v);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim() && v.length <= 20000;
const list = (v: unknown): v is any[] => Array.isArray(v) && v.length <= 500;
const unique = (rows: { id: string }[]) => new Set(rows.map((v) => v.id)).size === rows.length;
export function bankContext(value: unknown, ownerId: string): BankContext | null {
  const v = object(value);
  if (
    !v ||
    v['ownerId'] !== ownerId ||
    !bankId(v['revision']) ||
    !['available', 'unavailable', 'denied', 'partial'].includes(v['state']) ||
    !list(v['subjects']) ||
    !list(v['papers']) ||
    !list(v['topics']) ||
    !list(v['difficulties']) ||
    typeof v['difficultySupported'] !== 'boolean'
  )
    return null;
  const labels = (rows: any[]) =>
    rows.every((r) => object(r) && bankId(r.id) && text(r.label)) && unique(rows);
  if (!labels(v['subjects']) || !labels(v['topics']) || !labels(v['difficulties'])) return null;
  const subjects = v['subjects'].map((s: any) => ({ id: s.id, label: s.label }));
  if (
    !v['papers'].every(
      (p: any) =>
        object(p) &&
        bankId(p.id) &&
        subjects.some((s: any) => s.id === p.subject) &&
        Number.isInteger(p.year) &&
        p.year > 0 &&
        ['en', 'ta', 'si'].includes(p.medium) &&
        bankId(p.syllabus) &&
        text(p.label) &&
        text(p.attribution) &&
        bankId(p.rightsRevision) &&
        p.rightsApproved === true &&
        p.active === true,
    ) ||
    !unique(v['papers']) ||
    !v['topics'].every((t: any) => subjects.some((s: any) => s.id === t.subject))
  )
    return null;
  return {
    ownerId,
    revision: v['revision'],
    state: v['state'],
    subjects,
    papers: v['papers'].map((p: any) => ({
      id: p.id,
      subject: p.subject,
      year: p.year,
      medium: p.medium,
      syllabus: p.syllabus,
      label: p.label,
      attribution: p.attribution,
      rightsRevision: p.rightsRevision,
    })),
    topics: v['topics'].map((t: any) => ({ id: t.id, subject: t.subject, label: t.label })),
    difficulties: v['difficultySupported']
      ? v['difficulties'].map((d: any) => ({ id: d.id, label: d.label }))
      : [],
    difficultySupported: v['difficultySupported'],
  };
}
export function validBankFilter(f: BankFilter, c: BankContext): boolean {
  return (
    c.subjects.some((s) => s.id === f.subject) &&
    c.papers.some(
      (p) =>
        p.subject === f.subject &&
        p.medium === f.medium &&
        (!f.paper || p.id === f.paper) &&
        (!f.year || String(p.year) === f.year) &&
        (!f.syllabus || p.syllabus === f.syllabus),
    ) &&
    (!f.topic || c.topics.some((t) => t.id === f.topic && t.subject === f.subject)) &&
    (!f.difficulty || (c.difficultySupported && c.difficulties.some((d) => d.id === f.difficulty)))
  );
}
export function bankPage(
  value: unknown,
  context: BankContext,
  filter: BankFilter,
  origins: readonly string[],
): BankPage | null {
  const v = object(value);
  if (
    !v ||
    v['ownerId'] !== context.ownerId ||
    v['contextRevision'] !== context.revision ||
    !list(v['items']) ||
    !(v['nextCursor'] === null || bankId(v['nextCursor'])) ||
    !(v['total'] === null || (Number.isSafeInteger(v['total']) && v['total'] >= v['items'].length))
  )
    return null;
  const items: BankQuestion[] = [];
  for (const raw of v['items']) {
    const q = object(raw),
      p = context.papers.find((p) => p.id === q?.['sourcePaperId']);
    if (
      !q ||
      !p ||
      !['canonicalId', 'questionVersion', 'translationVersion', 'eligibilityRevision'].every((k) =>
        bankId(q[k]),
      ) ||
      q['eligible'] !== true ||
      q['canonicalApproved'] !== true ||
      q['translationApproved'] !== true ||
      q['answerKeyApproved'] !== true ||
      q['active'] !== true ||
      q['rightsRevision'] !== p.rightsRevision ||
      q['subject'] !== filter.subject ||
      q['subject'] !== p.subject ||
      q['medium'] !== filter.medium ||
      q['medium'] !== p.medium ||
      q['syllabus'] !== p.syllabus ||
      (filter.paper && p.id !== filter.paper) ||
      (filter.year && String(p.year) !== filter.year) ||
      (filter.syllabus && p.syllabus !== filter.syllabus) ||
      !text(q['text']) ||
      !(q['equation'] === null || (text(q['equation']) && q['equation'].length <= 2000)) ||
      !(
        q['topic'] === '' ||
        context.topics.some((t) => t.id === q['topic'] && t.subject === p.subject)
      ) ||
      (filter.topic && q['topic'] !== filter.topic) ||
      !(
        q['difficulty'] === '' ||
        (context.difficultySupported && context.difficulties.some((d) => d.id === q['difficulty']))
      ) ||
      (filter.difficulty && q['difficulty'] !== filter.difficulty) ||
      !list(q['options']) ||
      q['options'].length < 2 ||
      !q['options'].every((o: any) => object(o) && bankId(o.id) && text(o.text)) ||
      !unique(q['options']) ||
      !list(q['media']) ||
      !q['media'].every(
        (m: any) =>
          object(m) && demoDestination(m.url, origins) && !new URL(m.url).search && text(m.alt),
      ) ||
      !text(q['attribution'])
    )
      return null;
    // Explicit allowlist: answer values, explanation, provider secrets and hidden flags never enter view models.
    items.push({
      canonicalId: q['canonicalId'],
      questionVersion: q['questionVersion'],
      translationVersion: q['translationVersion'],
      sourcePaperId: p.id,
      rightsRevision: p.rightsRevision,
      eligibilityRevision: q['eligibilityRevision'],
      subject: p.subject,
      medium: p.medium,
      syllabus: p.syllabus,
      text: q['text'],
      equation: q['equation'],
      topic: q['topic'],
      difficulty: q['difficulty'],
      attribution: q['attribution'],
      options: q['options'].map((o: any) => ({ id: o.id, text: o.text })),
      media: q['media'].map((m: any) => ({ url: m.url, alt: m.alt })),
    });
  }
  if (new Set(items.map((q) => q.canonicalId)).size !== items.length) return null;
  return { items, nextCursor: v['nextCursor'], total: v['total'] };
}
export function questionReference(q: BankQuestion): QuestionReference {
  return Object.freeze({
    canonicalId: q.canonicalId,
    questionVersion: q.questionVersion,
    translationVersion: q.translationVersion,
    sourcePaperId: q.sourcePaperId,
    rightsRevision: q.rightsRevision,
    eligibilityRevision: q.eligibilityRevision,
    subject: q.subject,
    medium: q.medium,
    syllabus: q.syllabus,
    optionIds: Object.freeze(q.options.map((o) => o.id)),
  });
}
