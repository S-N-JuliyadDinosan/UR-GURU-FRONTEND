import { InjectionToken, inject } from '@angular/core';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { attendanceTimestamp } from './attendance.model';
import { serverReference } from './class-change.model';
/** Internal adapter vocabulary only; no deployed DTO, endpoint, media quota or SLA asserted. */
export interface DemoPolicy {
  version: string;
  types: { extension: string; mime: string }[];
  maxBytes: number | null;
  minSeconds: number | null;
  maxSeconds: number | null;
}
export interface DemoContext {
  ownerId: string;
  version: string;
  classes: {
    reference: string;
    classVersion: string;
    subject: string;
    media: string[];
    canCreate: boolean;
  }[];
  policy: DemoPolicy | null;
  rights: { version: string; text: string } | null;
}
export interface DemoRecord {
  ownerId: string;
  reference: string;
  version: string;
  classReference: string;
  title: string;
  subject: string;
  medium: string;
  mediaReference: string;
  durationSeconds: number | null;
  processing: 'queued' | 'processing' | 'ready' | 'failed';
  review: 'draft' | 'pending' | 'changes-requested' | 'rejected' | 'approved';
  publication: 'unpublished' | 'published' | 'withdrawn';
  active: boolean;
  creatorLabel: string;
  submittedAt: string | null;
  feedback: string | null;
  reviewedAt: string | null;
  auditReference: string | null;
  permissions: {
    submit: boolean;
    resubmit: boolean;
    replace: boolean;
    playback: boolean;
    editable: ('title' | 'medium')[];
  };
}
export interface DemoInput {
  ownerId: string;
  classReference: string;
  classVersion: string;
  contextVersion: string;
  title: string;
  medium: string;
  rightsVersion: string;
  rightsAccepted: true;
  target: { reference: string; version: string } | null;
}
export interface DemoUploadGrant {
  ownerId: string;
  classReference: string;
  targetVersion: string | null;
  demoReference: string;
  mediaReference: string;
  operationReference: string;
  destination: string;
  expiresAt: number;
}
export type DemoTransferEvent =
  { kind: 'progress'; loaded: number; total: number | null } | { kind: 'transferred' };
