import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/** Teacher presentation boundary only, NOT deployed DTOs, backend enums or a shared Student API.
 * Cross-portal identifiers, permissions, versions, moderation and receipts require approved mapping. */
export type ForumVisibility =
  'visible' | 'pending-review' | 'restricted' | 'hidden' | 'removed' | 'unknown';
export interface ForumSubject {
  id: string;
  label: string;
  media: string[];
  browse: boolean;
  post: boolean;
  reply: boolean;
}
export interface ForumRange {
  minimum: number;
  maximum: number;
  unit: 'unicode-codepoints';
}
export interface ForumContext {
  ownerId: string;
  authorized: true;
  revision: string;
  participation: 'eligible' | 'read-only' | 'restricted' | 'unknown';
  subjects: ForumSubject[];
  mediumFilter: boolean;
  pagination: boolean;
  limits: {
    title: ForumRange | null;
    post: ForumRange | null;
    reply: ForumRange | null;
    reportExplanation: ForumRange | null;
  };
  reportReasons: {
    key: string;
    labels: { en: string | null; ta: string | null; si: string | null };
  }[];
}
export interface ForumAuthor {
  publicIdentity: true;
  displayName: string;
  badge: 'verified-teacher' | 'none' | 'restricted' | 'unknown';
}
export interface ForumPost {
  id: string;
  subjectId: string;
  medium: string | null;
  version: string;
  visibility: ForumVisibility;
  title: string | null;
  body: string | null;
  author: ForumAuthor | null;
  createdAt: string;
  contentAllowed: boolean;
  replyCount: number | null;
  canReply: boolean;
  canReport: boolean;
}
export interface ForumComment {
  id: string;
  postId: string;
  version: string;
  visibility: ForumVisibility;
  body: string | null;
  author: ForumAuthor | null;
  createdAt: string;
  canReport: boolean;
  contentAllowed: boolean;
}
export interface ForumQuery {
  subjectId: string | null;
  medium: string | null;
  cursor: string | null;
}
export interface ForumFeed {
  ownerId: string;
  authorized: true;
  contextRevision: string;
  query: ForumQuery;
  revision: string;
  items: ForumPost[];
  total: number | null;
  next: string | null;
}
export interface ForumThread {
  ownerId: string;
  authorized: true;
  contextRevision: string;
  requestedPostVersion: string;
  cursor: string | null;
  revision: string;
  post: ForumPost;
  items: ForumComment[];
  total: number | null;
  next: string | null;
}
export interface ForumPostInput {
  kind: 'post';
  contextRevision: string;
  subjectId: string;
  medium: string | null;
  title: string;
  body: string;
}
export interface ForumReplyInput {
  kind: 'reply';
  contextRevision: string;
  postId: string;
  postVersion: string;
  body: string;
}
export interface ForumTarget {
  kind: 'post' | 'comment';
  id: string;
  postId: string;
  version: string;
}
export interface ForumReportInput {
  kind: 'report';
  contextRevision: string;
  target: ForumTarget;
  reasonKey: string;
  explanation: string | null;
}
export type ForumInput = ForumPostInput | ForumReplyInput | ForumReportInput;
export interface ForumReceipt {
  ownerId: string;
  authorized: true;
  contextRevision: string;
  operationId: string;
  input: ForumInput;
  outcome: 'accepted' | 'not-applied' | 'unknown';
  post: ForumPost | null;
  comment: ForumComment | null;
  reportAcknowledged: boolean;
}
export interface TeacherCommunityPort {
  readContext(): Observable<unknown>;
  readPosts(contextRevision: string, query: Readonly<ForumQuery>): Observable<unknown>;
  readComments(
    contextRevision: string,
    postId: string,
    postVersion: string,
    cursor: string | null,
  ): Observable<unknown>;
  createPost?(input: Readonly<ForumPostInput>, operationId: string): Observable<unknown>;
  reply?(input: Readonly<ForumReplyInput>, operationId: string): Observable<unknown>;
  report?(input: Readonly<ForumReportInput>, operationId: string): Observable<unknown>;
  /** Approved authorized read/idempotency reconciliation. Does not imply an invented endpoint. */
  reconcile?(
    kind: ForumInput['kind'],
    operationId: string,
    contextRevision: string,
  ): Observable<unknown>;
}
export const TEACHER_COMMUNITY_PORT = new InjectionToken<TeacherCommunityPort | null>(
  'Approved own Teacher community adapter',
  { providedIn: 'root', factory: () => null },
);
export const emptyForumQuery = (): ForumQuery => ({ subjectId: null, medium: null, cursor: null });
export const forumId = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(v);
const obj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string =>
  typeof v === 'string' && !!v.trim() && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const cursor = (v: unknown): v is string | null =>
  v === null ||
  (typeof v === 'string' && v.length <= 500 && !!v.trim() && !/[\u0000-\u001f\u007f]/.test(v));
