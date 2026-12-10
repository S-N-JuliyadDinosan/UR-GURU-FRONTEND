import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { documentTypes, DocumentType } from './identity-document.model';
export type ApplicationState =
  'draft' | 'pending' | 'needs-information' | 'approved' | 'rejected' | 'suspended';
export const applicationStates: readonly ApplicationState[] = [
  'draft',
  'pending',
  'needs-information',
  'approved',
  'rejected',
  'suspended',
];
export const profileFields = [
  'name',
  'mobile',
  'address',
  'district',
  'bio',
  'qualification',
  'occupation',
  'grades',
  'subjects',
  'medium',
  'experience',
] as const;
export type ProfileField = (typeof profileFields)[number];
/** Internal normalized presentation contract. These names are NOT backend DTO/status values. */
export interface EvidenceReceipt {
  category: DocumentType;
  reference: string;
  ownerId: string;
  applicationReference: string;
  review: 'uploaded' | 'pending' | 'accepted' | 'rejected';
}
export interface ApplicationSnapshot {
  ownerId: string;
  state: ApplicationState;
  reference: string;
  version: string;
  submittedAt?: string;
  teacherMessage?: string;
  requiredDocuments: DocumentType[];
  requestedDocuments: DocumentType[];
  correctionsComplete: boolean;
  requiredFields: ProfileField[];
  evidence: EvidenceReceipt[];
  declarationsSatisfied: boolean;
  canSubmit: boolean;
  canCorrect: boolean;
  canResubmit: boolean;
  publicationEligible: boolean;
  savedApplication?: {
    occupation: string;
    experienceYears: number;
    experienceAdditionalMonths: number;
    medium: string;
    subjectIds: string[];
    subjectNames: string[];
  };
}
export interface ApplicationDraftInput {
  name: string;
  email: string;
  mobile: string;
  address: string;
  district: string;
  bio: string;
  qualification: string;
  occupation: string;
  stream: string;
  primaryMedium: string;
  grades: string[];
  subjects: string[];
  medium: string[];
  experience: string;
  additionalMonths?: string;
  savedSubjectIds?: string[];
  evidence: EvidenceReceipt[];
}
/** Future approved adapter must use authenticated current-account APIs, map statuses and whitelist public feedback. */
export interface TeacherApplicationPort {
  readCurrent(): Observable<unknown>;
  submitCurrent(draft: ApplicationDraftInput): Observable<unknown>;
  resubmitCurrent(
    revision: { reference: string; version: string },
    draft: ApplicationDraftInput,
  ): Observable<unknown>;
}
export const TEACHER_APPLICATION_PORT = new InjectionToken<TeacherApplicationPort | null>(
  'Approved teacher application adapter',
  { providedIn: 'root', factory: () => null },
);
export function applicationSnapshot(value: unknown, ownerId: string): ApplicationSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>,
    text = (value: unknown): value is string => typeof value === 'string';
  if (
    row['ownerId'] !== ownerId ||
    !applicationStates.includes(row['state'] as ApplicationState) ||
    !text(row['reference']) ||
    !text(row['version'])
  )
    return null;
  if (row['state'] !== 'draft' && (!row['reference'].trim() || !row['version'].trim())) return null;
  for (const key of [
    'correctionsComplete',
    'declarationsSatisfied',
    'canSubmit',
    'canCorrect',
    'canResubmit',
    'publicationEligible',
  ])
    if (typeof row[key] !== 'boolean') return null;
  const categories = (value: unknown): value is DocumentType[] =>
    Array.isArray(value) && value.every((item) => documentTypes.some((type) => type === item));
  if (
    !categories(row['requiredDocuments']) ||
    !categories(row['requestedDocuments']) ||
    !Array.isArray(row['requiredFields']) ||
    !row['requiredFields'].every((field) => profileFields.some((name) => name === field)) ||
    !Array.isArray(row['evidence'])
  )
    return null;
  const evidence: EvidenceReceipt[] = [];
  const refs = new Set<string>();
  for (const item of row['evidence']) {
    if (
      !item ||
      typeof item !== 'object' ||
      !documentTypes.some((type) => type === item.category) ||
      !text(item.reference) ||
      !item.reference.trim() ||
      refs.has(item.reference) ||
      item.ownerId !== ownerId ||
      item.applicationReference !== row['reference'] ||
      !['uploaded', 'pending', 'accepted', 'rejected'].includes(item.review)
    )
      return null;
    refs.add(item.reference);
    evidence.push({
      category: item.category,
      reference: item.reference,
      ownerId,
      applicationReference: item.applicationReference,
      review: item.review,
    });
  }
  if (
    row['submittedAt'] !== undefined &&
    (!text(row['submittedAt']) || !Number.isFinite(Date.parse(row['submittedAt'])))
  )
    return null;
  if (row['teacherMessage'] !== undefined && !text(row['teacherMessage'])) return null;
  if (row['savedApplication'] !== undefined) {
    const saved = row['savedApplication'];
    if (!saved || typeof saved !== 'object') return null;
    const details = saved as Record<string, unknown>;
    if (!text(details['occupation']) || !text(details['medium']) ||
        !Number.isInteger(details['experienceYears']) ||
        !Number.isInteger(details['experienceAdditionalMonths']) ||
        !Array.isArray(details['subjectIds']) || !details['subjectIds'].every(text) ||
        !Array.isArray(details['subjectNames']) || !details['subjectNames'].every(text) ||
        details['subjectIds'].length !== details['subjectNames'].length) return null;
  }
  return {
    ownerId,
    state: row['state'] as ApplicationState,
    reference: row['reference'],
    version: row['version'],
    requiredDocuments: [...row['requiredDocuments']],
    requestedDocuments: [...row['requestedDocuments']],
    correctionsComplete: row['correctionsComplete'] as boolean,
    requiredFields: [...row['requiredFields']] as ProfileField[],
    evidence,
    declarationsSatisfied: row['declarationsSatisfied'] as boolean,
    canSubmit: row['canSubmit'] as boolean,
    canCorrect: row['canCorrect'] as boolean,
    canResubmit: row['canResubmit'] as boolean,
    publicationEligible: row['publicationEligible'] as boolean,
    ...(row['savedApplication'] ? { savedApplication: row['savedApplication'] as ApplicationSnapshot['savedApplication'] } : {}),
    ...(row['submittedAt'] ? { submittedAt: row['submittedAt'] as string } : {}),
    ...(row['teacherMessage'] ? { teacherMessage: row['teacherMessage'] as string } : {}),
  };
}
