import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { TutorLanguage } from '@ur/core/localization/language-preference.service';

/** Internal, read-authorized presentation boundary. NOT deployed DTOs, URLs or backend enums.
 * Enabling an adapter requires approved recipient, ordering, count and reconciliation contracts. */
export const noticeCategories = [
  'account',
  'approval',
  'demo',
  'class',
  'live',
  'schedule',
  'finance',
  'assignment',
  'support',
  'unknown',
] as const;
export type NoticeCategory = (typeof noticeCategories)[number];
export interface NoticeQuery {
  read: 'all' | 'read' | 'unread';
  category: NoticeCategory | null;
  from: string | null;
  to: string | null;
  cursor: string | null;
}
export interface NoticeCopy {
  title: string;
  summary: string;
  body: string;
}
export type NoticeDestination =
  | 'application'
  | 'profile'
  | 'classes'
  | 'schedule'
  | 'live'
  | 'demo'
  | 'assignments'
  | 'results'
  | 'earnings'
  | 'support';
export interface NoticeAction {
  destination: NoticeDestination;
  reference: string | null;
  authorized: true;
}
export interface TeacherNotice {
  id: string;
  recipientId: string;
  category: NoticeCategory;
  createdAt: string;
  readAt: string | null;
  version: string;
  content: Record<TutorLanguage, NoticeCopy | null>;
  eventReference: string | null;
  action: NoticeAction | null;
}
export interface NoticeCount {
  scope: 'entire-inbox';
  value: number;
  revision: number;
}
export interface NoticeInbox {
  ownerId: string;
  authorized: true;
  revision: number;
  asOf: string;
  query: NoticeQuery;
  items: TeacherNotice[];
  total: number | null;
  next: string | null;
  complete: boolean;
  count: NoticeCount | null;
  categories: NoticeCategory[];
}
export interface NoticePreference {
  key: string;
  category: NoticeCategory;
  channel: 'in-app' | 'email' | 'sms' | 'push' | 'unknown';
  enabled: boolean;
  mandatory: boolean;
  editable: boolean;
}
export interface NoticePreferences {
  ownerId: string;
  authorized: true;
  version: string;
  items: NoticePreference[];
}
export interface PreferenceChange {
  key: string;
  enabled: boolean;
}
export interface NoticeReadReceipt {
  ownerId: string;
  authorized: true;
  operationId: string;
  id: string;
  expectedVersion: string;
  outcome: 'read' | 'not-applied' | 'unknown';
  readAt: string | null;
  version: string | null;
  revision: number;
  count: NoticeCount | null;
}
export interface NoticePreferenceReceipt {
  ownerId: string;
  authorized: true;
  operationId: string;
  expectedVersion: string;
  outcome: 'saved' | 'not-applied' | 'unknown';
  preferences: NoticePreferences | null;
}
export interface TeacherNotificationsPort {
  readonly capabilities: {
    readFilter: boolean;
    categoryFilter: boolean;
    dates: boolean;
    pagination: boolean;
  };
  readInbox(query: Readonly<NoticeQuery>): Observable<unknown>;
  markRead?(id: string, expectedVersion: string, operationId: string): Observable<unknown>;
  /** Authorized read reconciliation, NOT an assumed post-MVP detail endpoint. */
  reconcileRead?(id: string, operationId: string): Observable<unknown>;
  readPreferences?(): Observable<unknown>;
  savePreferences?(
    expectedVersion: string,
    changes: readonly PreferenceChange[],
    operationId: string,
  ): Observable<unknown>;
  reconcilePreferences?(operationId: string): Observable<unknown>;
}
export const TEACHER_NOTIFICATIONS_PORT = new InjectionToken<TeacherNotificationsPort | null>(
  'Approved own Teacher notification adapter',
  { providedIn: 'root', factory: () => null },
);
export const emptyNoticeQuery = (): NoticeQuery => ({
  read: 'all',
  category: null,
  from: null,
  to: null,
  cursor: null,
});
const obj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
export const noticeId = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(v);
const text = (v: unknown, max = 200): v is string =>
  typeof v === 'string' &&
  !!v.trim() &&
  v.length <= max &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const date = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v + 'T00:00:00Z')) &&
  new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
