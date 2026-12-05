import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { EMPTY, NEVER, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Session } from '@ur/models/session';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import en from '../../../../public/i18n/en.json';
import { TeacherNotifications } from './teacher-notifications.service';
import {
  NoticeInbox,
  NoticePreferences,
  NoticeQuery,
  TeacherNotice,
  TeacherNotificationsPort,
  TEACHER_NOTIFICATIONS_PORT,
  emptyNoticeQuery,
  noticeInbox,
  teacherNotice,
  noticeAction,
  noticeRoute,
  noticePreferences,
  preferenceChanges,
  noticeReadReceipt,
  preferenceReceipt,
  validNoticeQuery,
} from './teacher-notifications.model';
import { NotificationsPageComponent } from './notifications/pages/notifications.component';
import { NotificationBellComponent } from './notification-bell.component';
import { notificationTranslations } from './teacher-notification-translations';
import { tutorTranslations } from './tutor-translations';

// Synthetic unit fixtures only. No live provider, event generation or guessed HTTP endpoint.
const session = (id = 'teacher-a'): Session => ({
  role: 'teacher',
  accessToken: 'synthetic-token',
  identity: { id, email: id + '@example.invalid' },
});
const notice = (id = 'notice-1', read = false): TeacherNotice => ({
  id,
  recipientId: 'teacher-a',
  category: 'class',
  createdAt: id === 'notice-1' ? '2026-11-30T05:00:00Z' : '2026-11-29T05:00:00Z',
  readAt: read ? '2026-11-30T06:00:00Z' : null,
  version: read ? 'read-v2' : 'unread-v1',
  eventReference: 'synthetic-class',
  action: { authorized: true, destination: 'classes', reference: 'synthetic-class' },
  content: {
    en: {
      title: 'Synthetic class update',
      summary: 'A safe synthetic summary',
      body: 'Synthetic detail text',
    },
    ta: {
      title: 'சோதனை வகுப்புத் தகவல்',
      summary: 'பாதுகாப்பான சோதனைச் சுருக்கம்',
      body: 'சோதனை விவர உரை',
    },
    si: { title: 'පරීක්ෂණ පන්ති යාවත්කාලීනය', summary: 'ආරක්ෂිත පරීක්ෂණ සාරාංශය', body: 'පරීක්ෂණ විස්තර පෙළ' },
  },
});
function inbox(q = emptyNoticeQuery(), read = false): NoticeInbox {
  let items = [notice('notice-1', read), notice('notice-2', true)];
  if (q.read === 'read') items = items.filter((i) => i.readAt !== null);
  if (q.read === 'unread') items = items.filter((i) => i.readAt === null);
  if (q.category) items = items.filter((i) => i.category === q.category);
  return {
    ownerId: 'teacher-a',
    authorized: true,
    revision: read ? 2 : 1,
    asOf: '2026-11-30T07:00:00Z',
    query: { ...q },
    items,
    total: 25,
    next: q.cursor ? null : 'page-2',
    complete: false,
    count: { scope: 'entire-inbox', value: read ? 3 : 4, revision: read ? 2 : 1 },
    categories: ['class', 'account', 'finance', 'unknown'],
  };
}
const prefs = (): NoticePreferences => ({
  ownerId: 'teacher-a',
  authorized: true,
  version: 'prefs-v1',
  items: [
    {
      key: 'mandatory-account',
      category: 'account',
      channel: 'in-app',
      enabled: true,
      mandatory: true,
      editable: false,
    },
    {
      key: 'optional-class',
      category: 'class',
      channel: 'email',
      enabled: false,
      mandatory: false,
      editable: true,
    },
    {
      key: 'readonly-finance',
      category: 'finance',
      channel: 'in-app',
      enabled: true,
      mandatory: false,
      editable: false,
    },
  ],
});
const readReceipt = (id: string, version: string, operationId: string, outcome = 'read') => ({
  ownerId: 'teacher-a',
  authorized: true,
  id,
  expectedVersion: version,
  operationId,
  outcome,
  readAt: outcome === 'read' ? '2026-11-30T06:00:00Z' : null,
  version: outcome === 'read' ? 'read-v2' : null,
  revision: 2,
  count: { scope: 'entire-inbox', value: 3, revision: 2 },
});
function setup(
  available = true,
  authenticated = true,
  overrides: Partial<TeacherNotificationsPort> = {},
) {
  const current = signal<Session | null>(authenticated ? session() : null);
  const read = vi.fn((q: Readonly<NoticeQuery>) => of<unknown>(inbox({ ...q })));
  const mark = vi.fn(
    (_id: string, _version: string, _op: string) => NEVER as import('rxjs').Observable<unknown>,
  );
  const reconcile = vi.fn(
    (_id: string, _op: string) => NEVER as import('rxjs').Observable<unknown>,
  );
  const prefRead = vi.fn(() => of<unknown>(prefs()));
  const save = vi.fn(
    (_version: string, _changes: readonly { key: string; enabled: boolean }[], _op: string) =>
      NEVER as import('rxjs').Observable<unknown>,
  );
  const prefReconcile = vi.fn((_op: string) => NEVER as import('rxjs').Observable<unknown>);
  const port: TeacherNotificationsPort = {
    capabilities: { readFilter: true, categoryFilter: true, dates: true, pagination: true },
    readInbox: read,
    markRead: mark,
    reconcileRead: reconcile,
    readPreferences: prefRead,
    savePreferences: save,
    reconcilePreferences: prefReconcile,
    ...overrides,
  };
  TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({ langs: { en }, preloadLangs: true })],
    providers: [
      provideRouter([
        { path: 'teacher/notifications', component: NotificationsPageComponent },
        {
          path: 'teacher/classes',
          component: NotificationsPageComponent,
          canActivate: [() => false],
        },
      ]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: SessionService,
        useValue: {
          current,
          previewRole: () => (authenticated ? null : 'teacher'),
          hasRole: () => validTeacherSession(current()),
        },
      },
      { provide: TEACHER_NOTIFICATIONS_PORT, useValue: available ? port : null },
    ],
  });
  const notices = TestBed.inject(TeacherNotifications);
  TestBed.flushEffects();
  return { notices, current, read, mark, reconcile, prefRead, save, prefReconcile, port };
}
afterEach(() => {
  TestBed.inject(HttpTestingController, null)?.verify();
  vi.restoreAllMocks();
  sessionStorage.removeItem('ur-guru.tutor-language');
});
function dialogMock(root: HTMLElement) {
  const d = root.querySelector('dialog')!;
  d.showModal = () => {
    d.open = true;
  };
  d.close = () => {
    d.open = false;
    d.dispatchEvent(new Event('close'));
  };
  return d;
}

