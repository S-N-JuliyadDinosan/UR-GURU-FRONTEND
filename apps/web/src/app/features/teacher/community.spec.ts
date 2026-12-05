import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { NEVER, EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Session } from '@ur/models/session';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TeacherCommunity } from './community.service';
import { CommunityPageComponent } from './community/pages/community.component';
import {
  ForumContext,
  ForumInput,
  ForumQuery,
  TEACHER_COMMUNITY_PORT,
  emptyForumQuery,
  forumContext,
  forumPost,
  forumComment,
  forumFeed,
  forumThread,
  forumText,
  forumReceipt,
  validPostInput,
} from './community.model';

// Isolated synthetic data: no real participants, deployed DTOs or production API.
const account = (id = 'teacher-a'): Session => ({
  role: 'teacher',
  accessToken: 'synthetic-token',
  identity: { id, email: 'synthetic@example.invalid' },
});
const context = (): ForumContext => ({
  ownerId: 'teacher-a',
  authorized: true,
  revision: 'ctx1',
  participation: 'eligible',
  subjects: [
    {
      id: 'biology',
      label: 'Biology',
      media: ['Tamil', 'English'],
      browse: true,
      post: true,
      reply: true,
    },
    {
      id: 'physics',
      label: 'Physics',
      media: ['Sinhala'],
      browse: true,
      post: false,
      reply: false,
    },
  ],
  mediumFilter: true,
  pagination: true,
  limits: {
    title: { minimum: 3, maximum: 100, unit: 'unicode-codepoints' },
    post: { minimum: 3, maximum: 500, unit: 'unicode-codepoints' },
    reply: { minimum: 3, maximum: 300, unit: 'unicode-codepoints' },
    reportExplanation: { minimum: 1, maximum: 200, unit: 'unicode-codepoints' },
  },
  reportReasons: [
    {
      key: 'approved-reason',
      labels: { en: 'Synthetic approved reason', ta: 'சோதனை காரணம்', si: 'පරීක්ෂණ හේතුව' },
    },
  ],
});
const author = () => ({
  publicIdentity: true as const,
  displayName: 'Synthetic Tutor',
  badge: 'verified-teacher' as const,
  privateEmail: 'must-not-escape@example.invalid',
});
const post = () => ({
  id: 'p1',
  subjectId: 'biology',
  medium: 'Tamil',
  version: 'v1',
  visibility: 'visible' as const,
  contentAllowed: true,
  title: 'Academic question',
  body: 'Discuss cell division safely.',
  author: author(),
  createdAt: '2026-12-01T01:00:00Z',
  replyCount: 3,
  canReply: true,
  canReport: true,
});
const comment = () => ({
  id: 'c1',
  postId: 'p1',
  version: 'v1',
  visibility: 'visible' as const,
  contentAllowed: true,
  body: 'Synthetic academic answer',
  author: author(),
  createdAt: '2026-12-01T02:00:00Z',
  canReport: true,
});
const feed = (q = emptyForumQuery()) => ({
  ownerId: 'teacher-a',
  authorized: true,
  contextRevision: 'ctx1',
  query: { ...q },
  revision: 'feed1',
  items: [post()].filter(
    (p) => (!q.subjectId || p.subjectId === q.subjectId) && (!q.medium || p.medium === q.medium),
  ),
  total: 25,
  next: q.cursor || q.subjectId === 'physics' ? null : 'page2',
});
const thread = (version = 'v1', cursor: string | null = null) => ({
  ownerId: 'teacher-a',
  authorized: true,
  contextRevision: 'ctx1',
  requestedPostVersion: version,
  cursor,
  revision: 'thread1',
  post: post(),
  items: [comment()],
  total: 3,
  next: cursor ? null : 'comment2',
});
function receipt(input: ForumInput, operationId: string, outcome = 'accepted') {
  return {
    ownerId: 'teacher-a',
    authorized: true,
    contextRevision: 'ctx1',
    operationId,
    input: structuredClone(input),
    outcome,
    post:
      outcome !== 'accepted' || input.kind === 'report'
        ? null
        : input.kind === 'post'
          ? {
              ...post(),
              id: 'new-post',
              title: input.title,
              body: input.body,
              medium: input.medium,
              subjectId: input.subjectId,
            }
          : { ...post(), version: 'v2', replyCount: 31 },
    comment:
      outcome === 'accepted' && input.kind === 'reply'
        ? { ...comment(), id: 'new-comment', body: input.body }
        : null,
    reportAcknowledged: outcome === 'accepted' && input.kind === 'report',
  };
}
function setup(enabled = true) {
  const current = signal<Session | null>(account());
  const port = {
    readContext: vi.fn(() => of<unknown>(context())),
    readPosts: vi.fn((_r: string, q: Readonly<ForumQuery>) => of<unknown>(feed(q))),
    readComments: vi.fn((_r: string, _id: string, v: string, c: string | null) =>
      of<unknown>(thread(v, c)),
    ),
    createPost: vi.fn((_i: ForumInput, _o: string) => NEVER as import('rxjs').Observable<unknown>),
    reply: vi.fn((_i: ForumInput, _o: string) => NEVER as import('rxjs').Observable<unknown>),
    report: vi.fn((_i: ForumInput, _o: string) => NEVER as import('rxjs').Observable<unknown>),
    reconcile: vi.fn(() => NEVER as import('rxjs').Observable<unknown>),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: SessionService, useValue: { current, previewRole: signal(null) } },
      { provide: TEACHER_COMMUNITY_PORT, useValue: enabled ? port : null },
    ],
  });
  const service = TestBed.inject(TeacherCommunity);
  TestBed.flushEffects();
  return { service, port, current };
}
function draft(s: TeacherCommunity) {
  s.editPost({
    subjectId: 'biology',
    medium: 'Tamil',
    title: 'Academic title',
    body: 'Synthetic academic content',
  });
}
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  sessionStorage.removeItem('ur-guru.tutor-language');
});
describe('Teacher community boundaries', () => {
  it('separates browse, post and reply rights', () => {
    const c = forumContext(context(), 'teacher-a')!;
    expect(c.subjects[1].post).toBe(false);
    expect(c.subjects[1].browse).toBe(true);
  });
  for (const bad of ['owner', 'authorization', 'duplicate', 'rights', 'policy', 'reasons'])
    it('rejects malformed context ' + bad, () => {
      const c = context();
      if (bad === 'owner') c.ownerId = 'other';
      if (bad === 'authorization') (c as any).authorized = false;
      if (bad === 'duplicate') c.subjects.push(c.subjects[0]);
      if (bad === 'rights') c.subjects[0].browse = false;
      if (bad === 'policy') (c.limits.title as any).unit = 'bytes';
      if (bad === 'reasons') c.reportReasons.push(c.reportReasons[0]);
      expect(forumContext(c, 'teacher-a')).toBeNull();
    });
  it('uses approved codepoint lengths without truncation', () => {
    expect(forumText('😀😀😀', { minimum: 3, maximum: 3, unit: 'unicode-codepoints' })).toBe(true);
    expect(forumText('long', null)).toBe(false);
    expect(forumText(null as any, context().limits.post)).toBe(false);
  });
  for (const visibility of ['hidden', 'removed', 'restricted', 'unknown'])
    it('purges protected fields for ' + visibility, () => {
      const p = forumPost({ ...post(), visibility }, context())!;
      expect([p.body, p.title, p.author, p.replyCount]).toEqual([null, null, null, null]);
      expect(p.canReply || p.canReport || p.contentAllowed).toBe(false);
      const c = forumComment(
        { ...comment(), visibility },
        context(),
        forumPost(post(), context())!,
      )!;
      expect(c.body).toBeNull();
      expect(c.author).toBeNull();
    });
  it('requires explicit content permission for pending text', () => {
    expect(
      forumPost({ ...post(), visibility: 'pending-review', contentAllowed: false }, context())
        ?.body,
    ).toBeNull();
    expect(forumPost({ ...post(), visibility: 'pending-review' }, context())?.canReply).toBe(false);
  });
  it('requires public identity and strips private fields', () => {
    expect(
      forumPost({ ...post(), author: { ...author(), publicIdentity: false } }, context()),
    ).toBeNull();
    expect(JSON.stringify(forumPost(post(), context()))).not.toContain('privateEmail');
    expect(
      forumPost({ ...post(), author: { ...author(), badge: 'unapproved' } }, context())?.author
        ?.badge,
    ).toBe('unknown');
  });
  it('does not fabricate unknown counts', () => {
    expect(forumPost({ ...post(), replyCount: null }, context())?.replyCount).toBeNull();
    expect(forumPost({ ...post(), replyCount: 0 }, context())?.replyCount).toBe(0);
  });
  for (const bad of ['owner', 'revision', 'duplicate', 'total', 'scope', 'cursor'])
    it('rejects invalid feed ' + bad, () => {
      const f = feed();
      if (bad === 'owner') f.ownerId = 'other';
      if (bad === 'revision') f.contextRevision = 'old';
      if (bad === 'duplicate') f.items.push(post());
      if (bad === 'total') f.total = -1;
      if (bad === 'scope') f.items[0].subjectId = 'ungranted';
      if (bad === 'cursor') f.next = '';
      expect(forumFeed(f, context(), emptyForumQuery())).toBeNull();
    });
  it('rejects foreign, duplicate and version mismatched comments', () => {
    const p = forumPost(post(), context())!;
    expect(
      forumThread({ ...thread(), requestedPostVersion: 'stale' }, context(), p, null),
    ).toBeNull();
    expect(
      forumThread(
        { ...thread(), items: [{ ...comment(), postId: 'foreign' }] },
        context(),
        p,
        null,
      ),
    ).toBeNull();
    expect(
      forumThread({ ...thread(), items: [comment(), comment()] }, context(), p, null),
    ).toBeNull();
  });
  it('purges comments when parent becomes hidden', () => {
    const t = forumThread(
      { ...thread(), post: { ...post(), visibility: 'hidden' } },
      context(),
      forumPost(post(), context())!,
      null,
    )!;
    expect(t.items).toEqual([]);
    expect(t.post.body).toBeNull();
  });
  it('validates registered fields against forum grants and policy', () => {
    const input = {
      kind: 'post' as const,
      contextRevision: 'ctx1',
      subjectId: 'physics',
      medium: 'Sinhala',
      title: 'Valid title',
      body: 'Valid content',
    };
    expect(validPostInput(input, context())).toBe(false);
    input.subjectId = 'biology';
    input.medium = 'Tamil';
    expect(validPostInput(input, context())).toBe(true);
  });
  it('requires exact operation, account and input receipt', () => {
    const i = {
      kind: 'reply' as const,
      contextRevision: 'ctx1',
      postId: 'p1',
      postVersion: 'v1',
      body: 'Academic reply',
    };
    expect(
      forumReceipt(receipt(i, 'op'), context(), i, 'op', forumPost(post(), context())!)?.post
        ?.replyCount,
    ).toBe(31);
    expect(forumReceipt(receipt(i, 'wrong'), context(), i, 'op', post())).toBeNull();
  });
});
describe('Teacher community store', () => {
  it('gates absent contracts without sending any request', () => {
    const { service: s, port } = setup(false);
    expect(s.available).toBe(false);
    expect(s.state()).toBe('unavailable');
    s.submitPost();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('denies preview, student and missing authenticated identity', () => {
    const { service: s, current, port } = setup();
    port.readContext.mockClear();
    current.set(null);
    TestBed.flushEffects();
    expect(s.state()).toBe('unauthorized');
    expect(s.feed()).toBeNull();
    current.set({ ...account(), role: 'student' });
    TestBed.flushEffects();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('disables writes without reconciliation capability', () => {
    const { service: s, port } = setup();
    delete (port as any).reconcile;
    s.refreshContext();
    expect(s.canPost()).toBe(false);
  });
  it('validates filters and retrieves server pages', () => {
    const { service: s, port } = setup();
    expect(s.filter({ subjectId: 'other', medium: null, cursor: null })).toBe(false);
    expect(s.filter({ subjectId: 'biology', medium: 'Tamil', cursor: null })).toBe(true);
    s.next();
    expect(port.readPosts.mock.lastCall?.[1].cursor).toBe('page2');
    s.previous();
    expect(s.query().cursor).toBeNull();
  });
  it('refuses arbitrary post comment lookups', () => {
    const { service: s, port } = setup();
    expect(s.select('arbitrary')).toBe(false);
    expect(port.readComments).not.toHaveBeenCalled();
    expect(s.select('p1')).toBe(true);
    s.nextComments();
    expect(port.readComments.mock.lastCall?.[3]).toBe('comment2');
  });
  it('preserves draft on confirmed nonapplication', () => {
    const { service: s, port } = setup();
    port.createPost.mockImplementation((i, o) => of(receipt(i, o, 'not-applied')));
    draft(s);
    s.submitPost();
    expect(s.operation()).toBe('not-applied');
    expect(s.draft().body).toContain('academic');
  });
  it('checks fresh permissions before submission', () => {
    const { service: s, port } = setup();
    draft(s);
    const c = context();
    c.revision = 'ctx2';
    c.subjects[0].post = false;
    port.readContext.mockReturnValue(of(c));
    s.submitPost();
    expect(port.createPost).not.toHaveBeenCalled();
    expect(s.operation()).toBe('context-changed');
    expect(s.draft().body).toBe('');
  });
  it('preserves draft when eligibility read fails', () => {
    const { service: s, port } = setup();
    draft(s);
    port.readContext.mockReturnValue(throwError(() => ({ status: 503 })));
    s.submitPost();
    expect(s.operation()).toBe('check-failed');
    expect(s.draft().body).not.toBe('');
    expect(port.createPost).not.toHaveBeenCalled();
  });
  it('locks duplicate submissions and prevents actor injection', () => {
    const { service: s, port } = setup();
    draft(s);
    s.editPost({ actorId: 'other', kind: 'report' } as any);
    s.submitPost();
    s.submitPost();
    expect(port.createPost).toHaveBeenCalledTimes(1);
    expect(port.createPost.mock.lastCall?.[0].kind).toBe('post');
    expect(JSON.stringify(port.createPost.mock.lastCall?.[0])).not.toContain('actorId');
    expect(s.operation()).toBe('pending');
    expect(s.feed()?.items).toHaveLength(1);
  });
  it('accepts only canonical post confirmation and refreshes reads', () => {
    const { service: s, port } = setup();
    port.createPost.mockImplementation((i, o) => of(receipt(i, o)));
    draft(s);
    s.submitPost();
    expect(s.operation()).toBe('confirmed');
    expect(s.receipt()?.post?.id).toBe('new-post');
    expect(s.draft().body).toBe('');
    expect(s.feed()?.items.some((p) => p.id === 'new-post')).toBe(false);
  });
  it('does not optimistically insert replies or increment counts', () => {
    const { service: s, port } = setup();
    s.select('p1');
    s.editReply('Academic answer');
    s.submitReply();
    expect(s.selected()?.replyCount).toBe(3);
    expect(s.thread()?.items).toHaveLength(1);
    expect(port.reply).toHaveBeenCalledTimes(1);
  });
  it('uses authoritative reply count after confirmation', () => {
    const { service: s, port } = setup();
    s.select('p1');
    port.reply.mockImplementation((i, o) => of(receipt(i, o)));
    port.readComments.mockImplementation((_r, _id, v, c) =>
      of({ ...thread(v, c), post: { ...post(), version: 'v2', replyCount: 31 } }),
    );
    s.editReply('Academic answer');
    s.submitReply();
    expect(s.selected()?.replyCount).toBe(31);
    expect(s.replyDraft()).toBe('');
  });
  it('reports only known targets and approved reasons privately', () => {
    const { service: s, port } = setup();
    expect(s.chooseReport('post', 'other')).toBe(false);
    expect(s.chooseReport('post', 'p1')).toBe(true);
    s.editReport({ reasonKey: 'invented' });
    s.submitReport();
    expect(port.report).not.toHaveBeenCalled();
    s.editReport({ reasonKey: 'approved-reason', explanation: 'Confidential report' });
    port.report.mockImplementation((i, o) => of(receipt(i, o)));
    s.submitReport();
    expect(s.operation()).toBe('confirmed');
    expect(s.reportDraft().explanation).toBe('');
    expect(s.feed()?.items[0].visibility).toBe('visible');
    expect(JSON.stringify(s.feed())).not.toContain('Confidential');
  });
  for (const kind of ['post', 'reply', 'report'] as const)
    it('never replays uncertain ' + kind, () => {
      const { service: s, port } = setup();
      port[kind === 'post' ? 'createPost' : kind].mockReturnValue(
        throwError(() => ({ status: 503 })),
      );
      if (kind === 'post') {
        draft(s);
        s.submitPost();
        s.submitPost();
      }
      if (kind === 'reply') {
        s.select('p1');
        s.editReply('Academic answer');
        s.submitReply();
        s.submitReply();
      }
      if (kind === 'report') {
        s.chooseReport('post', 'p1');
        s.editReport({ reasonKey: 'approved-reason' });
        s.submitReport();
        s.submitReport();
      }
      expect(s.operation()).toBe('uncertain');
      expect(port[kind === 'post' ? 'createPost' : kind]).toHaveBeenCalledTimes(1);
      s.reconcile();
      expect(port.reconcile).toHaveBeenCalledTimes(1);
    });
  it('treats an empty mutation response as uncertain', () => {
    const { service: s, port } = setup();
    port.createPost.mockReturnValue(EMPTY);
    draft(s);
    s.submitPost();
    expect(s.operation()).toBe('uncertain');
  });
  it('reconciles same operation without replay', () => {
    const { service: s, port } = setup();
    port.createPost.mockReturnValue(throwError(() => ({ status: 503 })));
    draft(s);
    s.submitPost();
    const [i, o] = port.createPost.mock.lastCall!;
    port.reconcile.mockReturnValue(of(receipt(i, o)));
    s.reconcile();
    expect(s.operation()).toBe('confirmed');
    expect(port.createPost).toHaveBeenCalledTimes(1);
  });
  it('honors server rate limits without automatic retry', () => {
    const { service: s, port } = setup();
    port.readPosts.mockReturnValue(
      throwError(() => ({ status: 429, retryAt: '2099-12-01T00:00:00Z' })),
    );
    s.refreshFeed();
    expect(s.state()).toBe('limited');
    expect(s.mayRetry()).toBe(false);
    port.readPosts.mockClear();
    s.refreshFeed();
    expect(port.readPosts).not.toHaveBeenCalled();
  });
  it('purges moderated details and private reply/report drafts', () => {
    const { service: s, port } = setup();
    s.select('p1');
    s.editReply('Private unsent reply');
    s.chooseReport('comment', 'c1');
    s.editReport({ reasonKey: 'approved-reason', explanation: 'Private report' });
    port.readComments.mockReturnValue(
      of({ ...thread(), post: { ...post(), visibility: 'hidden' } }),
    );
    s.loadComments();
    expect(s.selected()?.body).toBeNull();
    expect(s.feed()?.items[0].body).toBeNull();
    expect(s.thread()).toBeNull();
    expect(s.replyDraft()).toBe('');
    expect(s.reportDraft().explanation).toBe('');
  });
  for (const status of [401, 403])
    it('clears protected state on authorization loss ' + status, () => {
      const { service: s, port } = setup();
      draft(s);
      port.readPosts.mockReturnValue(throwError(() => ({ status })));
      s.refreshFeed();
      expect(s.feed()).toBeNull();
      expect(s.draft().body).toBe('');
      expect(s.state()).toBe('denied');
    });
  it('clears and cancels a synchronous-preflight pending mutation on logout', () => {
    const { service: s, port } = setup();
    const pending = new Subject<unknown>();
    port.createPost.mockReturnValue(pending);
    draft(s);
    s.submitPost();
    expect(pending.observed).toBe(true);
    TestBed.inject(SessionLifecycle).ended.next();
    expect(pending.observed).toBe(false);
    expect(s.feed()).toBeNull();
    expect(s.draft().body).toBe('');
  });
  it('isolates switched accounts and ignores delayed data', () => {
    const { service: s, port, current } = setup();
    const late = new Subject<unknown>();
    port.readPosts.mockReturnValue(late);
    s.refreshFeed();
    draft(s);
    current.set(account('teacher-b'));
    TestBed.flushEffects();
    late.next(feed());
    expect(s.feed()).toBeNull();
    expect(s.draft().body).toBe('');
    expect(s.state()).toBe('invalid');
  });
  it('cancels obsolete filter requests', () => {
    const { service: s, port } = setup();
    const late = new Subject<unknown>();
    port.readPosts.mockReturnValueOnce(late);
    s.refreshFeed();
    s.filter({ subjectId: 'physics', medium: null, cursor: null });
    expect(late.observed).toBe(false);
    late.next(feed());
    expect(s.query().subjectId).toBe('physics');
    expect(s.feed()?.items).toEqual([]);
  });
  it('does not persist protected drafts', () => {
    const { service: s } = setup();
    const local = vi.spyOn(Storage.prototype, 'setItem');
    draft(s);
    s.select('p1');
    s.editReply('Private reply');
    s.chooseReport('post', 'p1');
    s.editReport({ explanation: 'Private report' });
    expect(local).not.toHaveBeenCalled();
  });
});
describe('Teacher forum presentation', () => {
  it('renders unavailable state instead of fabricated content', () => {
    setup(false);
    const f = TestBed.createComponent(CommunityPageComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Community integration is unavailable.');
    expect(f.nativeElement.querySelector('.post-card')).toBeNull();
  });
  it('renders safe public identities and scopes loaded search', () => {
    setup();
    const f = TestBed.createComponent(CommunityPageComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Synthetic Tutor');
    expect(f.nativeElement.textContent).toContain('Verified teacher');
    expect(f.nativeElement.textContent).toContain('Search this loaded page only');
    expect(f.nativeElement.textContent).not.toContain('must-not-escape');
    expect(f.nativeElement.querySelector('a[href^="mailto:"]')).toBeNull();
  });
  it('renders malicious markup as inert text without external links', () => {
    const { service: s, port } = setup();
    port.readPosts.mockReturnValue(
      of({
        ...feed(),
        items: [{ ...post(), body: '<img src=x onerror=alert(1)> javascript:alert(1)' }],
      }),
    );
    s.refreshFeed();
    const f = TestBed.createComponent(CommunityPageComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('<img src=x');
    expect(f.nativeElement.querySelector('img')).toBeNull();
    expect(f.nativeElement.querySelector('a[href^="javascript:"]')).toBeNull();
  });
  for (const language of ['en', 'ta', 'si'])
    it('localizes UI while preserving original UGC ' + language, () => {
      setup();
      TestBed.inject(LanguagePreference).set(language);
      const f = TestBed.createComponent(CommunityPageComponent);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Discuss cell division safely.');
      expect(f.nativeElement.querySelector('h1').textContent).toBe(
        language === 'en'
          ? 'Community Forum'
          : language === 'ta'
            ? 'சமூகக் கலந்துரையாடல்'
            : 'ප්‍රජා සංසදය',
      );
    });
  it('shows empty and loading states distinctly', () => {
    const { service: s, port } = setup();
    port.readPosts.mockReturnValue(of({ ...feed(), items: [], total: 0, next: null }));
    s.refreshFeed();
    const f = TestBed.createComponent(CommunityPageComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('No authorized discussions match these filters.');
    port.readPosts.mockReturnValue(NEVER);
    s.refreshFeed();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Loading authorized academic discussions');
  });
});

describe('Teacher forum accessibility and revocation regressions', () => {
  it('requires one Teacher route and navigation item', async () => {
    const { routes } = await import('./teacher.routes');
    const { navigation } = await import('./navigation');
    expect(routes.filter((r) => r.path === 'community')).toHaveLength(1);
    expect(navigation.filter((r) => r.path === 'community')).toEqual([
      { path: 'community', label: 'Community Forum', roles: ['teacher'] },
    ]);
  });
  it('purges inaccessible post text from the feed on a discussion denial', () => {
    const { service: s, port } = setup();
    port.readComments.mockReturnValue(throwError(() => ({ status: 403 })));
    s.select('p1');
    expect(s.selected()).toBeNull();
    expect(s.feed()?.items).toEqual([]);
    expect(s.select('p1')).toBe(false);
  });
  it('purges a report draft when the unselected target becomes hidden', () => {
    const { service: s, port } = setup();
    s.chooseReport('post', 'p1');
    s.editReport({ explanation: 'Confidential explanation' });
    port.readPosts.mockReturnValue(
      of({ ...feed(), items: [{ ...post(), visibility: 'removed' }] }),
    );
    s.refreshFeed();
    expect(s.reportTarget()).toBeNull();
    expect(s.reportDraft().explanation).toBe('');
  });
  it('purges stale canonical receipt text after moderation', () => {
    const { service: s, port } = setup();
    s.select('p1');
    port.reply.mockImplementation((i, o) => of(receipt(i, o)));
    s.editReply('Academic reply');
    s.submitReply();
    expect(s.receipt()).not.toBeNull();
    port.readComments.mockReturnValue(
      of({ ...thread(), post: { ...post(), visibility: 'hidden' } }),
    );
    s.loadComments();
    expect(s.receipt()).toBeNull();
  });
  it('times out a mutation into an uncertain lock without replay', async () => {
    vi.useFakeTimers();
    const { service: s, port } = setup();
    draft(s);
    s.submitPost();
    await vi.advanceTimersByTimeAsync(15001);
    expect(s.operation()).toBe('uncertain');
    s.submitPost();
    expect(port.createPost).toHaveBeenCalledTimes(1);
  });
  it('supports report review, focus, edit, Escape-style close and private acknowledgement', () => {
    const { service: s, port } = setup();
    const f = TestBed.createComponent(CommunityPageComponent);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    for (const d of Array.from(root.querySelectorAll('dialog'))) {
      d.showModal = () => {
        d.setAttribute('open', '');
        d.querySelector('button')?.focus();
      };
      d.close = () => {
        d.removeAttribute('open');
        d.dispatchEvent(new Event('close'));
      };
    }
    (root.querySelector('.post-card .secondary') as HTMLButtonElement).click();
    f.detectChanges();
    const select = root.querySelector('dialog[open] select') as HTMLSelectElement;
    select.value = 'approved-reason';
    select.dispatchEvent(new Event('change'));
    f.detectChanges();
    const explanation = root.querySelector('dialog[open] textarea') as HTMLTextAreaElement;
    explanation.value = 'Synthetic confidential report';
    explanation.dispatchEvent(new Event('input'));
    f.detectChanges();
    root
      .querySelector('dialog[open] form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    f.detectChanges();
    expect(port.report).not.toHaveBeenCalled();
    expect(document.activeElement?.textContent).toBe('Confirm private report');
    expect(root.querySelector('.post-card')?.textContent).not.toContain('confidential report');
    const review = root.querySelector('.report-review')!;
    const buttons = review.querySelectorAll('button');
    (buttons[1] as HTMLButtonElement).click();
    f.detectChanges();
    expect(document.activeElement?.tagName).toBe('SELECT');
    root
      .querySelector('dialog[open] form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    f.detectChanges();
    port.report.mockImplementation((i, o) => of(receipt(i, o)));
    (root.querySelector('.report-review button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(port.report).toHaveBeenCalledTimes(1);
    expect(s.operation()).toBe('confirmed');
    expect(s.reportDraft().explanation).toBe('');
    expect(root.querySelector('dialog[open]')).toBeNull();
  });
});

it('clears private forum state when the existing Teacher session expires', () => {
  vi.useFakeTimers();
  const { service: s, current } = setup();
  current.set({ ...account(), expiresAt: Date.now() + 1000 });
  TestBed.flushEffects();
  draft(s);
  expect(s.draft().body).not.toBe('');
  vi.advanceTimersByTime(60001);
  TestBed.flushEffects();
  expect(s.state()).toBe('unauthorized');
  expect(s.feed()).toBeNull();
  expect(s.draft().body).toBe('');
});

it('cancels stale comment reads when feed moderation revokes the selected post', () => {
  const { service: s, port } = setup();
  const late = new Subject<unknown>();
  port.readComments.mockReturnValue(late);
  s.select('p1');
  expect(late.observed).toBe(true);
  port.readPosts.mockReturnValue(of({ ...feed(), items: [{ ...post(), visibility: 'removed' }] }));
  s.refreshFeed();
  expect(late.observed).toBe(false);
  late.next(thread());
  expect(s.selected()?.body).toBeNull();
  expect(s.thread()).toBeNull();
  expect(s.canReply()).toBe(false);
});
