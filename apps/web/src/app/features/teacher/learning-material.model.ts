import { InjectionToken, inject } from '@angular/core';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { attendanceTimestamp } from './attendance.model';
import { serverReference } from './class-change.model';
import type { DemoTransferEvent } from './demo-video.model';
export { demoDestination as materialDestination } from './demo-video.model';
/** Internal presentation/adapter vocabulary only. Production DTOs and policies remain unapproved. */
export interface MaterialContext {
  ownerId: string;
  revision: string;
  canManage: boolean;
  classes: {
    reference: string;
    classRevision: string;
    subject: string;
    media: string[];
    canCreate: boolean;
    visibility: { key: string; label: string }[];
  }[];
  policy: { revision: string; pdfAllowed: boolean; maxBytes: number | null } | null;
}
export interface MaterialVersion {
  reference: string;
  label: string;
  fileName: string;
  mime: 'application/pdf';
  size: number;
  createdAt: string;
  creatorLabel: string;
  scan: 'pending' | 'clean' | 'failed' | 'quarantined' | 'revoked' | 'unavailable';
  parentVersion: string | null;
}
export interface LearningMaterial {
  ownerId: string;
  reference: string;
  revision: string;
  classReference: string;
  title: string;
  subject: string;
  medium: string;
  type: 'pdf';
  visibilityKey: string;
  visibilityLabel: string;
  status: 'draft' | 'published' | 'archived' | 'withdrawn' | 'revoked' | 'quarantined';
  currentVersion: string | null;
  publishedVersion: string | null;
  versions: MaterialVersion[];
  permissions: { replace: boolean; publish: string[]; access: string[]; archive: boolean };
  archivePolicy: { reasonRequired: boolean; min: number; max: number } | null;
}
export interface MaterialInput {
  ownerId: string;
  classReference: string;
  classRevision: string;
  contextRevision: string;
  title: string;
  medium: string;
  type: 'pdf';
  visibilityKey: string;
  target: { reference: string; revision: string } | null;
}
export interface MaterialUploadGrant {
  ownerId: string;
  classReference: string;
  resourceReference: string;
  versionReference: string;
  baseRevision: string | null;
  operationReference: string;
  destination: string;
  expiresAt: number;
  platformUpload?: true;
}