export const forumInstant = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v.slice(0, 10) + 'T00:00:00Z').toISOString().slice(0, 10) === v.slice(0, 10);
export function forumRange(v: unknown): ForumRange | null {
  return obj(v) &&
    count(v['minimum']) &&
    Number.isSafeInteger(v['maximum']) &&
    Number(v['maximum']) >= Math.max(1, v['minimum']) &&
    v['unit'] === 'unicode-codepoints'
    ? { minimum: v['minimum'], maximum: v['maximum'] as number, unit: 'unicode-codepoints' }
    : null;
}
export function forumText(value: string, range: ForumRange | null): boolean {
  if (!range || !text(value)) return false;
  const length = Array.from(value).length;
  return length >= range.minimum && length <= range.maximum;
}
export function forumContext(v: unknown, owner: string): ForumContext | null {
  if (
    !obj(v) ||
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    !text(v['revision']) ||
    !['eligible', 'read-only', 'restricted', 'unknown'].includes(String(v['participation'])) ||
    !Array.isArray(v['subjects']) ||
    typeof v['mediumFilter'] !== 'boolean' ||
    typeof v['pagination'] !== 'boolean' ||
    !obj(v['limits']) ||
    !Array.isArray(v['reportReasons'])
  )
    return null;
  const subjects: ForumSubject[] = [];
  for (const s of v['subjects']) {
    if (
      !obj(s) ||
      !forumId(s['id']) ||
      !text(s['label']) ||
      !Array.isArray(s['media']) ||
      !s['media'].every(text) ||
      new Set(s['media']).size !== s['media'].length ||
      !['browse', 'post', 'reply'].every((k) => typeof s[k] === 'boolean') ||
      (!s['browse'] && (s['post'] || s['reply']))
    )
      return null;
    if (
      (v['participation'] !== 'eligible' && (s['post'] || s['reply'])) ||
      (['restricted', 'unknown'].includes(String(v['participation'])) && s['browse'])
    )
      return null;
    subjects.push({
      id: s['id'],
      label: s['label'],
      media: [...s['media']] as string[],
      browse: s['browse'] as boolean,
      post: s['post'] as boolean,
      reply: s['reply'] as boolean,
    });
  }
  if (new Set(subjects.map((s) => s.id)).size !== subjects.length) return null;
  const limits = {} as ForumContext['limits'];
  for (const key of ['title', 'post', 'reply', 'reportExplanation'] as const) {
    const raw = v['limits'][key];
    limits[key] = raw === null ? null : forumRange(raw);
    if (raw !== null && !limits[key]) return null;
  }
  const reasons: ForumContext['reportReasons'] = [];
  for (const r of v['reportReasons']) {
    if (!obj(r) || !forumId(r['key']) || !obj(r['labels'])) return null;
    const labels = {} as ForumContext['reportReasons'][number]['labels'];
    for (const l of ['en', 'ta', 'si'] as const) {
      if (!(r['labels'][l] === null || text(r['labels'][l]))) return null;
      labels[l] = r['labels'][l] as string | null;
    }
    if (!Object.values(labels).some(Boolean)) return null;
    reasons.push({ key: r['key'], labels });
  }
  if (new Set(reasons.map((r) => r.key)).size !== reasons.length) return null;
  return {
    ownerId: owner,
    authorized: true,
    revision: v['revision'],
    participation: v['participation'] as ForumContext['participation'],
    subjects,
    mediumFilter: v['mediumFilter'],
    pagination: v['pagination'],
    limits,
    reportReasons: reasons,
  };
}
function visibility(v: unknown): ForumVisibility {
  return ['visible', 'pending-review', 'restricted', 'hidden', 'removed'].includes(String(v))
    ? (v as ForumVisibility)
    : 'unknown';
}
function author(v: unknown): ForumAuthor | null {
  if (!obj(v) || v['publicIdentity'] !== true || !text(v['displayName'])) return null;
  return {
    publicIdentity: true,
    displayName: v['displayName'],
    badge: ['verified-teacher', 'none', 'restricted'].includes(String(v['badge']))
      ? (v['badge'] as ForumAuthor['badge'])
      : 'unknown',
  };
}
function permitted(v: Record<string, unknown>, state: ForumVisibility): boolean {
  return v['contentAllowed'] === true && (state === 'visible' || state === 'pending-review');
}
export function forumPost(v: unknown, c: ForumContext): ForumPost | null {
  if (
    !obj(v) ||
    !forumId(v['id']) ||
    !forumId(v['subjectId']) ||
    !text(v['version']) ||
    !forumInstant(v['createdAt']) ||
    typeof v['contentAllowed'] !== 'boolean' ||
    typeof v['canReply'] !== 'boolean' ||
    typeof v['canReport'] !== 'boolean' ||
    !(v['replyCount'] === null || count(v['replyCount']))
  )
    return null;
  const grant = c.subjects.find((s) => s.id === v['subjectId'] && s.browse);
  if (
    !grant ||
    !(
      v['medium'] === null ||
      (typeof v['medium'] === 'string' && grant.media.includes(v['medium']))
    )
  )
    return null;
  const state = visibility(v['visibility']),
    allowed = permitted(v, state),
    a = allowed ? author(v['author']) : null;
  if (allowed && (!text(v['title']) || !text(v['body']) || !a)) return null;
  return {
    id: v['id'],
    subjectId: v['subjectId'],
    medium: v['medium'] as string | null,
    version: v['version'],
    visibility: state,
    contentAllowed: allowed,
    title: allowed ? (v['title'] as string) : null,
    body: allowed ? (v['body'] as string) : null,
    author: a,
    createdAt: v['createdAt'],
    replyCount: allowed ? (v['replyCount'] as number | null) : null,
    canReply:
      allowed &&
      state === 'visible' &&
      grant.reply &&
      c.participation === 'eligible' &&
      v['canReply'],
    canReport: allowed && state === 'visible' && v['canReport'],
  };
}
export function forumComment(v: unknown, c: ForumContext, post: ForumPost): ForumComment | null {
  if (
    !obj(v) ||
    !forumId(v['id']) ||
    v['postId'] !== post.id ||
    !text(v['version']) ||
    !forumInstant(v['createdAt']) ||
    typeof v['contentAllowed'] !== 'boolean' ||
    typeof v['canReport'] !== 'boolean'
  )
    return null;
  const state = visibility(v['visibility']),
    allowed = permitted(v, state) && post.visibility === 'visible' && post.body !== null,
    a = allowed ? author(v['author']) : null;
  if (allowed && (!text(v['body']) || !a)) return null;
  return {
    id: v['id'],
    postId: post.id,
    version: v['version'],
    visibility: state,
    contentAllowed: allowed,
    body: allowed ? (v['body'] as string) : null,
    author: a,
    createdAt: v['createdAt'],
    canReport:
      allowed &&
      state === 'visible' &&
      v['canReport'] &&
      c.subjects.some((s) => s.id === post.subjectId && s.browse),
  };
}
export function validForumQuery(q: ForumQuery, c: ForumContext): boolean {
  return (
    cursor(q.cursor) &&
    (q.subjectId === null || c.subjects.some((s) => s.id === q.subjectId && s.browse)) &&
    (q.medium === null ||
      (c.mediumFilter &&
        c.subjects.some(
          (s) =>
            s.browse &&
            (q.subjectId === null || s.id === q.subjectId) &&
            s.media.includes(q.medium!),
        )))
  );
}
export const sameForumQuery = (a: ForumQuery, b: ForumQuery) =>
  a.subjectId === b.subjectId && a.medium === b.medium && a.cursor === b.cursor;