export const noticeInstant = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v) &&
  date(v.slice(0, 10)) &&
  Number.isFinite(Date.parse(v));
const category = (v: unknown): NoticeCategory =>
  noticeCategories.includes(v as NoticeCategory) ? (v as NoticeCategory) : 'unknown';
const cursor = (v: unknown) => v === null || (text(v, 500) && !/[\r\n]/.test(v));
export function validNoticeQuery(q: NoticeQuery): boolean {
  return (
    ['all', 'read', 'unread'].includes(q.read) &&
    (q.category === null || noticeCategories.includes(q.category)) &&
    cursor(q.cursor) &&
    ((q.from === null && q.to === null) || (date(q.from) && date(q.to) && q.from <= q.to))
  );
}
export const sameNoticeQuery = (a: NoticeQuery, b: NoticeQuery) =>
  (['read', 'category', 'from', 'to', 'cursor'] as const).every((k) => a[k] === b[k]);
export function noticeCopy(n: TeacherNotice, language: TutorLanguage): NoticeCopy | null {
  return n.content[language];
}
export function noticeAction(v: unknown): NoticeAction | null {
  if (
    !obj(v) ||
    v['authorized'] !== true ||
    Object.keys(v).some((k) => !['authorized', 'destination', 'reference'].includes(k)) ||
    !(v['reference'] === null || noticeId(v['reference']))
  )
    return null;
  const destinations: readonly string[] = [
    'application',
    'profile',
    'classes',
    'schedule',
    'live',
    'demo',
    'assignments',
    'results',
    'earnings',
    'support',
  ];
  return destinations.includes(String(v['destination']))
    ? {
        authorized: true,
        destination: v['destination'] as NoticeDestination,
        reference: v['reference'] as string | null,
      }
    : null;
}
export function noticeRoute(
  action: NoticeAction | null,
): { path: string; query: Record<string, string> } | null {
  const safe = noticeAction(action);
  if (!safe) return null;
  const paths: Record<NoticeDestination, string> = {
    application: '/teacher/portal',
    profile: '/teacher/profile',
    classes: '/teacher/classes',
    schedule: '/teacher/schedule',
    live: '/teacher/live-sessions',
    demo: '/teacher/demo-videos',
    assignments: '/teacher/assignments',
    results: '/teacher/xact-reports',
    earnings: '/teacher/earnings',
    support: '/teacher/support',
  };
  // References are displayed only. No unapproved deep-link parameters, credentials or join flags.
  return {
    path: paths[safe.destination],
    query: safe.destination === 'application' ? { step: 'verification-status' } : {},
  };
}
export function teacherNotice(v: unknown, owner: string): TeacherNotice | null {
  if (
    !obj(v) ||
    !noticeId(v['id']) ||
    v['recipientId'] !== owner ||
    !noticeInstant(v['createdAt']) ||
    !text(v['version']) ||
    !(
      v['readAt'] === null ||
      (noticeInstant(v['readAt']) && Date.parse(v['readAt']) >= Date.parse(v['createdAt']))
    ) ||
    !(v['eventReference'] === null || noticeId(v['eventReference'])) ||
    !obj(v['content'])
  )
    return null;
  const content = {} as TeacherNotice['content'];
  for (const lang of ['en', 'ta', 'si'] as const) {
    const c = v['content'][lang];
    if (c === null) {
      content[lang] = null;
      continue;
    }
    if (!obj(c) || !text(c['title']) || !text(c['summary'], 1000) || !text(c['body'], 6000))
      return null;
    content[lang] = { title: c['title'], summary: c['summary'], body: c['body'] };
  }
  if (!Object.values(content).some(Boolean)) return null;
  const cat = category(v['category']);
  return {
    id: v['id'],
    recipientId: owner,
    category: cat,
    createdAt: v['createdAt'],
    readAt: v['readAt'] as string | null,
    version: v['version'],
    content,
    eventReference: v['eventReference'] as string | null,
    action: cat === 'unknown' ? null : noticeAction(v['action']),
  };
}
export function noticeCount(v: unknown, revision: number): NoticeCount | null {
  return obj(v) && v['scope'] === 'entire-inbox' && v['revision'] === revision && count(v['value'])
    ? { scope: 'entire-inbox', revision, value: v['value'] }
    : null;
}
export function noticeInbox(v: unknown, owner: string, q: NoticeQuery): NoticeInbox | null {
  if (
    !obj(v) ||
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    !count(v['revision']) ||
    !noticeInstant(v['asOf']) ||
    !obj(v['query']) ||
    !validNoticeQuery(q) ||
    !sameNoticeQuery(v['query'] as unknown as NoticeQuery, q) ||
    !Array.isArray(v['items']) ||
    v['items'].length > 200 ||
    !(v['total'] === null || count(v['total'])) ||
    !cursor(v['next']) ||
    (v['next'] !== null && v['next'] === q.cursor) ||
    typeof v['complete'] !== 'boolean' ||
    !Array.isArray(v['categories']) ||
    !v['categories'].every((c) => noticeCategories.includes(c)) ||
    new Set(v['categories']).size !== v['categories'].length
  )
    return null;
  const items = v['items'].map((n) => teacherNotice(n, owner));
  if (items.some((n) => !n) || new Set(items.map((n) => n!.id)).size !== items.length) return null;
  const rows = items as TeacherNotice[];
  if (
    (v['total'] !== null && Number(v['total']) < rows.length) ||
    (v['next'] !== null && !rows.length) ||
    (v['complete'] && (q.cursor !== null || v['next'] !== null || v['total'] !== rows.length))
  )
    return null;
  // The approved adapter must normalize deterministic newest-first, then lexicographic ID order.
  for (let i = 0; i < rows.length; i++) {
    const n = rows[i],
      prev = rows[i - 1];
    if (
      prev &&
      (Date.parse(n.createdAt) > Date.parse(prev.createdAt) ||
        (Date.parse(n.createdAt) === Date.parse(prev.createdAt) && n.id < prev.id))
    )
      return null;
    if (
      (q.read === 'unread' && n.readAt !== null) ||
      (q.read === 'read' && n.readAt === null) ||
      (q.category && n.category !== q.category)
    )
      return null;
    if (q.from && q.to) {
      const d = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Colombo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(Date.parse(n.createdAt));
      if (d < q.from || d > q.to) return null;
    }
  }
  let c = v['count'] === null ? null : noticeCount(v['count'], v['revision']);
  if (v['count'] !== null && !c) return null;
  const all = v['complete'] && q.read === 'all' && !q.category && !q.from && !q.to && !q.cursor;
  const unread = rows.filter((n) => n.readAt === null).length;
  if (c && (c.value < unread || (all && c.value !== unread))) return null;
  if (!c && all) c = { scope: 'entire-inbox', revision: v['revision'], value: unread };
  return {
    ownerId: owner,
    authorized: true,
    revision: v['revision'],
    asOf: v['asOf'],
    query: { ...q },
    items: rows,
    total: v['total'] as number | null,
    next: v['next'] as string | null,
    complete: v['complete'],
    count: c,
    categories: [...v['categories']] as NoticeCategory[],
  };
}
export function noticePreferences(v: unknown, owner: string): NoticePreferences | null {
  if (
    !obj(v) ||
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    !text(v['version']) ||
    !Array.isArray(v['items']) ||
    v['items'].length > 200
  )
    return null;
  const items: NoticePreference[] = [];
  for (const r of v['items']) {
    if (
      !obj(r) ||
      !noticeId(r['key']) ||
      !noticeCategories.includes(r['category'] as NoticeCategory) ||
      !['in-app', 'email', 'sms', 'push', 'unknown'].includes(String(r['channel'])) ||
      typeof r['enabled'] !== 'boolean' ||
      typeof r['mandatory'] !== 'boolean' ||
      typeof r['editable'] !== 'boolean' ||
      (r['mandatory'] && (!r['enabled'] || r['editable']))
    )
      return null;
    items.push({
      key: r['key'],
      category: r['category'] as NoticeCategory,
      channel: r['channel'] as NoticePreference['channel'],
      enabled: r['enabled'],
      mandatory: r['mandatory'],
      editable: r['editable'],
    });
  }
  if (new Set(items.map((i) => i.key)).size !== items.length) return null;
  return { ownerId: owner, authorized: true, version: v['version'], items };
}
export function preferenceChanges(
  p: NoticePreferences,
  changes: readonly PreferenceChange[],
): boolean {
  return (
    changes.length > 0 &&
    new Set(changes.map((c) => c.key)).size === changes.length &&
    changes.every(
      (c) =>
        typeof c.enabled === 'boolean' &&
        p.items.some(
          (i) => i.key === c.key && i.editable && !i.mandatory && i.enabled !== c.enabled,
        ),
    )
  );
}
export function noticeReadReceipt(
  v: unknown,
  owner: string,
  id: string,
  operation: string,
  version: string,
  minimumRevision: number,
  createdAt: string,
): NoticeReadReceipt | null {
  if (
    !obj(v) ||
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    v['id'] !== id ||
    v['operationId'] !== operation ||
    v['expectedVersion'] !== version ||
    !['read', 'not-applied', 'unknown'].includes(String(v['outcome'])) ||
    !count(v['revision']) ||
    v['revision'] < minimumRevision
  )
    return null;
  if (
    v['outcome'] === 'read'
      ? !noticeInstant(v['readAt']) ||
        Date.parse(v['readAt']) < Date.parse(createdAt) ||
        !text(v['version'])
      : v['readAt'] !== null || v['version'] !== null
  )
    return null;
  const c = v['count'] === null ? null : noticeCount(v['count'], v['revision']);
  if (v['count'] !== null && !c) return null;
  return {
    ownerId: owner,
    authorized: true,
    id,
    operationId: operation,
    expectedVersion: version,
    outcome: v['outcome'] as NoticeReadReceipt['outcome'],
    readAt: v['readAt'] as string | null,
    version: v['version'] as string | null,
    revision: v['revision'],
    count: c,
  };
}
export function preferenceReceipt(
  v: unknown,
  owner: string,
  operation: string,
  before: NoticePreferences,
  changes: readonly PreferenceChange[],
): NoticePreferenceReceipt | null {
  if (
    !obj(v) ||
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    v['operationId'] !== operation ||
    v['expectedVersion'] !== before.version ||
    !['saved', 'not-applied', 'unknown'].includes(String(v['outcome']))
  )
    return null;
  const p = v['preferences'] === null ? null : noticePreferences(v['preferences'], owner);
  if (v['outcome'] === 'saved') {
    if (
      !p ||
      p.version === before.version ||
      p.items.length !== before.items.length ||
      !preferenceChanges(before, changes)
    )
      return null;
    for (const b of before.items) {
      const n = p.items.find((x) => x.key === b.key),
        change = changes.find((c) => c.key === b.key);
      if (
        !n ||
        n.category !== b.category ||
        n.channel !== b.channel ||
        n.mandatory !== b.mandatory ||
        n.editable !== b.editable ||
        n.enabled !== (change?.enabled ?? b.enabled)
      )
        return null;
    }
  } else if (v['preferences'] !== null) return null;
  return {
    ownerId: owner,
    authorized: true,
    operationId: operation,
    expectedVersion: before.version,
    outcome: v['outcome'] as NoticePreferenceReceipt['outcome'],
    preferences: p,
  };
}