describe('Notification normalization and safe destinations', () => {
  it('keeps owned safe records, read evidence and authoritative global count', () => {
    const n = noticeInbox(inbox(), 'teacher-a', emptyNoticeQuery())!;
    expect(n.items.length).toBe(2);
    expect(n.count!.value).toBe(4);
    expect(n.items[0].readAt).toBeNull();
    expect(n.items[1].readAt).not.toBeNull();
  });
  it.each([
    [
      'foreign owner',
      (p: NoticeInbox) => {
        p.ownerId = 'other';
      },
    ],
    [
      'foreign recipient',
      (p: NoticeInbox) => {
        p.items[0].recipientId = 'other';
      },
    ],
    [
      'duplicate IDs',
      (p: NoticeInbox) => {
        p.items.push(p.items[0]);
      },
    ],
    [
      'bad date',
      (p: NoticeInbox) => {
        p.items[0].createdAt = '2026-02-30T00:00:00Z';
      },
    ],
    [
      'invalid read date',
      (p: NoticeInbox) => {
        p.items[0].readAt = '2025-01-01T00:00:00Z';
      },
    ],
    [
      'bad order',
      (p: NoticeInbox) => {
        p.items.reverse();
      },
    ],
    [
      'stale query',
      (p: NoticeInbox) => {
        p.query.read = 'read';
      },
    ],
    [
      'wrong count scope',
      (p: NoticeInbox) => {
        (p.count as any).scope = 'loaded-page';
      },
    ],
    [
      'wrong count revision',
      (p: NoticeInbox) => {
        p.count!.revision = 0;
      },
    ],
    [
      'negative count',
      (p: NoticeInbox) => {
        p.count!.value = -1;
      },
    ],
    [
      'impossible total',
      (p: NoticeInbox) => {
        p.total = 0;
      },
    ],
    [
      'false completeness',
      (p: NoticeInbox) => {
        p.complete = true;
      },
    ],
    [
      'unauthorized',
      (p: NoticeInbox) => {
        (p as any).authorized = false;
      },
    ],
    [
      'missing copy',
      (p: NoticeInbox) => {
        p.items[0].content = { en: null, ta: null, si: null };
      },
    ],
  ] as const)('rejects %s', (_name, change) => {
    const p = inbox();
    change(p);
    expect(noticeInbox(p, 'teacher-a', emptyNoticeQuery())).toBeNull();
  });
  it('derives a count only for an explicitly complete unfiltered authoritative inbox', () => {
    const p = inbox();
    p.next = null;
    p.total = p.items.length;
    p.complete = true;
    p.count = null;
    expect(noticeInbox(p, 'teacher-a', emptyNoticeQuery())!.count!.value).toBe(1);
    p.items = [];
    p.total = 0;
    expect(noticeInbox(p, 'teacher-a', emptyNoticeQuery())!.count!.value).toBe(0);
  });
  it('keeps unknown count distinct from zero on partial and filtered pages', () => {
    const p = inbox();
    p.count = null;
    expect(noticeInbox(p, 'teacher-a', emptyNoticeQuery())!.count).toBeNull();
    const q = { ...emptyNoticeQuery(), read: 'unread' as const };
    const filtered = inbox(q);
    filtered.next = null;
    filtered.total = 1;
    filtered.complete = true;
    filtered.count = null;
    expect(noticeInbox(filtered, 'teacher-a', q)!.count).toBeNull();
  });
  it('rejects mismatched filter records and cursor loops', () => {
    const q = { ...emptyNoticeQuery(), read: 'read' as const, cursor: 'same' };
    const p = inbox(q);
    p.items = [notice()];
    p.next = 'same';
    expect(noticeInbox(p, 'teacher-a', q)).toBeNull();
    p.next = null;
    expect(noticeInbox(p, 'teacher-a', q)).toBeNull();
  });
  it('uses generic presentation without inferred action for unknown event types', () => {
    const n = notice();
    (n as any).category = 'unmapped-provider-event';
    const parsed = teacherNotice(n, 'teacher-a')!;
    expect(parsed.category).toBe('unknown');
    expect(parsed.action).toBeNull();
  });
  it('strips private payload fields and preserves only explicit safe language copies', () => {
    const n = notice();
    Object.assign(n, {
      token: 'secret',
      nic: 'secret',
      bankAccount: 'secret',
      safeguardingEvidence: 'secret',
    });
    n.content.ta = null;
    const parsed = teacherNotice(n, 'teacher-a')!;
    expect(JSON.stringify(parsed)).not.toContain('secret');
    expect(parsed.content.ta).toBeNull();
  });
  it.each([
    'javascript:alert(1)',
    'https://evil.invalid',
    '/admin/payouts',
    '/student/classes',
    '//evil.invalid',
    '../../admin',
    'data:text/html,x',
  ])('rejects unsafe destination %s', (destination) => {
    expect(noticeAction({ authorized: true, destination, reference: null })).toBeNull();
    expect(
      noticeRoute({ authorized: true, destination: destination as any, reference: null }),
    ).toBeNull();
  });
  it('rejects URL/query payloads and unsafe references even on allowlisted actions', () => {
    expect(
      noticeAction({
        authorized: true,
        destination: 'live',
        reference: 'id',
        url: 'https://evil.invalid',
      }),
    ).toBeNull();
    expect(noticeAction({ authorized: true, destination: 'live', reference: '../id' })).toBeNull();
    expect(
      noticeAction({ authorized: false, destination: 'earnings', reference: null }),
    ).toBeNull();
  });
  it.each([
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
  ] as const)('maps %s only to existing Teacher landing routes', (destination) => {
    const target = noticeRoute({ authorized: true, destination, reference: 'owned-reference' })!;
    expect(target.path.startsWith('/teacher/')).toBe(true);
    expect(JSON.stringify(target)).not.toMatch(/owned-reference|token|join|admin|student/);
  });
  it.each([
    { from: '2026-02-30', to: '2026-03-01' },
    { from: '2026-12-01', to: '2026-11-01' },
    { from: '2026-11-01', to: null },
  ])('validates complete date range %j', (range) => {
    expect(validNoticeQuery({ ...emptyNoticeQuery(), ...range })).toBe(false);
  });
  it('rejects disabled mandatory settings and malformed preference metadata', () => {
    const p = prefs();
    p.items[0].enabled = false;
    expect(noticePreferences(p, 'teacher-a')).toBeNull();
    p.items[0].enabled = true;
    p.items[0].editable = true;
    expect(noticePreferences(p, 'teacher-a')).toBeNull();
  });
  it('rejects duplicate, foreign and unknown preference changes', () => {
    const p = prefs();
    expect(preferenceChanges(p, [{ key: 'mandatory-account', enabled: false }])).toBe(false);
    expect(preferenceChanges(p, [{ key: 'foreign', enabled: true }])).toBe(false);
    expect(
      preferenceChanges(p, [
        { key: 'optional-class', enabled: true },
        { key: 'optional-class', enabled: true },
      ]),
    ).toBe(false);
    expect(preferenceChanges(p, [{ key: 'optional-class', enabled: true }])).toBe(true);
  });
  it('requires read receipts to echo own operation, item/version and non-stale revision', () => {
    const r = readReceipt('notice-1', 'unread-v1', 'op');
    expect(
      noticeReadReceipt(r, 'teacher-a', 'notice-1', 'op', 'unread-v1', 1, notice().createdAt),
    ).not.toBeNull();
    for (const change of [
      { id: 'other' },
      { operationId: 'foreign' },
      { ownerId: 'other' },
      { revision: 0 },
      { readAt: null },
      { expectedVersion: 'wrong' },
    ])
      expect(
        noticeReadReceipt(
          { ...r, ...change },
          'teacher-a',
          'notice-1',
          'op',
          'unread-v1',
          1,
          notice().createdAt,
        ),
      ).toBeNull();
  });
  it('validates saved preference values and preserves mandatory options', () => {
    const before = prefs(),
      updated = prefs();
    updated.version = 'prefs-v2';
    updated.items[1].enabled = true;
    const r = {
      ownerId: 'teacher-a',
      authorized: true,
      operationId: 'op',
      expectedVersion: before.version,
      outcome: 'saved',
      preferences: updated,
    };
    expect(
      preferenceReceipt(r, 'teacher-a', 'op', before, [{ key: 'optional-class', enabled: true }]),
    ).not.toBeNull();
    updated.items[0].enabled = false;
    expect(
      preferenceReceipt(r, 'teacher-a', 'op', before, [{ key: 'optional-class', enabled: true }]),
    ).toBeNull();
  });
});