function ordered<T extends { id: string; createdAt: string }>(
  rows: T[],
  ascending: boolean,
): boolean {
  return (
    new Set(rows.map((r) => r.id)).size === rows.length &&
    rows.every((r, i) => {
      if (!i) return true;
      const p = rows[i - 1],
        delta = Date.parse(r.createdAt) - Date.parse(p.createdAt);
      return delta === 0 ? r.id >= p.id : ascending ? delta > 0 : delta < 0;
    })
  );
}
export function forumFeed(v: unknown, c: ForumContext, q: ForumQuery): ForumFeed | null {
  if (
    !obj(v) ||
    v['ownerId'] !== c.ownerId ||
    v['authorized'] !== true ||
    v['contextRevision'] !== c.revision ||
    !text(v['revision']) ||
    !obj(v['query']) ||
    !sameForumQuery(v['query'] as unknown as ForumQuery, q) ||
    !validForumQuery(q, c) ||
    !Array.isArray(v['items']) ||
    v['items'].length > 200 ||
    !(v['total'] === null || count(v['total'])) ||
    !cursor(v['next']) ||
    (v['next'] !== null && v['next'] === q.cursor)
  )
    return null;
  const rows = v['items'].map((r) => forumPost(r, c));
  if (rows.some((r) => !r)) return null;
  const items = rows as ForumPost[];
  if (
    !ordered(items, false) ||
    (v['total'] !== null && Number(v['total']) < items.length) ||
    (v['next'] !== null && !items.length) ||
    items.some(
      (r) => (q.subjectId && r.subjectId !== q.subjectId) || (q.medium && r.medium !== q.medium),
    )
  )
    return null;
  return {
    ownerId: c.ownerId,
    authorized: true,
    contextRevision: c.revision,
    revision: v['revision'],
    query: { ...q },
    items,
    total: v['total'] as number | null,
    next: v['next'] as string | null,
  };
}
export function forumThread(
  v: unknown,
  c: ForumContext,
  selected: ForumPost,
  pageCursor: string | null,
): ForumThread | null {
  if (
    !obj(v) ||
    v['ownerId'] !== c.ownerId ||
    v['authorized'] !== true ||
    v['contextRevision'] !== c.revision ||
    v['requestedPostVersion'] !== selected.version ||
    v['cursor'] !== pageCursor ||
    !text(v['revision']) ||
    !Array.isArray(v['items']) ||
    v['items'].length > 200 ||
    !(v['total'] === null || count(v['total'])) ||
    !cursor(v['next']) ||
    (v['next'] !== null && v['next'] === pageCursor)
  )
    return null;
  const post = forumPost(v['post'], c);
  if (!post || post.id !== selected.id || post.subjectId !== selected.subjectId) return null;
  if (post.visibility !== 'visible' || !post.body)
    return {
      ownerId: c.ownerId,
      authorized: true,
      contextRevision: c.revision,
      requestedPostVersion: selected.version,
      cursor: pageCursor,
      revision: v['revision'],
      post,
      items: [],
      total: null,
      next: null,
    };
  const rows = v['items'].map((r) => forumComment(r, c, post));
  if (rows.some((r) => !r)) return null;
  const items = rows as ForumComment[];
  if (
    !ordered(items, true) ||
    (v['total'] !== null && Number(v['total']) < items.length) ||
    (v['next'] !== null && !items.length)
  )
    return null;
  return {
    ownerId: c.ownerId,
    authorized: true,
    contextRevision: c.revision,
    requestedPostVersion: selected.version,
    cursor: pageCursor,
    revision: v['revision'],
    post,
    items,
    total: v['total'] as number | null,
    next: v['next'] as string | null,
  };
}
export function validPostInput(v: ForumPostInput, c: ForumContext): boolean {
  const s = c.subjects.find((s) => s.id === v.subjectId && s.browse && s.post);
  return (
    c.participation === 'eligible' &&
    v.contextRevision === c.revision &&
    !!s &&
    forumText(v.title, c.limits.title) &&
    forumText(v.body, c.limits.post) &&
    (s.media.length ? v.medium !== null && s.media.includes(v.medium) : v.medium === null)
  );
}
export function validReplyInput(v: ForumReplyInput, c: ForumContext, p: ForumPost): boolean {
  return (
    c.participation === 'eligible' &&
    v.contextRevision === c.revision &&
    v.postId === p.id &&
    v.postVersion === p.version &&
    p.canReply &&
    p.visibility === 'visible' &&
    !!p.body &&
    forumText(v.body, c.limits.reply)
  );
}
export function validReportInput(
  v: ForumReportInput,
  c: ForumContext,
  target: ForumTarget | null,
): boolean {
  return (
    v.contextRevision === c.revision &&
    !!target &&
    sameTarget(v.target, target) &&
    c.reportReasons.some((r) => r.key === v.reasonKey) &&
    (v.explanation === null || forumText(v.explanation, c.limits.reportExplanation))
  );
}
export function sameTarget(a: ForumTarget, b: ForumTarget): boolean {
  return a.kind === b.kind && a.id === b.id && a.postId === b.postId && a.version === b.version;
}
export function sameForumInput(a: ForumInput, b: ForumInput): boolean {
  if (a.kind !== b.kind || a.contextRevision !== b.contextRevision) return false;
  if (a.kind === 'post' && b.kind === 'post')
    return (
      a.subjectId === b.subjectId &&
      a.medium === b.medium &&
      a.title === b.title &&
      a.body === b.body
    );
  if (a.kind === 'reply' && b.kind === 'reply')
    return a.postId === b.postId && a.postVersion === b.postVersion && a.body === b.body;
  return (
    a.kind === 'report' &&
    b.kind === 'report' &&
    obj(a.target) &&
    obj(b.target) &&
    sameTarget(a.target, b.target) &&
    a.reasonKey === b.reasonKey &&
    a.explanation === b.explanation
  );
}
export function forumReceipt(
  v: unknown,
  c: ForumContext,
  input: ForumInput,
  operation: string,
  selected: ForumPost | null,
): ForumReceipt | null {
  if (
    !obj(v) ||
    v['ownerId'] !== c.ownerId ||
    v['authorized'] !== true ||
    v['contextRevision'] !== c.revision ||
    v['operationId'] !== operation ||
    !obj(v['input']) ||
    !sameForumInput(v['input'] as unknown as ForumInput, input) ||
    !['accepted', 'not-applied', 'unknown'].includes(String(v['outcome']))
  )
    return null;
  let post: ForumPost | null = null,
    comment: ForumComment | null = null;
  if (v['outcome'] === 'accepted') {
    if (input.kind === 'post') {
      post = forumPost(v['post'], c);
      if (
        !post ||
        post.subjectId !== input.subjectId ||
        post.medium !== input.medium ||
        !['visible', 'pending-review'].includes(post.visibility) ||
        v['comment'] !== null ||
        v['reportAcknowledged'] !== false
      )
        return null;
    } else if (input.kind === 'reply') {
      if (!selected) return null;
      post = forumPost(v['post'], c);
      if (!post || post.id !== input.postId || post.subjectId !== selected.subjectId) return null;
      comment = forumComment(v['comment'], c, post);
      if (
        !comment ||
        !['visible', 'pending-review'].includes(comment.visibility) ||
        v['reportAcknowledged'] !== false
      )
        return null;
    } else if (v['post'] !== null || v['comment'] !== null || v['reportAcknowledged'] !== true)
      return null;
  } else if (v['post'] !== null || v['comment'] !== null || v['reportAcknowledged'] !== false)
    return null;
  return {
    ownerId: c.ownerId,
    authorized: true,
    contextRevision: c.revision,
    operationId: operation,
    input: structuredClone(input),
    outcome: v['outcome'] as ForumReceipt['outcome'],
    post,
    comment,
    reportAcknowledged: v['reportAcknowledged'] === true,
  };
}