export interface DemoVideoPort {
  readContext(): Observable<unknown>;
  list(cursor: string | null): Observable<unknown>;
  authorizeUpload(
    input: DemoInput,
    file: { name: string; type: string; size: number; durationSeconds: number },
  ): Observable<unknown>;
  /** Use approved storage transport or the authenticated platform upload route. Unsubscription must abort transfer. */
  transfer(grant: DemoUploadGrant, file: File): Observable<DemoTransferEvent>;
  completeUpload(operationReference: string, context: Pick<DemoRecord, 'subject' | 'medium'>): Observable<unknown>;
  submitReview(
    reference: string,
    version: string,
    rights: { version: string; accepted: true },
    resubmit: boolean,
  ): Observable<unknown>;
  update(
    reference: string,
    version: string,
    changes: { title?: string; medium?: string },
    rights: { version: string; accepted: true },
  ): Observable<unknown>;
  playback(reference: string, version: string): Observable<unknown>;
}
export const TEACHER_DEMO_PORT = new InjectionToken<DemoVideoPort | null>(
  'Approved Teacher demo video adapter',
  { providedIn: 'root', factory: () => null },
);
export const DEMO_CONFIG = new InjectionToken<{
  uploadOrigins: readonly string[];
  playbackOrigins: readonly string[];
  apiBaseUrl?: string;
}>('Approved demo media origins', {
  providedIn: 'root',
  factory: () => ({
    uploadOrigins: environment.demoUploadOrigins,
    playbackOrigins: environment.demoPlaybackOrigins,
    apiBaseUrl: inject(APP_SETTINGS, { optional: true })?.apiBaseUrl?.replace(/\/$/, ''),
  }),
});
export const DEMO_MEDIA = new InjectionToken<{
  create(file: File): string;
  revoke(url: string): void;
  supports(type: string): boolean;
}>('Native demo preview', {
  providedIn: 'root',
  factory: () => ({
    create: (file) => URL.createObjectURL(file),
    revoke: (url) => URL.revokeObjectURL(url),
    supports: (type) => !!document.createElement('video').canPlayType(type),
  }),
});
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
export function demoDestination(value: unknown, origins: readonly string[]): value is string {
  if (!text(value)) return false;
  try {
    const u = new URL(value);
    return (
      u.protocol === 'https:' && !u.username && !u.password && !u.hash && origins.includes(u.origin)
    );
  } catch {
    return false;
  }
}
export function demoContext(value: unknown, owner: string): DemoContext | null {
  const v = value as DemoContext;
  if (!v || v.ownerId !== owner || !text(v.version) || !Array.isArray(v.classes)) return null;
  if (
    !v.classes.every(
      (c) =>
        c &&
        serverReference(c.reference) &&
        text(c.classVersion) &&
        text(c.subject) &&
        Array.isArray(c.media) &&
        c.media.length > 0 &&
        c.media.every((m) => ['Tamil', 'English', 'Sinhala'].includes(m)) &&
        new Set(c.media).size === c.media.length &&
        typeof c.canCreate === 'boolean',
    ) ||
    new Set(v.classes.map((c) => c.reference)).size !== v.classes.length
  )
    return null;
  const p = v.policy;
  const nullable = (n: unknown) =>
    n === null || (typeof n === 'number' && Number.isFinite(n) && n > 0);
  if (!(
    p === null ||
    (p &&
      text(p.version) &&
      Array.isArray(p.types) &&
      p.types.length > 0 &&
      p.types.every(
        (t) => t && /^\.[a-z0-9]+$/i.test(t.extension) && /^video\/[a-z0-9.+-]+$/i.test(t.mime),
      ) &&
      nullable(p.maxBytes) &&
      nullable(p.minSeconds) &&
      nullable(p.maxSeconds) &&
      !(p.minSeconds !== null && p.maxSeconds !== null && p.minSeconds > p.maxSeconds))
  ))
    return null;
  if (!(v.rights === null || (v.rights && text(v.rights.version) && text(v.rights.text))))
    return null;
  return {
    ownerId: owner,
    version: v.version,
    classes: v.classes.map((c) => ({
      reference: c.reference,
      classVersion: c.classVersion,
      subject: c.subject,
      media: [...c.media],
      canCreate: c.canCreate,
    })),
    policy: p
      ? {
          version: p.version,
          types: p.types.map((t) => ({ extension: t.extension, mime: t.mime })),
          maxBytes: p.maxBytes,
          minSeconds: p.minSeconds,
          maxSeconds: p.maxSeconds,
        }
      : null,
    rights: v.rights ? { version: v.rights.version, text: v.rights.text } : null,
  };
}
export function demoRecord(value: unknown, owner: string): DemoRecord | null {
  const v = value as DemoRecord;
  if (
    !v ||
    v.ownerId !== owner ||
    ![v.reference, v.classReference, v.mediaReference].every(serverReference) ||
    ![v.version, v.title, v.subject, v.medium, v.creatorLabel].every(text) ||
    !['Tamil', 'English', 'Sinhala'].includes(v.medium) ||
    !(
      v.durationSeconds === null ||
      (typeof v.durationSeconds === 'number' &&
        Number.isFinite(v.durationSeconds) &&
        v.durationSeconds > 0)
    ) ||
    !['queued', 'processing', 'ready', 'failed'].includes(v.processing) ||
    !['draft', 'pending', 'changes-requested', 'rejected', 'approved'].includes(v.review) ||
    !['unpublished', 'published', 'withdrawn'].includes(v.publication) ||
    typeof v.active !== 'boolean'
  )
    return null;
  if (
    !(v.submittedAt === null || attendanceTimestamp(v.submittedAt)) ||
    !(v.reviewedAt === null || attendanceTimestamp(v.reviewedAt)) ||
    !(v.feedback === null || text(v.feedback)) ||
    !(v.auditReference === null || text(v.auditReference))
  )
    return null;
  const p = v.permissions;
  if (
    !p ||
    !['submit', 'resubmit', 'replace', 'playback'].every(
      (k) => typeof (p as unknown as Record<string, unknown>)[k] === 'boolean',
    ) ||
    !Array.isArray(p.editable) ||
    !p.editable.every((k) => ['title', 'medium'].includes(k)) ||
    new Set(p.editable).size !== p.editable.length
  )
    return null;
  return {
    ownerId: owner,
    reference: v.reference,
    version: v.version,
    classReference: v.classReference,
    title: v.title,
    subject: v.subject,
    medium: v.medium,
    mediaReference: v.mediaReference,
    durationSeconds: v.durationSeconds,
    processing: v.processing,
    review: v.review,
    publication: v.publication,
    active: v.active,
    creatorLabel: v.creatorLabel,
    submittedAt: v.submittedAt,
    feedback: v.feedback,
    reviewedAt: v.reviewedAt,
    auditReference: v.auditReference,
    permissions: {
      submit: p.submit,
      resubmit: p.resubmit,
      replace: p.replace,
      playback: p.playback,
      editable: [...p.editable],
    },
  };
}
export function videoPolicyError(
  file: File,
  duration: number | null,
  policy: DemoPolicy | null,
): string {
  if (!file.size || !file.type.startsWith('video/')) return 'Choose a non-empty video file.';
  if (!policy) return 'Production video policy is unavailable. Local preview only.';
  if (
    !policy.types.some(
      (t) => file.name.toLowerCase().endsWith(t.extension.toLowerCase()) && file.type === t.mime,
    )
  )
    return 'Video type or extension is not permitted by the approved policy.';
  if (policy.maxBytes !== null && file.size > policy.maxBytes)
    return 'Video exceeds the approved size limit.';
  if (duration === null || !Number.isFinite(duration) || duration <= 0)
    return 'Wait for valid video duration before uploading.';
  if (
    (policy.minSeconds !== null && duration < policy.minSeconds) ||
    (policy.maxSeconds !== null && duration > policy.maxSeconds)
  )
    return 'Video duration does not meet the approved policy.';
  return '';
}
export const demoVisible = (r: DemoRecord) =>
  r.processing === 'ready' && r.review === 'approved' && r.publication === 'published' && r.active;