describe('Shared notification state and mutations', () => {
  it('keeps every API gated and sends no speculative HTTP or Admin request', () => {
    const { notices, read, mark, save } = setup(false);
    notices.refresh();
    notices.markRead('notice-1');
    notices.loadPreferences();
    notices.savePreferences();
    expect(notices.state()).toBe('unavailable');
    expect(notices.unreadCount()).toBeNull();
    expect(read).not.toHaveBeenCalled();
    expect(mark).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });
  it('does not authorize preview, Student or expired sessions', () => {
    const { notices, current, read } = setup(true, false);
    notices.refresh();
    expect(read).not.toHaveBeenCalled();
    current.set({ ...session(), role: 'student' });
    TestBed.flushEffects();
    notices.refresh();
    expect(read).not.toHaveBeenCalled();
    current.set({ ...session(), expiresAt: Date.now() - 1 });
    TestBed.flushEffects();
    expect(notices.state()).toBe('unauthorized');
    expect(read).not.toHaveBeenCalled();
  });
  it('passes only a frozen own-inbox query with no recipient ID', () => {
    const { read } = setup();
    expect(Object.isFrozen(read.mock.calls[0][0])).toBe(true);
    expect(Object.keys(read.mock.calls[0][0])).toEqual([
      'read',
      'category',
      'from',
      'to',
      'cursor',
    ]);
  });
  it('does not generate notifications or mutate read status when opening the bell/details', () => {
    const { notices, mark } = setup();
    expect(notices.select('notice-1')).toBe(true);
    expect(notices.selected()!.readAt).toBeNull();
    expect(mark).not.toHaveBeenCalled();
    expect(notices.select('arbitrary')).toBe(false);
  });
  it('uses backend filtering and next/back pagination without summing loaded unread records', () => {
    const { notices, read } = setup();
    expect(notices.unreadCount()).toBe(4);
    expect(notices.filter({ ...emptyNoticeQuery(), read: 'unread', category: 'class' })).toBe(true);
    expect(read.mock.calls.at(-1)![0].read).toBe('unread');
    expect(notices.inbox()!.items.length).toBe(1);
    expect(notices.unreadCount()).toBe(4);
    notices.next();
    expect(notices.query().cursor).toBe('page-2');
    notices.back();
    expect(notices.query().cursor).toBeNull();
    notices.next();
    expect(notices.query().cursor).toBe('page-2');
  });
  it('blocks invalid and unsupported filters without reads', () => {
    const { notices, read, port } = setup();
    const n = read.mock.calls.length;
    expect(notices.filter({ ...emptyNoticeQuery(), category: 'demo' })).toBe(false);
    expect(notices.filter({ ...emptyNoticeQuery(), from: 'bad', to: 'bad' })).toBe(false);
    port.capabilities.readFilter = false;
    expect(notices.filter({ ...emptyNoticeQuery(), read: 'read' })).toBe(false);
    expect(read).toHaveBeenCalledTimes(n);
  });
  it('clears old account content immediately and ignores delayed account responses', () => {
    const { notices, current, read } = setup();
    notices.select('notice-1');
    const late = new Subject<unknown>();
    read.mockReturnValue(late);
    notices.refresh();
    current.set(session('teacher-b'));
    expect(notices.inbox()).toBeNull();
    expect(notices.selected()).toBeNull();
    expect(notices.unreadCount()).toBeNull();
    TestBed.flushEffects();
    late.next(inbox());
    expect(notices.inbox()).toBeNull();
    expect(notices.state()).toBe('invalid');
  });
  it('clears all notification, preference and operation state on logout', () => {
    const { notices, read, mark } = setup();
    notices.loadPreferences();
    notices.editPreference('optional-class', true);
    notices.select('notice-1');
    notices.markRead('notice-1');
    TestBed.inject(SessionLifecycle).ended.next();
    expect(notices.inbox()).toBeNull();
    expect(notices.preferences()).toBeNull();
    expect(notices.selected()).toBeNull();
    expect(notices.preferenceDraft()).toEqual({});
    const n = read.mock.calls.length;
    notices.refresh();
    notices.markRead('notice-1');
    expect(read).toHaveBeenCalledTimes(n);
    expect(mark).toHaveBeenCalledTimes(1);
  });
  it.each([401, 403])('clears and locks authorization failure %s', (status) => {
    const { notices, read } = setup();
    read.mockReturnValue(throwError(() => ({ status, message: 'private' })));
    notices.refresh();
    expect(notices.state()).toBe('denied');
    expect(notices.unreadCount()).toBeNull();
    const n = read.mock.calls.length;
    notices.refresh();
    expect(read).toHaveBeenCalledTimes(n);
  });
  it('handles empty, malformed and failed reads with safe retry', () => {
    const { notices, read } = setup();
    read.mockReturnValue(EMPTY);
    notices.refresh();
    expect(notices.state()).toBe('invalid');
    read.mockReturnValue(of({}));
    notices.refresh();
    expect(notices.state()).toBe('invalid');
    read.mockReturnValue(throwError(() => Error('secret')));
    notices.refresh();
    expect(notices.state()).toBe('error');
    read.mockImplementation((q) => of(inbox({ ...q })));
    notices.refresh();
    expect(notices.state()).toBe('ready');
  });
  it('does not optimistically mark read and prevents duplicate clicks', () => {
    const { notices, mark } = setup();
    notices.markRead('foreign');
    expect(mark).not.toHaveBeenCalled();
    notices.markRead('notice-2');
    expect(mark).not.toHaveBeenCalled();
    notices.markRead('notice-1');
    notices.markRead('notice-1');
    expect(mark).toHaveBeenCalledTimes(1);
    expect(notices.readState()).toBe('pending');
    expect(notices.inbox()!.items[0].readAt).toBeNull();
    expect(notices.unreadCount()).toBeNull();
  });
  it('confirms an exact owned receipt then reconciles the authoritative list/count', () => {
    const { notices, read, mark } = setup();
    const response = new Subject<unknown>();
    mark.mockReturnValue(response);
    notices.select('notice-1');
    notices.markRead('notice-1');
    const [id, version, op] = mark.mock.calls[0];
    read.mockImplementation((q) => of(inbox({ ...q }, true)));
    response.next(readReceipt(id, version, op));
    expect(notices.readState()).toBe('confirmed');
    expect(notices.selected()!.readAt).not.toBeNull();
    expect(notices.unreadCount()).toBe(3);
    expect(notices.inbox()!.items[0].readAt).not.toBeNull();
    notices.markRead('notice-1');
    expect(mark).toHaveBeenCalledTimes(1);
  });
  it('prevents an outdated inbox from overwriting newer confirmed read status', () => {
    const { notices, mark } = setup();
    const response = new Subject<unknown>();
    mark.mockReturnValue(response);
    notices.select('notice-1');
    notices.markRead('notice-1');
    response.next(readReceipt(...mark.mock.calls[0]));
    expect(notices.readState()).toBe('confirmed');
    expect(notices.state()).toBe('invalid');
    expect(notices.inbox()).toBeNull();
    expect(notices.selected()!.readAt).not.toBeNull();
  });
  it('locks ambiguous failures and never automatically replays mark-read', () => {
    const { notices, mark, reconcile } = setup();
    mark.mockReturnValue(throwError(() => ({ status: 503 })));
    notices.markRead('notice-1');
    expect(notices.readState()).toBe('uncertain');
    notices.markRead('notice-1');
    notices.refresh();
    expect(mark).toHaveBeenCalledTimes(1);
    const [id, version, op] = mark.mock.calls[0];
    reconcile.mockReturnValue(of(readReceipt(id, version, op, 'not-applied')));
    notices.reconcileRead();
    expect(notices.readState()).toBe('not-applied');
    expect(mark).toHaveBeenCalledTimes(1);
  });
  it('keeps malformed receipts and empty mutation responses uncertain', () => {
    const { notices, mark, reconcile } = setup();
    mark.mockReturnValue(of({}));
    notices.markRead('notice-1');
    expect(notices.readState()).toBe('uncertain');
    reconcile.mockReturnValue(EMPTY);
    notices.reconcileRead();
    expect(notices.readState()).toBe('uncertain');
  });
  it('reconciles unknown read outcomes from an authorized read without a mutation replay', () => {
    const { notices, mark, reconcile, read } = setup();
    mark.mockReturnValue(throwError(() => Error('lost reply')));
    notices.markRead('notice-1');
    const [id, version, op] = mark.mock.calls[0];
    read.mockImplementation((q) => of(inbox({ ...q }, true)));
    reconcile.mockReturnValue(of(readReceipt(id, version, op)));
    notices.reconcileRead();
    expect(notices.readState()).toBe('confirmed');
    expect(notices.unreadCount()).toBe(3);
    expect(mark).toHaveBeenCalledTimes(1);
  });
  it('ignores mutation receipts after an account switch', () => {
    const { notices, current, mark } = setup();
    const reply = new Subject<unknown>();
    mark.mockReturnValue(reply);
    notices.markRead('notice-1');
    const args = mark.mock.calls[0];
    current.set(session('teacher-b'));
    TestBed.flushEffects();
    reply.next(readReceipt(...args));
    expect(notices.inbox()).toBeNull();
    expect(notices.readState()).toBe('idle');
  });
  it('cancels obsolete filter reads', () => {
    const { notices, read } = setup();
    const late = new Subject<unknown>();
    read.mockReturnValue(late);
    notices.refresh();
    read.mockImplementation((q) => of(inbox({ ...q })));
    notices.filter({ ...emptyNoticeQuery(), read: 'read' });
    late.next(inbox());
    expect(notices.query().read).toBe('read');
    expect(notices.inbox()!.items.every((n) => n.readAt !== null)).toBe(true);
  });
  it('never stores private notices or preferences in browser storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    const { notices } = setup();
    notices.loadPreferences();
    notices.select('notice-1');
    notices.editPreference('optional-class', true);
    expect(spy).not.toHaveBeenCalled();
  });
  it('only edits optional allowed preferences and cancels drafts without persistence', () => {
    const { notices, save } = setup();
    notices.loadPreferences();
    notices.editPreference('mandatory-account', false);
    notices.editPreference('readonly-finance', false);
    notices.editPreference('foreign', true);
    expect(notices.changes()).toEqual([]);
    notices.editPreference('optional-class', true);
    expect(notices.changes()).toEqual([{ key: 'optional-class', enabled: true }]);
    notices.cancelPreferences();
    expect(notices.changes()).toEqual([]);
    expect(save).not.toHaveBeenCalled();
  });
  it('deduplicates saves and acknowledges only exact confirmed preference values', () => {
    const { notices, save } = setup();
    notices.loadPreferences();
    notices.editPreference('optional-class', true);
    const reply = new Subject<unknown>();
    save.mockReturnValue(reply);
    notices.savePreferences();
    notices.savePreferences();
    expect(save).toHaveBeenCalledTimes(1);
    expect(notices.preferences()!.items[1].enabled).toBe(false);
    const [version, changes, op] = save.mock.calls[0];
    const updated = prefs();
    updated.version = 'prefs-v2';
    updated.items[1].enabled = true;
    reply.next({
      ownerId: 'teacher-a',
      authorized: true,
      expectedVersion: version,
      operationId: op,
      outcome: 'saved',
      preferences: updated,
    });
    expect(notices.saveState()).toBe('confirmed');
    expect(notices.preferences()!.items[1].enabled).toBe(true);
    expect(notices.changes()).toEqual([]);
    expect(Object.isFrozen(changes)).toBe(true);
  });
  it('locks failed preference saves until authorized reconciliation', () => {
    const { notices, save, prefReconcile } = setup();
    notices.loadPreferences();
    notices.editPreference('optional-class', true);
    save.mockReturnValue(throwError(() => Error('unknown')));
    notices.savePreferences();
    expect(notices.saveState()).toBe('uncertain');
    notices.cancelPreferences();
    notices.savePreferences();
    expect(save).toHaveBeenCalledTimes(1);
    const [version, _changes, op] = save.mock.calls[0];
    prefReconcile.mockReturnValue(
      of({
        ownerId: 'teacher-a',
        authorized: true,
        expectedVersion: version,
        operationId: op,
        outcome: 'not-applied',
        preferences: null,
      }),
    );
    notices.reconcilePreferences();
    expect(notices.saveState()).toBe('not-applied');
  });
  it('rejects malformed or unauthorized preference responses', () => {
    const { notices, prefRead } = setup();
    prefRead.mockReturnValue(of({ ...prefs(), ownerId: 'other' }));
    notices.loadPreferences();
    expect(notices.preferenceState()).toBe('invalid');
    expect(notices.preferences()).toBeNull();
    prefRead.mockReturnValue(throwError(() => ({ status: 403 })));
    notices.loadPreferences();
    expect(notices.preferenceState()).toBe('denied');
  });
});

