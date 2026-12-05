import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
/** Internal Teacher presentation boundaries. Not approved deployed DTOs, URLs or wire enums. */
export const supportKinds = ['support', 'complaint', 'safety', 'privacy'] as const;
export type SupportKind = (typeof supportKinds)[number];
export type HistoryKind = Exclude<SupportKind, 'privacy'>;
export type SupportLabels = Record<'en' | 'ta' | 'si', string | null>;
export interface SupportLimit {
  minimum: number;
  maximum: number;
  unit: 'unicode-codepoints';
}
export interface SupportChannel {
  create: boolean;
  read: boolean;
  pagination: boolean;
  titleRequired: boolean;
  titleLimit: SupportLimit | null;
  descriptionLimit: SupportLimit | null;
  categories: {
    key: string;
    labels: SupportLabels;
    purpose: 'access' | 'correction' | 'deletion-review' | null;
  }[];
  references: { id: string; labels: SupportLabels }[];
}
export interface SupportContext {
  ownerId: string;
  authorized: true;
  revision: string;
  channels: Record<SupportKind, SupportChannel | null>;
  privacyNotice: SupportLabels | null;
  safetyAlternative: { approved: true; labels: SupportLabels } | null;
}
export type CaseStatus =
  'submitted' | 'under-review' | 'awaiting-information' | 'resolved' | 'closed' | 'unknown';
export interface SupportResponse {
  text: string;
  createdAt: string;
}
export interface SupportCase {
  ownerId: string;
  kind: HistoryKind;
  id: string;
  version: string;
  reference: string;
  categoryKey: string;
  subject: string | null;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  details: { description: string; responses: SupportResponse[]; resolution: string | null } | null;
  detailAllowed: boolean;
}
export interface SupportPage {
  ownerId: string;
  authorized: true;
  contextRevision: string;
  kind: HistoryKind;
  cursor: string | null;
  revision: string;
  items: SupportCase[];
  total: number | null;
  next: string | null;
}
export interface SafetyDetail {
  ownerId: string;
  authorized: true;
  contextRevision: string;
  id: string;
  requestedVersion: string;
  version: string;
  reference: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  updates: SupportResponse[];
}
export interface SupportDraft {
  categoryKey: string;
  title: string;
  description: string;
  referenceId: string | null;
}
export interface SupportInput extends SupportDraft {
  kind: SupportKind;
  contextRevision: string;
}
export interface SupportReceipt {
  kind: SupportKind;
  operationId: string;
  outcome: 'accepted' | 'not-applied' | 'unknown';
  reference: string | null;
  createdAt: string | null;
}
export interface TeacherSupportPort {
  readContext(): Observable<unknown>;
  readOwn?(kind: HistoryKind, contextRevision: string, cursor: string | null): Observable<unknown>;
  readSafety?(id: string, version: string, contextRevision: string): Observable<unknown>;
  submit?(input: Readonly<SupportInput>, operationId: string): Observable<unknown>;
  /** An approved read/idempotency mechanism, never a guessed history match or mutation replay. */
  reconcile?(kind: SupportKind, operationId: string, contextRevision: string): Observable<unknown>;
}
export const TEACHER_SUPPORT_PORT = new InjectionToken<TeacherSupportPort | null>(
  'TEACHER_SUPPORT_PORT',
  { providedIn: 'root', factory: () => null },
);
export const emptySupportDraft = (): SupportDraft => ({
  categoryKey: '',
  title: '',
  description: '',
  referenceId: null,
});
export const supportObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
export const supportText = (v: unknown): v is string =>
  typeof v === 'string' && !!v.trim() && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
export const supportId = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(v);
export const supportInstant = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v.slice(0, 10) + 'T00:00:00Z').toISOString().slice(0, 10) === v.slice(0, 10);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const cursor = (v: unknown): v is string | null =>
  v === null ||
  (typeof v === 'string' && !!v.trim() && v.length <= 500 && !/[\u0000-\u001f\u007f]/.test(v));