export type MaterialTransferEvent = DemoTransferEvent | { kind: 'saved'; record: LearningMaterial };
export interface MaterialAccessGrant {
  ownerId: string;
  resourceReference: string;
  revision: string;
  versionReference: string;
  purpose: 'preview' | 'download';
  url: string;
  expiresAt: number;
}
export interface TeacherMaterialPort {
  context(): Observable<unknown>;
  list(cursor: string | null): Observable<unknown>;
  authorizeUpload(
    input: MaterialInput,
    file: { name: string; size: number; mime: 'application/pdf' },
  ): Observable<unknown>;
  /** Use approved storage transport or the authenticated platform upload route. */
  transfer(grant: MaterialUploadGrant, file: File, context: Pick<LearningMaterial, 'subject' | 'medium'>): Observable<MaterialTransferEvent>;
  completeUpload(operationReference: string): Observable<unknown>;
  publish(
    reference: string,
    revision: string,
    versionReference: string,
    visibilityKey: string,
  ): Observable<unknown>;
  archive(reference: string, revision: string, reason: string): Observable<unknown>;
  authorizeAccess(
    reference: string,
    revision: string,
    versionReference: string,
    purpose: 'preview' | 'download',
  ): Observable<unknown>;
  /** Approved protected delivery adapter, not a public URL fallback; copied-link enforcement is server-owned. */
  readAccess(grant: MaterialAccessGrant): Observable<Blob>;
}
export const TEACHER_MATERIAL_PORT = new InjectionToken<TeacherMaterialPort | null>(
  'Approved Teacher learning material adapter',
  { providedIn: 'root', factory: () => null },
);
export const MATERIAL_CONFIG = new InjectionToken<{
  uploadOrigins: readonly string[];
  accessOrigins: readonly string[];
  apiBaseUrl?: string;
}>('Approved learning material origins', {
  providedIn: 'root',
  factory: () => ({
    uploadOrigins: environment.materialUploadOrigins,
    accessOrigins: environment.materialAccessOrigins,
    apiBaseUrl: inject(APP_SETTINGS, { optional: true })?.apiBaseUrl?.replace(/\/$/, ''),
  }),
});
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
export function materialContext(value: unknown, owner: string): MaterialContext | null {
  const v = value as MaterialContext;
  if (
    !v ||
    v.ownerId !== owner ||
    !text(v.revision) ||
    typeof v.canManage !== 'boolean' ||
    !Array.isArray(v.classes)
  )
    return null;
  if (
    !v.classes.every(
      (c) =>
        c &&
        serverReference(c.reference) &&
        text(c.classRevision) &&
        text(c.subject) &&
        Array.isArray(c.media) &&
        c.media.length > 0 &&
        c.media.every((m) => ['Tamil', 'English', 'Sinhala'].includes(m)) &&
        typeof c.canCreate === 'boolean' &&
        Array.isArray(c.visibility) &&
        c.visibility.every((o) => o && text(o.key) && text(o.label)) &&
        new Set(c.visibility.map((o) => o.key)).size === c.visibility.length,
    ) ||
    new Set(v.classes.map((c) => c.reference)).size !== v.classes.length
  )
    return null;
  const p = v.policy;
  if (!(
    p === null ||
    (p &&
      text(p.revision) &&
      typeof p.pdfAllowed === 'boolean' &&
      (p.maxBytes === null || (Number.isSafeInteger(p.maxBytes) && p.maxBytes > 0)))
  ))
    return null;
  return {
    ownerId: owner,
    revision: v.revision,
    canManage: v.canManage,
    classes: v.classes.map((c) => ({
      reference: c.reference,
      classRevision: c.classRevision,
      subject: c.subject,
      media: [...c.media],
      canCreate: c.canCreate,
      visibility: c.visibility.map((o) => ({ key: o.key, label: o.label })),
    })),
    policy: p ? { revision: p.revision, pdfAllowed: p.pdfAllowed, maxBytes: p.maxBytes } : null,
  };
}
export function learningMaterial(value: unknown, owner: string): LearningMaterial | null {
  const v = value as LearningMaterial;
  if (
    !v ||
    v.ownerId !== owner ||
    ![v.reference, v.classReference].every(serverReference) ||
    ![v.revision, v.title, v.subject, v.medium, v.visibilityKey, v.visibilityLabel].every(text) ||
    !['Tamil', 'English', 'Sinhala'].includes(v.medium) ||
    v.type !== 'pdf' ||
    !['draft', 'published', 'archived', 'withdrawn', 'revoked', 'quarantined'].includes(v.status) ||
    !Array.isArray(v.versions)
  )
    return null;
  const versions: MaterialVersion[] = [];
  for (const r of v.versions) {
    if (
      !r ||
      !serverReference(r.reference) ||
      !text(r.label) ||
      !text(r.fileName) ||
      !/\.pdf$/i.test(r.fileName) ||
      r.mime !== 'application/pdf' ||
      !Number.isSafeInteger(r.size) ||
      r.size <= 0 ||
      !attendanceTimestamp(r.createdAt) ||
      !text(r.creatorLabel) ||
      !['pending', 'clean', 'failed', 'quarantined', 'revoked', 'unavailable'].includes(r.scan) ||
      !(r.parentVersion === null || serverReference(r.parentVersion))
    )
      return null;
    versions.push({
      reference: r.reference,
      label: r.label,
      fileName: r.fileName,
      mime: 'application/pdf',
      size: r.size,
      createdAt: r.createdAt,
      creatorLabel: r.creatorLabel,
      scan: r.scan,
      parentVersion: r.parentVersion,
    });
  }
  const ids = versions.map((r) => r.reference);
  if (
    new Set(ids).size !== ids.length ||
    ![v.currentVersion, v.publishedVersion].every((id) => id === null || ids.includes(id)) ||
    versions.some(
      (r) =>
        r.parentVersion !== null &&
        (!ids.includes(r.parentVersion) || r.parentVersion === r.reference),
    )
  )
    return null;
  for (const version of versions) {
    const seen = new Set<string>();
    let node: MaterialVersion | undefined = version;
    while (node) {
      if (seen.has(node.reference)) return null;
      seen.add(node.reference);
      node = versions.find((v) => v.reference === node!.parentVersion);
    }
  }
  const p = v.permissions;
  if (
    !p ||
    typeof p.replace !== 'boolean' ||
    typeof p.archive !== 'boolean' ||
    ![p.publish, p.access].every(
      (ids) =>
        Array.isArray(ids) &&
        ids.every((id) => versions.some((r) => r.reference === id)) &&
        new Set(ids).size === ids.length,
    )
  )
    return null;
  const a = v.archivePolicy;
  if (!(
    a === null ||
    (a &&
      typeof a.reasonRequired === 'boolean' &&
      Number.isSafeInteger(a.min) &&
      a.min >= 0 &&
      Number.isSafeInteger(a.max) &&
      a.max >= a.min &&
      (!a.reasonRequired || a.min > 0))
  ))
    return null;
  return {
    ownerId: owner,
    reference: v.reference,
    revision: v.revision,
    classReference: v.classReference,
    title: v.title,
    subject: v.subject,
    medium: v.medium,
    type: 'pdf',
    visibilityKey: v.visibilityKey,
    visibilityLabel: v.visibilityLabel,
    status: v.status,
    currentVersion: v.currentVersion,
    publishedVersion: v.publishedVersion,
    versions,
    permissions: {
      replace: p.replace,
      publish: [...p.publish],
      access: [...p.access],
      archive: p.archive,
    },
    archivePolicy: a ? { reasonRequired: a.reasonRequired, min: a.min, max: a.max } : null,
  };
}
export function pdfScreen(bytes: Uint8Array): string {
  const text = new TextDecoder('latin1').decode(bytes);
  if (!text.startsWith('%PDF-') || !text.slice(-1024).includes('%%EOF'))
    return 'This PDF is empty, damaged or has an invalid signature.';
  // Conservative preliminary screening, consistent with T05. Canvas rendering never activates actions.
  if (
    /\/(?:JavaScript|JS|OpenAction|AA|Launch|EmbeddedFile|RichMedia|XFA)\b/i.test(text) ||
    /#(?:[0-9a-f]{2})/i.test(text)
  )
    return 'Active or embedded PDF content is not supported for preview.';
  return '';
}
export const distributable = (r: LearningMaterial) =>
  !['archived', 'withdrawn', 'revoked', 'quarantined'].includes(r.status);
/** Preserve immutable provenance; a rescan can change scan status, not the historical file identity. */
export const preservesVersions = (before: LearningMaterial, after: LearningMaterial) =>
  before.versions.every((old) =>
    after.versions.some(
      (n) =>
        n.reference === old.reference &&
        n.label === old.label &&
        n.fileName === old.fileName &&
        n.size === old.size &&
        n.mime === old.mime &&
        n.createdAt === old.createdAt &&
        n.creatorLabel === old.creatorLabel &&
        n.parentVersion === old.parentVersion,
    ),
  );