describe('Notification UI, shared bell and accessibility', () => {
  it('renders accurate unavailable state in preview without a fake empty inbox', async () => {
    setup(false, false);
    const h = await RouterTestingHarness.create('/teacher/notifications');
    expect(h.routeNativeElement!.textContent).toContain('Sign in');
    expect(h.routeNativeElement!.textContent).toContain('Unread count unavailable');
    expect(h.routeNativeElement!.textContent).not.toContain('Your authorized inbox is empty.');
    expect(h.routeNativeElement!.querySelectorAll('.notice-list li').length).toBe(0);
  });
  it('renders owned records without marking them read merely on display', async () => {
    const { mark } = setup();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    expect(h.routeNativeElement!.textContent).toContain('Synthetic class update');
    expect(h.routeNativeElement!.querySelectorAll('.unread').length).toBe(1);
    expect(mark).not.toHaveBeenCalled();
  });
  it('distinguishes confirmed empty, no filter matches and unknown inbox size', async () => {
    const { notices, read } = setup();
    read.mockImplementation((q) =>
      of({ ...inbox({ ...q }), items: [], total: 0, next: null, complete: true, count: null }),
    );
    notices.refresh();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    expect(h.routeNativeElement!.textContent).toContain('Your authorized inbox is empty.');
    expect(notices.unreadCount()).toBe(0);
    notices.filter({ ...emptyNoticeQuery(), read: 'unread' });
    h.detectChanges();
    expect(h.routeNativeElement!.textContent).toContain('No notifications match');
    expect(notices.unreadCount()).toBeNull();
  });
  it('shows loading skeletons with no false empty state', async () => {
    const { notices, read } = setup();
    read.mockReturnValue(NEVER);
    notices.refresh();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    expect(h.routeNativeElement!.querySelectorAll('.notice-skeleton').length).toBe(3);
    expect(h.routeNativeElement!.textContent).not.toContain('Your authorized inbox is empty.');
  });
  it('renders malicious message text inertly without injecting HTML', async () => {
    const { notices, read } = setup();
    read.mockImplementation((q) => {
      const p = inbox({ ...q });
      p.items[0].content.en = {
        title: '<script>evil()</script>',
        summary: '<img src=x onerror=evil()>',
        body: '<a href="javascript:evil()">danger</a>',
      };
      return of(p);
    });
    notices.refresh();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    expect(h.routeNativeElement!.textContent).toContain('<img src=x onerror=evil()>');
    expect(h.routeNativeElement!.querySelector('script,img')).toBeNull();
    dialogMock(h.routeNativeElement!);
    h.routeNativeElement!.querySelector<HTMLButtonElement>('.notice-title')!.click();
    h.detectChanges();
    expect(h.routeNativeElement!.querySelector('dialog')!.textContent).toContain(
      'javascript:evil()',
    );
    expect(h.routeNativeElement!.querySelector('dialog a[href^="javascript"]')).toBeNull();
  });
  it('opens details from authorized loaded content without a detail API call', async () => {
    const { read, mark } = setup();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    const d = dialogMock(h.routeNativeElement!),
      n = read.mock.calls.length;
    h.routeNativeElement!.querySelector<HTMLButtonElement>('.notice-title')!.click();
    h.detectChanges();
    expect(d.open).toBe(true);
    expect(d.textContent).toContain('Synthetic detail text');
    d.close();
    h.detectChanges();
    expect(d.open).toBe(false);
    expect(read).toHaveBeenCalledTimes(n);
    expect(mark).not.toHaveBeenCalled();
  });
  it('does not bypass a destination guard', async () => {
    setup();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    expect(await TestBed.inject(Router).navigateByUrl('/teacher/classes')).toBe(false);
    expect(h.routeNativeElement!.querySelector('h1')!.textContent).toBe('Notifications');
  });
  it('shares one authoritative count between bell and inbox, with unique dialog labels', async () => {
    const { notices, read } = setup();
    const h = await RouterTestingHarness.create('/teacher/notifications');
    const bell = TestBed.createComponent(NotificationBellComponent);
    bell.detectChanges();
    const b2 = TestBed.createComponent(NotificationBellComponent);
    b2.detectChanges();
    expect(bell.nativeElement.querySelector('.notice-count').textContent).toBe('4');
    expect(h.routeNativeElement!.querySelector('.count-label strong')!.textContent).toBe('4');
    expect(bell.nativeElement.querySelector('h2').id).not.toBe(
      b2.nativeElement.querySelector('h2').id,
    );
    expect(read).toHaveBeenCalledTimes(1);
    expect(notices.unreadCount()).toBe(4);
  });
  it('keeps unknown badge separate from a confirmed zero', () => {
    const { notices, read } = setup();
    read.mockImplementation((q) => of({ ...inbox({ ...q }), count: null }));
    notices.refresh();
    const b = TestBed.createComponent(NotificationBellComponent);
    b.detectChanges();
    expect(b.nativeElement.querySelector('.notice-count')).toBeNull();
    expect(b.nativeElement.querySelector('button').getAttribute('aria-label')).toContain(
      'unavailable',
    );
    read.mockImplementation((q) =>
      of({ ...inbox({ ...q }), items: [], total: 0, next: null, complete: true, count: null }),
    );
    notices.refresh();
    b.detectChanges();
    expect(b.nativeElement.querySelector('.notice-count').textContent).toBe('0');
  });
  it.each(['en', 'ta', 'si'] as const)(
    'localizes UI in %s without silently substituting message content',
    async (language) => {
      const { notices, read } = setup();
      read.mockImplementation((q) => {
        const p = inbox({ ...q });
        p.items[0].content.ta = null;
        return of(p);
      });
      notices.refresh();
      TestBed.inject(LanguagePreference).set(language);
      const h = await RouterTestingHarness.create('/teacher/notifications');
      if (language === 'ta')
        expect(h.routeNativeElement!.textContent).toContain(
          notificationTranslations['Message unavailable in selected language.'][0],
        );
      if (language === 'si')
        expect(h.routeNativeElement!.textContent).toContain(notice().content.si!.title);
      for (const [key, value] of Object.entries(notificationTranslations)) {
        expect(value[0].trim()).not.toBe('');
        expect(value[1].trim()).not.toBe('');
        expect(tutorTranslations[key]).toBeDefined();
      }
    },
  );
});
@Component({
  imports: [PortalShellComponent],
  template: `<ur-portal-shell title="Other portal" basePath="/student" [items]="[]" />`,
})
class EmptyShellTest {}
@Component({
  imports: [PortalShellComponent],
  template: `<ur-portal-shell title="Teacher" basePath="/teacher" [items]="[]"
    ><button portal-actions type="button" (click)="clicks = clicks + 1">Projected Teacher action</button></ur-portal-shell
  >`,
})
class ProjectedShellTest { clicks = 0; }
it('keeps the shared shell action slot optional and empty for existing consumers', () => {
  setup();
  const empty = TestBed.createComponent(EmptyShellTest);
  empty.detectChanges();
  expect(empty.nativeElement.querySelector('ur-teacher-notification-bell')).toBeNull();
  expect(empty.nativeElement.textContent).not.toContain('Projected Teacher action');
  const projected = TestBed.createComponent(ProjectedShellTest);
  projected.detectChanges();
  expect(projected.nativeElement.querySelector('.actions').textContent).toContain(
    'Projected Teacher action',
  );
});
it('preserves projected action interaction for default Teacher shell consumers', () => {
  setup();
  const fixture = TestBed.createComponent(ProjectedShellTest);
  fixture.detectChanges();
  const action = fixture.nativeElement.querySelector('.actions button[portal-actions]') as HTMLButtonElement;
  expect(action.textContent).toContain('Projected Teacher action');
  action.click();
  expect(fixture.componentInstance.clicks).toBe(1);
});
it('allows an explicit header opt-out without imposing it on existing consumers', () => {
  setup();
  const fixture = TestBed.createComponent(PortalShellComponent);
  fixture.componentRef.setInput('title', 'Teacher');
  fixture.componentRef.setInput('basePath', '/teacher');
  fixture.componentRef.setInput('items', []);
  fixture.componentRef.setInput('showHeader', false);
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('.topbar')).toBeNull();
  expect(fixture.nativeElement.querySelector('main')).not.toBeNull();
  expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  fixture.componentRef.setInput('showHeader', true);
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('.topbar .actions')).not.toBeNull();
});
it('treats a timed-out read mutation as unknown and never replays it automatically', () => {
  vi.useFakeTimers();
  try {
    const { notices, mark } = setup();
    notices.markRead('notice-1');
    vi.advanceTimersByTime(15001);
    expect(notices.readState()).toBe('uncertain');
    expect(mark).toHaveBeenCalledTimes(1);
    notices.markRead('notice-1');
    expect(mark).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
it('reconciles a timed-out preference save without claiming premature success', () => {
  vi.useFakeTimers();
  try {
    const { notices, save, prefReconcile } = setup();
    notices.loadPreferences();
    notices.editPreference('optional-class', true);
    notices.savePreferences();
    vi.advanceTimersByTime(15001);
    expect(notices.saveState()).toBe('uncertain');
    expect(notices.preferences()!.items[1].enabled).toBe(false);
    const [version, _changes, operationId] = save.mock.calls[0],
      updated = prefs();
    updated.version = 'prefs-v2';
    updated.items[1].enabled = true;
    prefReconcile.mockReturnValue(
      of({
        ownerId: 'teacher-a',
        authorized: true,
        expectedVersion: version,
        operationId,
        outcome: 'saved',
        preferences: updated,
      }),
    );
    notices.reconcilePreferences();
    expect(notices.saveState()).toBe('confirmed');
    expect(notices.preferences()!.items[1].enabled).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
it('keeps mutations disabled until their approved read reconciliation is available', () => {
  const { notices, mark, save } = setup(true, true, {
    reconcileRead: undefined,
    reconcilePreferences: undefined,
  });
  expect(notices.readAvailable).toBe(false);
  expect(notices.preferencesSaveAvailable).toBe(false);
  notices.markRead('notice-1');
  notices.loadPreferences();
  notices.editPreference('optional-class', true);
  notices.savePreferences();
  expect(mark).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
});
it('keeps the preferences anchor on the existing notification route with the app base URL', async () => {
  setup();
  const h = await RouterTestingHarness.create('/teacher/notifications');
  const link = h.routeNativeElement!.querySelector<HTMLAnchorElement>(
    '.inbox-heading .notice-link',
  )!;
  expect(link.getAttribute('href')).toBe('/teacher/notifications#notification-preferences');
  link.click();
  await h.fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe('/teacher/notifications#notification-preferences');
});