function labels(v: unknown): SupportLabels | null {
  if (!supportObject(v)) return null;
  const result = {} as SupportLabels;
  for (const l of ['en', 'ta', 'si'] as const) {
    if (v[l] !== null && !supportText(v[l])) return null;
    result[l] = v[l] as string | null;
  }
  return Object.values(result).some(Boolean) ? result : null;
}
function limit(v: unknown): SupportLimit | null {
  return supportObject(v) &&
    count(v['minimum']) &&
    count(v['maximum']) &&
    v['maximum'] >= Math.max(1, v['minimum']) &&
    v['unit'] === 'unicode-codepoints'
    ? { minimum: v['minimum'], maximum: v['maximum'], unit: 'unicode-codepoints' }
    : null;
}
export function supportLength(v: unknown, l: SupportLimit | null): boolean {
  return (
    !!l && supportText(v) && Array.from(v).length >= l.minimum && Array.from(v).length <= l.maximum
  );
}
export function supportContext(v: unknown, owner: string): SupportContext | null {
  if (
    !supportObject(v) ||
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    !supportText(v['revision']) ||
    !supportObject(v['channels'])
  )
    return null;
  const channels = {} as SupportContext['channels'];
  for (const kind of supportKinds) {
    const raw = v['channels'][kind];
    if (raw === null) {
      channels[kind] = null;
      continue;
    }
    if (
      !supportObject(raw) ||
      !['create', 'read', 'pagination', 'titleRequired'].every(
        (k) => typeof raw[k] === 'boolean',
      ) ||
      !Array.isArray(raw['categories']) ||
      !Array.isArray(raw['references'])
    )
      return null;
    if (kind === 'privacy' && (raw['read'] || raw['pagination'])) return null;
    const titleLimit = raw['titleLimit'] === null ? null : limit(raw['titleLimit']),
      descriptionLimit = raw['descriptionLimit'] === null ? null : limit(raw['descriptionLimit']);
    if (
      (raw['titleLimit'] !== null && !titleLimit) ||
      (raw['descriptionLimit'] !== null && !descriptionLimit)
    )
      return null;
    const categories: SupportChannel['categories'] = [],
      references: SupportChannel['references'] = [];
    for (const cat of raw['categories']) {
      if (!supportObject(cat) || !supportId(cat['key'])) return null;
      const lang = labels(cat['labels']);
      if (!lang) return null;
      if (
        kind === 'privacy'
          ? !['access', 'correction', 'deletion-review'].includes(String(cat['purpose']))
          : cat['purpose'] !== null
      )
        return null;
      categories.push({
        key: cat['key'],
        labels: lang,
        purpose: cat['purpose'] as SupportChannel['categories'][number]['purpose'],
      });
    }
    for (const ref of raw['references']) {
      if (!supportObject(ref) || !supportId(ref['id'])) return null;
      const lang = labels(ref['labels']);
      if (!lang) return null;
      references.push({ id: ref['id'], labels: lang });
    }
    if (
      new Set(categories.map((c) => c.key)).size !== categories.length ||
      new Set(references.map((r) => r.id)).size !== references.length
    )
      return null;
    channels[kind] = {
      create: raw['create'] as boolean,
      read: raw['read'] as boolean,
      pagination: raw['pagination'] as boolean,
      titleRequired: raw['titleRequired'] as boolean,
      titleLimit,
      descriptionLimit,
      categories,
      references,
    };
  }
  const privacyNotice = v['privacyNotice'] === null ? null : labels(v['privacyNotice']);
  if (v['privacyNotice'] !== null && !privacyNotice) return null;
  let safetyAlternative: SupportContext['safetyAlternative'] = null;
  if (v['safetyAlternative'] !== null) {
    const a = v['safetyAlternative'];
    if (!supportObject(a) || a['approved'] !== true) return null;
    const lang = labels(a['labels']);
    if (!lang) return null;
    safetyAlternative = { approved: true, labels: lang };
  }
  return {
    ownerId: owner,
    authorized: true,
    revision: v['revision'],
    channels,
    privacyNotice,
    safetyAlternative,
  };
}
function status(v: Record<string, unknown>): CaseStatus {
  return v['statusConfirmed'] === true &&
    ['submitted', 'under-review', 'awaiting-information', 'resolved', 'closed'].includes(
      String(v['status']),
    )
    ? (v['status'] as CaseStatus)
    : 'unknown';
}
function responses(v: unknown): SupportResponse[] | null {
  if (!Array.isArray(v)) return null;
  const result: SupportResponse[] = [];
  for (const item of v) {
    if (
      !supportObject(item) ||
      item['requesterVisible'] !== true ||
      item['redacted'] !== true ||
      !supportText(item['text']) ||
      !supportInstant(item['createdAt'])
    )
      return null;
    result.push({ text: item['text'], createdAt: item['createdAt'] });
  }
  return result;
}
export function supportCase(v: unknown, c: SupportContext, kind: HistoryKind): SupportCase | null {
  if (
    !supportObject(v) ||
    v['ownerId'] !== c.ownerId ||
    v['kind'] !== kind ||
    !supportId(v['id']) ||
    !supportText(v['version']) ||
    !supportText(v['reference']) ||
    !supportId(v['categoryKey']) ||
    !supportInstant(v['createdAt']) ||
    !supportInstant(v['updatedAt']) ||
    Date.parse(v['updatedAt']) < Date.parse(v['createdAt']) ||
    typeof v['detailAllowed'] !== 'boolean' ||
    !c.channels[kind]?.read
  )
    return null;
  let subject: string | null = null,
    details: SupportCase['details'] = null;
  // Safeguarding list deliberately cannot contain descriptions, evidence or participant identities.
  if (kind !== 'safety') {
    if (!supportText(v['subject'])) return null;
    subject = v['subject'];
    if (v['detailAllowed'] === true) {
      const d = v['details'];
      if (!supportObject(d) || d['requesterVisible'] !== true || !supportText(d['description']))
        return null;
      const reply = responses(d['responses']);
      if (!reply || !(d['resolution'] === null || supportText(d['resolution']))) return null;
      details = {
        description: d['description'],
        responses: reply,
        resolution: d['resolution'] as string | null,
      };
    }
  }
  return {
    ownerId: c.ownerId,
    kind,
    id: v['id'],
    version: v['version'],
    reference: v['reference'],
    categoryKey: v['categoryKey'],
    subject,
    status: status(v),
    createdAt: v['createdAt'],
    updatedAt: v['updatedAt'],
    details,
    detailAllowed: v['detailAllowed'],
  };
}
export function supportPage(
  v: unknown,
  c: SupportContext,
  kind: HistoryKind,
  pageCursor: string | null,
): SupportPage | null {
  if (
    !supportObject(v) ||
    v['ownerId'] !== c.ownerId ||
    v['authorized'] !== true ||
    v['contextRevision'] !== c.revision ||
    v['kind'] !== kind ||
    v['cursor'] !== pageCursor ||
    !supportText(v['revision']) ||
    !Array.isArray(v['items']) ||
    v['items'].length > 200 ||
    !(v['total'] === null || count(v['total'])) ||
    !cursor(v['next']) ||
    (v['next'] !== null && v['next'] === pageCursor)
  )
    return null;
  const rows = v['items'].map((row) => supportCase(row, c, kind));
  if (rows.some((r) => !r)) return null;
  const items = rows as SupportCase[];
  if (
    new Set(items.map((r) => r.id)).size !== items.length ||
    (v['total'] !== null && Number(v['total']) < items.length) ||
    (v['next'] !== null && !items.length) ||
    !items.every(
      (row, i) =>
        !i ||
        Date.parse(row.updatedAt) < Date.parse(items[i - 1].updatedAt) ||
        (row.updatedAt === items[i - 1].updatedAt && row.id >= items[i - 1].id),
    )
  )
    return null;
  return {
    ownerId: c.ownerId,
    authorized: true,
    contextRevision: c.revision,
    kind,
    cursor: pageCursor,
    revision: v['revision'],
    items,
    total: v['total'] as number | null,
    next: v['next'] as string | null,
  };
}
export function safetyDetail(
  v: unknown,
  c: SupportContext,
  selected: SupportCase,
): SafetyDetail | null {
  if (
    selected.kind !== 'safety' ||
    !selected.detailAllowed ||
    !supportObject(v) ||
    v['ownerId'] !== c.ownerId ||
    v['authorized'] !== true ||
    v['contextRevision'] !== c.revision ||
    v['id'] !== selected.id ||
    v['requestedVersion'] !== selected.version ||
    !supportText(v['version']) ||
    !supportText(v['reference']) ||
    !supportInstant(v['createdAt']) ||
    !supportInstant(v['updatedAt']) ||
    Date.parse(v['updatedAt']) < Date.parse(v['createdAt'])
  )
    return null;
  const updates = responses(v['updates']);
  if (!updates) return null;
  return {
    ownerId: c.ownerId,
    authorized: true,
    contextRevision: c.revision,
    id: selected.id,
    requestedVersion: selected.version,
    version: v['version'],
    reference: v['reference'],
    status: status(v),
    createdAt: v['createdAt'],
    updatedAt: v['updatedAt'],
    updates,
  };
}
export function validSupportInput(v: SupportInput, c: SupportContext): boolean {
  const channel = c.channels[v.kind];
  return (
    v.contextRevision === c.revision &&
    !!channel?.create &&
    channel.categories.some((cat) => cat.key === v.categoryKey) &&
    (channel.titleRequired ? supportLength(v.title, channel.titleLimit) : v.title === '') &&
    supportLength(v.description, channel.descriptionLimit) &&
    (v.referenceId === null || channel.references.some((r) => r.id === v.referenceId)) &&
    (v.kind !== 'privacy' || !!c.privacyNotice)
  );
}
export function supportReceipt(
  v: unknown,
  c: SupportContext,
  input: SupportInput,
  operationId: string,
): SupportReceipt | null {
  if (
    !supportObject(v) ||
    v['ownerId'] !== c.ownerId ||
    v['authorized'] !== true ||
    v['contextRevision'] !== c.revision ||
    v['operationId'] !== operationId ||
    !supportObject(v['input']) ||
    !Object.keys(input).every(
      (k) => v['input']![k as keyof (typeof v)['input']] === input[k as keyof SupportInput],
    ) ||
    !['accepted', 'not-applied', 'unknown'].includes(String(v['outcome']))
  )
    return null;
  if (v['outcome'] === 'accepted') {
    if (
      v['acknowledged'] !== true ||
      !supportText(v['reference']) ||
      !supportInstant(v['createdAt'])
    )
      return null;
  } else if (v['acknowledged'] !== false || v['reference'] !== null || v['createdAt'] !== null)
    return null;
  return {
    kind: input.kind,
    operationId,
    outcome: v['outcome'] as SupportReceipt['outcome'],
    reference: v['reference'] as string | null,
    createdAt: v['createdAt'] as string | null,
  };
}
