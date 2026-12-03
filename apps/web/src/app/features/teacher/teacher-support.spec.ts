import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { NEVER, EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Session } from '@ur/models/session';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { SupportCenterComponent } from './support/center/support-center.component';
import { TeacherSupport } from './teacher-support.service';
import {
  SupportContext,
  SupportKind,
  HistoryKind,
  SupportInput,
  SupportDraft,
  TEACHER_SUPPORT_PORT,
  supportKinds,
  supportContext,
  supportCase,
  supportPage,
  safetyDetail,
  supportReceipt,
  supportLength,
  validSupportInput,
} from './teacher-support.model';
// Synthetic fixtures only: no deployed DTOs, actual case references or real participants.
const account = (id = 'teacher-a'): Session => ({
  role: 'teacher',
  accessToken: 'synthetic-token',
  identity: { id, email: 'synthetic@example.invalid' },
});
const localized = (text: string) => ({ en: text, ta: 'சோதனை விளக்கம்', si: 'පරීක්ෂණ විස්තරය' });
const context = (): SupportContext => ({
  ownerId: 'teacher-a',
  authorized: true,
  revision: 'ctx1',
  channels: Object.fromEntries(
    supportKinds.map((kind) => [
      kind,
      {
        create: true,
        read: kind !== 'privacy',
        pagination: kind !== 'privacy',
        titleRequired: kind === 'support' || kind === 'complaint',
        titleLimit: { minimum: 3, maximum: 100, unit: 'unicode-codepoints' },
        descriptionLimit: { minimum: 3, maximum: 500, unit: 'unicode-codepoints' },
        categories: [
          {
            key: 'approved-issue',
            labels: localized('Synthetic approved issue'),
            purpose: kind === 'privacy' ? 'access' : null,
          },
        ],
        references: [
          { id: 'allowed-reference', labels: localized('Synthetic authorized reference') },
        ],
      },
    ]),
  ) as SupportContext['channels'],
  privacyNotice: localized('Synthetic approved privacy policy.'),
  safetyAlternative: null,
});
const row = (kind: HistoryKind = 'support') => ({
  ownerId: 'teacher-a',
  kind,
  id: 'case1',
  version: 'v1',
  reference: 'SYNTHETIC-REF-1',
  categoryKey: 'approved-issue',
  subject: 'Synthetic account help',
  status: 'under-review',
  statusConfirmed: true,
  createdAt: '2026-12-01T01:00:00Z',
  updatedAt: '2026-12-01T02:00:00Z',
  detailAllowed: true,
  details: {
    requesterVisible: true,
    description: 'Synthetic private description',
    responses: [
      {
        requesterVisible: true,
        redacted: true,
        text: 'Synthetic redacted Support response.',
        createdAt: '2026-12-01T02:00:00Z',
        staffEmail: 'never-show@example.invalid',
      },
    ],
    resolution: null,
  },
  evidence: 'SECRET EVIDENCE',
  internalNotes: 'SECRET NOTES',
  minorName: 'DO NOT EXPOSE',
});
const page = (kind: HistoryKind = 'support', cursor: string | null = null) => ({
  ownerId: 'teacher-a',
  authorized: true,
  contextRevision: 'ctx1',
  kind,
  cursor,
  revision: 'page1',
  items: [row(kind)],
  total: 25,
  next: cursor ? null : 'page2',
});
const safeDetail = () => ({
  ownerId: 'teacher-a',
  authorized: true,
  contextRevision: 'ctx1',
  id: 'case1',
  requestedVersion: 'v1',
  version: 'v2',
  reference: 'SYNTHETIC-REF-1',
  status: 'under-review',
  statusConfirmed: true,
  createdAt: '2026-12-01T01:00:00Z',
  updatedAt: '2026-12-01T02:00:00Z',
  updates: [
    {
      requesterVisible: true,
      redacted: true,
      text: 'Synthetic permitted status only.',
      createdAt: '2026-12-01T02:00:00Z',
    },
  ],
  evidence: 'SECRET EVIDENCE',
  witnesses: 'SECRET WITNESS',
});
const input = (kind: SupportKind = 'support'): SupportInput => ({
  kind,
  contextRevision: 'ctx1',
  categoryKey: 'approved-issue',
  title: kind === 'support' || kind === 'complaint' ? 'Synthetic request subject' : '',
  description: 'Synthetic request description',
  referenceId: null,
});
const receipt = (i: SupportInput, o: string, outcome = 'accepted') => ({
  ownerId: 'teacher-a',
  authorized: true,
  contextRevision: 'ctx1',
  operationId: o,
  input: structuredClone(i),
  outcome,
  acknowledged: outcome === 'accepted',
  reference: outcome === 'accepted' ? 'SYNTHETIC-NEW-REF' : null,
  createdAt: outcome === 'accepted' ? '2026-12-01T03:00:00Z' : null,
});
function setup(enabled = true, reconciliation = true) {
  const current = signal<Session | null>(account());
  const port = {
    readContext: vi.fn(() => of<unknown>(context())),
    readOwn: vi.fn((k: HistoryKind, _r: string, c: string | null) => of<unknown>(page(k, c))),
    readSafety: vi.fn(() => of<unknown>(safeDetail())),
    submit: vi.fn(
      (_i: Readonly<SupportInput>, _o: string) => NEVER as import('rxjs').Observable<unknown>,
    ),
    reconcile: vi.fn(() => NEVER as import('rxjs').Observable<unknown>),
  };
  if (!reconciliation) delete (port as any).reconcile;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: SessionService, useValue: { current, previewRole: signal(null) } },
      { provide: TEACHER_SUPPORT_PORT, useValue: enabled ? port : null },
    ],
  });
  const service = TestBed.inject(TeacherSupport);
  TestBed.flushEffects();
  return { service, port, current };
}
function draft(s: TeacherSupport, kind: SupportKind = 'support') {
  s.choose(kind);
  const i = input(kind);
  s.edit({
    categoryKey: i.categoryKey,
    title: i.title,
    description: i.description,
    referenceId: i.referenceId,
  });
}
function dialogs(root: HTMLElement) {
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
}
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  sessionStorage.removeItem('ur-guru.tutor-language');
});
describe('T22 normalized confidential boundaries', () => {
  it('accepts independently approved access without class or application prerequisites', () => {
    const c = supportContext(
      { ...context(), applicationStatus: 'awaiting-approval', classes: [] },
      'teacher-a',
    )!;
    expect(c.channels.support?.create).toBe(true);
    expect(JSON.stringify(c)).not.toContain('applicationStatus');
  });
  for (const invalid of [
    'owner',
    'authorized',
    'missing-channel',
    'duplicate-category',
    'duplicate-reference',
    'privacy-history',
    'purpose',
    'policy-unit',
    'alternative',
  ])
    it('rejects malformed access metadata ' + invalid, () => {
      const c: any = context();
      if (invalid === 'owner') c.ownerId = 'other';
      if (invalid === 'authorized') c.authorized = false;
      if (invalid === 'missing-channel') delete c.channels.safety;
      if (invalid === 'duplicate-category')
        c.channels.support.categories.push(c.channels.support.categories[0]);
      if (invalid === 'duplicate-reference')
        c.channels.support.references.push(c.channels.support.references[0]);
      if (invalid === 'privacy-history') c.channels.privacy.read = true;
      if (invalid === 'purpose') c.channels.privacy.categories[0].purpose = 'delete-immediately';
      if (invalid === 'policy-unit') c.channels.support.descriptionLimit.unit = 'bytes';
      if (invalid === 'alternative')
        c.safetyAlternative = { approved: false, labels: localized('Not approved') };
      expect(supportContext(c, 'teacher-a')).toBeNull();
    });
  it('uses approved codepoint limits without silently truncating', () => {
    expect(supportLength('😀😀😀', { minimum: 3, maximum: 3, unit: 'unicode-codepoints' })).toBe(
      true,
    );
    expect(supportLength('1234', { minimum: 3, maximum: 3, unit: 'unicode-codepoints' })).toBe(
      false,
    );
    expect(supportLength(null, null)).toBe(false);
  });
  for (const kind of supportKinds)
    it('validates only approved ' + kind + ' fields and references', () => {
      const i = input(kind);
      expect(validSupportInput(i, context())).toBe(true);
      expect(validSupportInput({ ...i, referenceId: 'foreign' }, context())).toBe(false);
      expect(validSupportInput({ ...i, categoryKey: 'invented' }, context())).toBe(false);
      expect(validSupportInput({ ...i, description: ' ' }, context())).toBe(false);
    });
  it('requires approved privacy policy and never permits privacy history', () => {
    const c = context();
    c.privacyNotice = null;
    expect(validSupportInput(input('privacy'), c)).toBe(false);
    expect(c.channels.privacy?.read).toBe(false);
  });
  it('rejects foreign owners and case kinds', () => {
    expect(supportCase({ ...row(), ownerId: 'other' }, context(), 'support')).toBeNull();
    expect(supportCase(row('safety'), context(), 'support')).toBeNull();
  });
  it('whitelists redacted responses without staff identity or internal evidence', () => {
    const c = supportCase(row(), context(), 'support')!;
    expect(c.details?.responses[0].text).toContain('redacted');
    for (const secret of ['SECRET', 'staffEmail', 'minorName', 'never-show'])
      expect(JSON.stringify(c)).not.toContain(secret);
  });
  it('rejects unapproved Support response visibility', () => {
    const r = row();
    r.details.responses[0].redacted = false;
    expect(supportCase(r, context(), 'support')).toBeNull();
  });
  it('purges details when case detail permission is removed', () => {
    expect(
      supportCase({ ...row(), detailAllowed: false }, context(), 'support')?.details,
    ).toBeNull();
  });
  it('never places safeguarding descriptions or evidence in the list model', () => {
    const r = supportCase(row('safety'), context(), 'safety')!;
    expect(r.subject).toBeNull();
    expect(r.details).toBeNull();
    expect(JSON.stringify(r)).not.toContain('private description');
    expect(JSON.stringify(r)).not.toContain('SECRET');
  });
  for (const state of ['invented', 'resolved-unconfirmed'])
    it('keeps unconfirmed case status unknown ' + state, () => {
      const r = {
        ...row(),
        status: state === 'invented' ? 'invented' : 'resolved',
        statusConfirmed: state === 'invented',
      };
      expect(supportCase(r, context(), 'support')?.status).toBe('unknown');
    });
  for (const bad of ['owner', 'context', 'cursor', 'duplicates', 'total', 'mixed'])
    it('rejects unsafe own-history page ' + bad, () => {
      const p = page();
      if (bad === 'owner') p.ownerId = 'other';
      if (bad === 'context') p.contextRevision = 'old';
      if (bad === 'cursor') p.cursor = 'wrong';
      if (bad === 'duplicates') p.items.push(row());
      if (bad === 'total') p.total = -1;
      if (bad === 'mixed') p.items = [row('safety')];
      expect(supportPage(p, context(), 'support', null)).toBeNull();
    });
  it('whitelists permitted safeguarding updates only', () => {
    const d = safetyDetail(
      safeDetail(),
      context(),
      supportCase(row('safety'), context(), 'safety')!,
    )!;
    expect(d.updates[0].text).toContain('permitted');
    expect(JSON.stringify(d)).not.toContain('SECRET');
  });
  it('rejects arbitrary safeguarding IDs, versions and unredacted updates', () => {
    const selected = supportCase(row('safety'), context(), 'safety')!;
    expect(safetyDetail({ ...safeDetail(), id: 'foreign' }, context(), selected)).toBeNull();
    expect(
      safetyDetail({ ...safeDetail(), requestedVersion: 'old' }, context(), selected),
    ).toBeNull();
    expect(
      safetyDetail(
        { ...safeDetail(), updates: [{ ...safeDetail().updates[0], redacted: false }] },
        context(),
        selected,
      ),
    ).toBeNull();
  });
  it('requires an exact authoritative receipt without persisting the submitted description', () => {
    const i = input();
    const r = supportReceipt(receipt(i, 'op'), context(), i, 'op')!;
    expect(r.reference).toBe('SYNTHETIC-NEW-REF');
    expect(JSON.stringify(r)).not.toContain(i.description);
    expect(supportReceipt(receipt(i, 'other'), context(), i, 'op')).toBeNull();
    expect(
      supportReceipt({ ...receipt(i, 'op'), acknowledged: false }, context(), i, 'op'),
    ).toBeNull();
  });
});
describe('T22 own-case service and mutations', () => {
  it('gates missing contracts with zero speculative adapter requests', () => {
    const { service: s, port } = setup(false);
    expect(s.state()).toBe('unavailable');
    expect(s.canCreate()).toBe(false);
    s.submit();
    expect(port.readContext).not.toHaveBeenCalled();
    expect(port.readOwn).not.toHaveBeenCalled();
    expect(port.submit).not.toHaveBeenCalled();
  });
  it('does not authorize development preview or Student accounts', () => {
    const { service: s, current, port } = setup();
    port.readContext.mockClear();
    current.set(null);
    TestBed.flushEffects();
    expect(s.state()).toBe('unauthorized');
    current.set({ ...account(), role: 'student' });
    TestBed.flushEffects();
    expect(port.readContext).not.toHaveBeenCalled();
  });
  it('separates support, complaint and safety lists; never reads privacy history', () => {
    const { service: s, port } = setup();
    s.choose('complaint');
    expect(s.history()?.kind).toBe('complaint');
    s.choose('safety');
    expect(s.history()?.kind).toBe('safety');
    expect(s.history()?.items[0].details).toBeNull();
    s.choose('privacy');
    expect(s.history()).toBeNull();
    expect(port.readOwn.mock.calls.some((c) => (c[0] as string) === 'privacy')).toBe(false);
  });
  it('keeps own-case requests free of arbitrary owner IDs', () => {
    const { port } = setup();
    expect(port.readOwn.mock.calls[0]).toEqual(['support', 'ctx1', null]);
  });
  it('supports stable server pages and rejects revision changes', () => {
    const { service: s, port } = setup();
    s.next();
    expect(port.readOwn.mock.lastCall?.[2]).toBe('page2');
    s.previous();
    expect(port.readOwn.mock.lastCall?.[2]).toBeNull();
    port.readOwn.mockImplementation((k, _r, c) => of({ ...page(k, c), revision: 'changed' }));
    s.next();
    expect(s.listState()).toBe('invalid');
  });
  it('does not fetch arbitrary safety IDs or detail without list permission', () => {
    const { service: s, port } = setup();
    s.choose('safety');
    expect(s.select('foreign')).toBe(false);
    expect(port.readSafety).not.toHaveBeenCalled();
    expect(s.select('case1')).toBe(true);
    expect(port.readSafety).toHaveBeenCalledWith('case1', 'v1', 'ctx1');
  });
  it('honors read-only and unavailable category/limit policy', () => {
    const { service: s, port } = setup();
    const c = context();
    c.channels.support!.create = false;
    port.readContext.mockReturnValue(of(c));
    s.refreshContext();
    expect(s.canRead()).toBe(true);
    expect(s.canCreate()).toBe(false);
    c.channels.support!.create = true;
    c.channels.support!.descriptionLimit = null;
    s.refreshContext();
    expect(s.canCreate()).toBe(false);
  });
  for (const kind of supportKinds)
    it('confirms ' + kind + ' only after exact canonical acknowledgement', () => {
      const { service: s, port } = setup();
      port.submit.mockImplementation((i, o) => of(receipt(i, o)));
      draft(s, kind);
      s.submit();
      expect(s.operation()).toBe('confirmed');
      expect(s.receipt()?.kind).toBe(kind);
      expect(s.receipt()?.reference).toBe('SYNTHETIC-NEW-REF');
      expect(s.draft().description).toBe('');
      expect(s.history()?.items.some((r) => r.reference === 'SYNTHETIC-NEW-REF')).not.toBe(true);
    });
  it('prevents duplicate checking and pending submits and owner injection', () => {
    const { service: s, port } = setup();
    draft(s);
    s.edit({ ownerId: 'other', kind: 'safety' } as any);
    s.submit();
    s.submit();
    expect(port.submit).toHaveBeenCalledTimes(1);
    expect(port.submit.mock.lastCall?.[0].kind).toBe('support');
    expect(JSON.stringify(port.submit.mock.lastCall?.[0])).not.toContain('ownerId');
    expect(s.choose('safety')).toBe(false);
    expect(s.receipt()).toBeNull();
  });
  it('rechecks metadata before writing and clears drafts on changed access', () => {
    const { service: s, port } = setup();
    draft(s);
    const c = context();
    c.revision = 'ctx2';
    c.channels.support!.create = false;
    port.readContext.mockReturnValue(of(c));
    s.submit();
    expect(port.submit).not.toHaveBeenCalled();
    expect(s.operation()).toBe('context-changed');
    expect(s.draft().description).toBe('');
  });
  it('retains private drafts on recoverable preflight failure', () => {
    const { service: s, port } = setup();
    draft(s);
    port.readContext.mockReturnValue(throwError(() => ({ status: 503 })));
    s.submit();
    expect(s.operation()).toBe('check-failed');
    expect(s.draft().description).not.toBe('');
    expect(port.submit).not.toHaveBeenCalled();
  });
  it('retains drafts only when backend confirms nonapplication', () => {
    const { service: s, port } = setup();
    port.submit.mockImplementation((i, o) => of(receipt(i, o, 'not-applied')));
    draft(s);
    s.submit();
    expect(s.operation()).toBe('not-applied');
    expect(s.draft().description).not.toBe('');
  });
  for (const kind of supportKinds)
    it('never automatically replays uncertain ' + kind, () => {
      const { service: s, port } = setup();
      port.submit.mockReturnValue(throwError(() => ({ status: 503 })));
      draft(s, kind);
      s.submit();
      s.submit();
      expect(s.operation()).toBe('uncertain');
      expect(port.submit).toHaveBeenCalledTimes(1);
      const [i, o] = port.submit.mock.lastCall!;
      port.reconcile.mockReturnValue(of(receipt(i, o)));
      s.reconcile();
      expect(s.operation()).toBe('confirmed');
      expect(port.submit).toHaveBeenCalledTimes(1);
    });
  it('allows accurate uncertainty when an approved reconciliation operation is unavailable', () => {
    const { service: s, port } = setup(true, false);
    port.submit.mockReturnValue(EMPTY);
    draft(s);
    s.submit();
    expect(s.operation()).toBe('uncertain');
    s.submit();
    expect(port.submit).toHaveBeenCalledTimes(1);
  });
  it('rejects malformed or wrong-owner acknowledgement without inventing success', () => {
    const { service: s, port } = setup();
    port.submit.mockImplementation((i, o) => of({ ...receipt(i, o), ownerId: 'other' }));
    draft(s);
    s.submit();
    expect(s.operation()).toBe('uncertain');
    expect(s.receipt()).toBeNull();
  });
  it('times out a pending write without replay', async () => {
    vi.useFakeTimers();
    const { service: s, port } = setup();
    draft(s);
    s.submit();
    await vi.advanceTimersByTimeAsync(15001);
    expect(s.operation()).toBe('uncertain');
    s.submit();
    expect(port.submit).toHaveBeenCalledTimes(1);
  });
  it('honors server-authoritative rate limits without automatic retries', () => {
    const { service: s, port } = setup();
    port.readOwn.mockReturnValue(
      throwError(() => ({ status: 429, retryAt: '2099-12-01T00:00:00Z' })),
    );
    s.refreshHistory();
    expect(s.listState()).toBe('limited');
    expect(s.mayRetry()).toBe(false);
    port.readOwn.mockClear();
    s.refreshHistory();
    expect(port.readOwn).not.toHaveBeenCalled();
  });
  for (const code of [401, 403])
    it('clears all confidential state on authorization loss ' + code, () => {
      const { service: s, port } = setup();
      draft(s, 'safety');
      s.select('case1');
      port.readSafety.mockReturnValue(throwError(() => ({ status: code })));
      s.loadSafety();
      expect(s.context()).toBeNull();
      expect(s.history()).toBeNull();
      expect(s.detail()).toBeNull();
      expect(s.draft().description).toBe('');
      expect(s.state()).toBe('denied');
    });
  it('removes inaccessible safety references and details on 404', () => {
    const { service: s, port } = setup();
    s.choose('safety');
    port.readSafety.mockReturnValue(throwError(() => ({ status: 404 })));
    s.select('case1');
    expect(s.selected()).toBeNull();
    expect(s.history()?.items).toEqual([]);
  });
  it('cancels a pending mutation on logout after synchronous preflight', () => {
    const { service: s, port } = setup();
    const pending = new Subject<unknown>();
    port.submit.mockReturnValue(pending);
    draft(s);
    s.submit();
    expect(pending.observed).toBe(true);
    TestBed.inject(SessionLifecycle).ended.next();
    expect(pending.observed).toBe(false);
    expect(s.draft().description).toBe('');
    expect(s.history()).toBeNull();
  });
  it('isolates switched accounts and cancels obsolete history responses', () => {
    const { service: s, port, current } = setup();
    const late = new Subject<unknown>();
    port.readOwn.mockReturnValue(late);
    s.refreshHistory();
    draft(s);
    current.set(account('teacher-b'));
    TestBed.flushEffects();
    expect(late.observed).toBe(false);
    late.next(page());
    expect(s.history()).toBeNull();
    expect(s.draft().description).toBe('');
    expect(s.state()).toBe('invalid');
  });
  it('cancels stale support responses after selecting the safeguarding channel', () => {
    const { service: s, port } = setup();
    const late = new Subject<unknown>();
    port.readOwn.mockReturnValueOnce(late);
    s.refreshHistory();
    s.choose('safety');
    expect(late.observed).toBe(false);
    late.next(page());
    expect(s.history()?.kind).toBe('safety');
  });
  it('cancels obsolete safety detail when refreshing own records', () => {
    const { service: s, port } = setup();
    const late = new Subject<unknown>();
    port.readSafety.mockReturnValue(late);
    s.choose('safety');
    s.select('case1');
    s.refreshHistory();
    expect(late.observed).toBe(false);
    late.next(safeDetail());
    expect(s.detail()).toBeNull();
    expect(s.selected()).toBeNull();
  });
  it('keeps drafts in memory and retires only old simulated support/chat storage', () => {
    sessionStorage.setItem('ur-guru.tutor-state.support-report', 'old-demo');
    sessionStorage.setItem('ur-guru.tutor-state.admin-messages', 'old-chat');
    const { service: s } = setup();
    expect(sessionStorage.getItem('ur-guru.tutor-state.support-report')).toBeNull();
    expect(sessionStorage.getItem('ur-guru.tutor-state.admin-messages')).toBeNull();
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    draft(s, 'complaint');
    expect(spy).not.toHaveBeenCalled();
  });
  it('clears protected content at session expiry', () => {
    vi.useFakeTimers();
    const { service: s, current } = setup();
    current.set({ ...account(), expiresAt: Date.now() + 1000 });
    TestBed.flushEffects();
    draft(s);
    vi.advanceTimersByTime(60001);
    TestBed.flushEffects();
    expect(s.state()).toBe('unauthorized');
    expect(s.history()).toBeNull();
    expect(s.draft().description).toBe('');
  });
});
describe('T22 safe support presentation', () => {
  it('does not render fake empty history or successful receipts when unavailable', () => {
    setup(false);
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    expect(root.textContent).toContain('This support service is unavailable.');
    expect(root.querySelector('.new-request')?.hasAttribute('disabled')).toBe(true);
    expect(root.querySelector('.empty')).toBeNull();
    expect(root.querySelector('.receipt')).toBeNull();
  });
  it('renders only references, subjects and status in overview, not private descriptions', () => {
    setup();
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelector('.case-row')?.textContent).toContain('SYNTHETIC-REF-1');
    expect(root.querySelector('.case-row')?.textContent).not.toContain('private description');
    expect(root.textContent).not.toContain('SECRET');
    expect(root.querySelector('input[type=file]')).toBeNull();
  });
  it('renders redacted Admin responses as inert text without unsafe links', () => {
    const { service: s, port } = setup();
    const r = row();
    const responseText =
      '<img src=x onerror=alert(1)> <a href="javascript:alert(1)">Link</a> <script>/* test */</script>';
    r.details.responses[0].text = responseText;
    port.readOwn.mockReturnValue(of({ ...page(), items: [r] }));
    s.refreshHistory();
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    dialogs(root);
    (root.querySelector('.case-row button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(root.querySelector('.support-heading img.support-hero-art')?.getAttribute('src')).toBe(
      'teacher-premium/support-hero-square.png',
    );
    const detail = root.querySelector('dialog[open][aria-labelledby="support-case-heading"]');
    expect(detail).not.toBeNull();
    const responsesHeading = [...detail!.querySelectorAll('h3')].find(
      (heading) => heading.textContent?.trim() === 'Authorized Support responses',
    );
    const response = responsesHeading?.nextElementSibling;
    expect(response?.matches('p.private-text')).toBe(true);
    expect(response!.textContent).toContain(responseText);
    expect(response!.childElementCount).toBe(0);
    expect(detail!.querySelector('img, script, [onerror]')).toBeNull();
    expect(root.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(root.textContent).not.toContain('never-show');
  });
  for (const language of ['en', 'ta', 'si'])
    it('localizes controls and preserves original requester text ' + language, () => {
      setup();
      TestBed.inject(LanguagePreference).set(language);
      const f = TestBed.createComponent(SupportCenterComponent);
      f.detectChanges();
      expect(f.nativeElement.querySelector('h1').textContent).toBe(
        language === 'en'
          ? 'Help & Support Center'
          : language === 'ta'
            ? 'உதவி மற்றும் ஆதரவு மையம்'
            : 'උදව් සහ සහාය මධ්‍යස්ථානය',
      );
      expect(f.nativeElement.textContent).toContain('Synthetic account help');
    });
  it('uses review-before-confirm, explicit submission, focus and safe receipt semantics', () => {
    const { service: s, port } = setup();
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    dialogs(root);
    draft(s);
    (root.querySelector('.new-request') as HTMLButtonElement).click();
    f.detectChanges();
    root
      .querySelector('dialog[open] form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    f.detectChanges();
    expect(port.submit).not.toHaveBeenCalled();
    expect(document.activeElement?.textContent).toContain('Confirm private case submission');
    expect(root.querySelector('dialog[open] input[name=owner]')).toBeNull();
    port.submit.mockImplementation((i, o) => of(receipt(i, o)));
    (root.querySelector('.request-review button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(port.submit).toHaveBeenCalledTimes(1);
    expect(root.querySelector('dialog[open]')?.textContent).toContain(
      'This does not confirm review, staff delivery or resolution.',
    );
    expect(root.querySelector('dialog[open]')?.textContent).not.toContain(
      'Synthetic request description',
    );
    (root.querySelector('dialog[open] header button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(document.activeElement).toBe(root.querySelector('.new-request'));
    expect(s.receipt()?.reference).toBe('SYNTHETIC-NEW-REF');
  });
  it('provides safety unavailability and emergency guidance without invented contacts', () => {
    const { service: s } = setup(false);
    s.choose('safety');
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('The safeguarding report has not been sent.');
    expect(f.nativeElement.textContent).toContain('appropriate local emergency services');
    expect(f.nativeElement.querySelector('a[href^="tel:"]')).toBeNull();
  });
  it('shows accurate unknown state when no reconciliation contract exists', () => {
    const { service: s, port } = setup(true, false);
    port.submit.mockReturnValue(EMPTY);
    draft(s);
    s.submit();
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain(
      'Approved reconciliation is unavailable. Do not resubmit',
    );
  });
  it('distinguishes loading, empty and read failure histories', () => {
    const { service: s, port } = setup();
    port.readOwn.mockReturnValue(of({ ...page(), items: [], total: 0, next: null }));
    s.refreshHistory();
    const f = TestBed.createComponent(SupportCenterComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('No authorized cases match this channel.');
    port.readOwn.mockReturnValue(NEVER);
    s.refreshHistory();
    f.detectChanges();
    expect(f.nativeElement.querySelector('.skeleton')).not.toBeNull();
    port.readOwn.mockReturnValue(throwError(() => ({ status: 503 })));
    s.refreshHistory();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('could not be retrieved');
    expect(f.nativeElement.querySelector('.empty')).toBeNull();
  });
});

it('reuses the existing Teacher support, settings and inbox routes without parallel centers', async () => {
  const { routes } = await import('./teacher.routes');
  const { navigation } = await import('./navigation');
  for (const path of ['support', 'settings', 'inbox'])
    expect(routes.filter((route) => route.path === path)).toHaveLength(1);
  expect(navigation.find((item) => item.path === 'inbox')?.roles).toEqual(['teacher']);
});

it('does not claim an uncertain safeguarding submission was unsent when history is unavailable', () => {
  const { service: s, port } = setup();
  delete (port as any).readOwn;
  s.choose('privacy');
  draft(s, 'safety');
  port.submit.mockReturnValue(throwError(() => ({ status: 503 })));
  s.submit();
  const f = TestBed.createComponent(SupportCenterComponent);
  f.detectChanges();
  expect(f.nativeElement.textContent).toContain('Submission outcome unknown. Do not submit again.');
  expect(f.nativeElement.textContent).not.toContain('No request has been sent.');
  expect(f.nativeElement.textContent).not.toContain('The safeguarding report has not been sent.');
});
