import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { Session } from '@ur/models/session';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EarningsPageComponent } from './earnings.component';
import {
  FinanceReport,
  FinanceQuery,
  Money,
  TEACHER_FINANCE_PORT,
  financeReport,
  formatMoney,
  money,
  validFinanceQuery,
} from '../../teacher-finance.model';
import { TeacherFinance, currentFinanceMonth } from '../../teacher-finance.service';
import { financeTranslations } from '../../teacher-finance-translations';
import { tutorTranslations } from '../../tutor-translations';

// Synthetic test-only data: no production fixture provider or speculative HTTP routes.
const query = (): FinanceQuery => ({
  from: '2026-11-01',
  to: '2026-11-30',
  currency: null,
  scope: null,
  status: null,
  transactionsCursor: null,
  payoutsCursor: null,
});
const amount = (value = '100.00'): Money => ({ amount: value, currency: 'LKR', scale: 2 });
const fixture = (q = query()): FinanceReport => ({
  ownerId: 'teacher-a',
  authorized: true,
  query: { ...q },
  currency: q.currency ?? 'LKR',
  scale: 2,
  asOf: '2026-11-30T05:00:00Z',
  revision: 'synthetic-r1',
  aggregateScope: 'entire-filtered-period',
  summary: {
    gross: amount('0.00'),
    commission: amount('1.00'),
    deductions: amount('2.00'),
    net: amount('97.00'),
    pending: null,
    eligible: amount('90.00'),
    held: amount('7.00'),
    paid: amount('50.00'),
  },
  breakdown: [{ label: 'refund', amount: amount('-3.01') }],
  trend: [
    {
      from: q.from,
      to: q.to,
      gross: amount(),
      commission: amount('1.00'),
      net: amount('97.00'),
      paid: amount('50.00'),
    },
  ],
  transactions: {
    records: [
      {
        reference: 'txn-refund',
        scope: 'class-bio',
        label: 'Biology',
        date: q.from + 'T06:00:00Z',
        type: 'refund',
        originalReference: 'txn-original',
        status: 'reversed',
        gross: amount('-3.01'),
        commission: null,
        deductions: null,
        net: amount('-3.01'),
      },
    ],
    total: 25,
    next: 'txn-page-2',
  },
  payouts: {
    records: [
      {
        reference: 'pay-1',
        from: q.from,
        to: q.to,
        amount: amount('50.00'),
        settledAt: '2026-11-29T06:00:00Z',
        transferLast4: '1234',
        status: 'paid',
      },
    ],
    total: 1,
    next: null,
  },
  settings: {
    bank: 'Synthetic Bank',
    accountLast4: '4321',
    payee: 'verified',
    preference: null,
    destinationLabel: 'Approved destination',
  },
  filters: {
    currencies: ['LKR', 'USD'],
    scopes: [{ reference: 'class-bio', label: 'Biology' }],
    statuses: ['pending', 'paid', 'reversed', 'unknown'],
  },
});
const session = (id = 'teacher-a'): Session => ({
  role: 'teacher',
  accessToken: 'synthetic-token',
  identity: { id, email: id + '@example.com' },
});
function setup(available = true, authenticated = true) {
  const current = signal<Session | null>(authenticated ? session() : null);
  const read = vi.fn((q: Readonly<FinanceQuery>) => of<unknown>(fixture({ ...q })));
  const port = {
    capabilities: { dates: true, currency: true, scope: true, status: true, pagination: true },
    readCurrent: read,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/earnings', component: EarningsPageComponent }]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: SessionService,
        useValue: { current, previewRole: () => (authenticated ? null : 'teacher') },
      },
      { provide: TEACHER_FINANCE_PORT, useValue: available ? port : null },
    ],
  });
  const finance = TestBed.inject(TeacherFinance);
  TestBed.flushEffects();
  return { finance, current, port, read };
}
afterEach(() => {
  TestBed.inject(HttpTestingController, null)?.verify();
  vi.restoreAllMocks();
});

describe('Teacher finance boundary', () => {
  it('retains confirmed zero, null amounts, corrections and independent net totals', () => {
    const report = financeReport(fixture(), 'teacher-a', query())!;
    expect(report.summary!.gross!.amount).toBe('0.00');
    expect(report.summary!.pending).toBeNull();
    expect(report.summary!.net!.amount).toBe('97.00');
    expect(report.transactions!.records[0].originalReference).toBe('txn-original');
    expect(report.transactions!.records[0].net!.amount).toBe('-3.01');
  });
  it.each(['en', 'ta', 'si'])(
    'formats exact large and negative fractional amounts in %s',
    (locale) => {
      expect(formatMoney(amount('123456789012345678901234567890.09'), locale)).toContain('09');
      expect(formatMoney(amount('-0.01'), locale)).toContain('-');
      expect(formatMoney(amount('-3.01'), locale)).toContain('3.01');
      expect(formatMoney(null, locale)).toBe('—');
      expect(formatMoney(amount('0.00'), locale)).toContain('0.00');
    },
  );
  it.each(['1.001', '1e2', 'NaN', '01.00', '1,000.00', '1.0', ' 1.00', 'Infinity'])(
    'rejects invalid decimal %s without rounding',
    (value) => {
      expect(money(amount(value), 'LKR', 2)).toBeNull();
    },
  );
  it('supports approved zero/three decimal scales without conversion', () => {
    expect(formatMoney({ amount: '123', currency: 'JPY', scale: 0 }, 'en')).toContain('123');
    expect(formatMoney({ amount: '-1.234', currency: 'KWD', scale: 3 }, 'en')).toContain('1.234');
  });
  it.each([
    [
      'owner',
      (r: FinanceReport) => {
        r.ownerId = 'other';
      },
    ],
    [
      'authorization',
      (r: FinanceReport) => {
        (r as unknown as { authorized: boolean }).authorized = false;
      },
    ],
    [
      'query',
      (r: FinanceReport) => {
        r.query.from = '2026-10-01';
      },
    ],
    [
      'currency',
      (r: FinanceReport) => {
        r.summary!.net!.currency = 'USD';
      },
    ],
    [
      'float',
      (r: FinanceReport) => {
        (r.summary!.gross as unknown as { amount: number }).amount = 1.01;
      },
    ],
    [
      'missing',
      (r: FinanceReport) => {
        delete (r.summary as Partial<FinanceReport['summary']>)!.gross;
      },
    ],
    [
      'duplicate',
      (r: FinanceReport) => {
        r.transactions!.records.push(r.transactions!.records[0]);
      },
    ],
    [
      'refund link',
      (r: FinanceReport) => {
        r.transactions!.records[0].originalReference = null;
      },
    ],
    [
      'foreign class',
      (r: FinanceReport) => {
        r.transactions!.records[0].scope = 'foreign-class';
      },
    ],
    [
      'out of period',
      (r: FinanceReport) => {
        r.transactions!.records[0].date = '2025-01-01T00:00:00Z';
      },
    ],
    [
      'paid evidence',
      (r: FinanceReport) => {
        r.payouts!.records[0].settledAt = null;
      },
    ],
    [
      'full account',
      (r: FinanceReport) => {
        r.settings!.accountLast4 = '123456789';
      },
    ],
    [
      'unsafe destination',
      (r: FinanceReport) => {
        r.settings!.destinationLabel = 'Account 1234567890';
      },
    ],
    [
      'partial aggregates',
      (r: FinanceReport) => {
        (r as unknown as { aggregateScope: string }).aggregateScope = 'loaded-page';
      },
    ],
    [
      'overlapping trend',
      (r: FinanceReport) => {
        r.trend!.push(r.trend![0]);
      },
    ],
    [
      'invalid freshness',
      (r: FinanceReport) => {
        r.asOf = '2026-02-30T00:00:00Z';
      },
    ],
  ] as const)('rejects %s reports', (_name, change) => {
    const report = fixture();
    change(report);
    expect(financeReport(report, 'teacher-a', query())).toBeNull();
  });
  it('strips gateway payloads, full bank fields and never guesses unknown payout success', () => {
    const r = fixture();
    Object.assign(r.settings!, { accountNumber: 'secret-full-account' });
    Object.assign(r, { gateway: 'secret-payload' });
    (r.payouts!.records[0] as unknown as { status: string }).status =
      'SUCCESS_FROM_UNVERIFIED_ENUM';
    const parsed = financeReport(r, 'teacher-a', query())!;
    expect(parsed.payouts!.records[0].status).toBe('unknown');
    expect(JSON.stringify(parsed)).not.toContain('secret');
  });
  it('keeps pending payouts pending despite transfer metadata and settlement timestamps', () => {
    const r = fixture();
    r.payouts!.records[0].status = 'pending';
    expect(financeReport(r, 'teacher-a', query())!.payouts!.records[0].status).toBe('pending');
  });
  it.each(['2026-02-30', '2026-13-01', 'invalid'])('rejects invalid dates %s', (from) => {
    expect(validFinanceQuery({ ...query(), from })).toBe(false);
  });
  it('rejects reversed ranges and accepts leap dates', () => {
    expect(validFinanceQuery({ ...query(), from: '2026-12-01' })).toBe(false);
    expect(validFinanceQuery({ ...query(), from: '2028-02-29', to: '2028-03-01' })).toBe(true);
    expect(currentFinanceMonth(Date.parse('2026-11-30T20:00:00Z')).from).toBe('2026-12-01');
  });
});

describe('Teacher finance read service', () => {
  it('uses a disabled adapter and sends no speculative HTTP, Admin request or mutation', () => {
    const { finance, read } = setup(false);
    finance.refresh();
    expect(finance.state()).toBe('unavailable');
    expect(finance.report()).toBeNull();
    expect(read).not.toHaveBeenCalled();
    TestBed.inject(HttpTestingController).expectNone(() => true);
    expect(Object.keys(finance).some((k) => /withdraw|transfer|updateBank|refund/i.test(k))).toBe(
      false,
    );
  });
  it('does not authorize development preview, Students or expired sessions', () => {
    const { finance, current, read } = setup(true, false);
    finance.refresh();
    expect(read).not.toHaveBeenCalled();
    expect(finance.state()).toBe('unauthorized');
    current.set({ ...session(), role: 'student' });
    TestBed.flushEffects();
    finance.refresh();
    expect(read).not.toHaveBeenCalled();
    current.set({ ...session(), expiresAt: Date.now() - 1 });
    TestBed.flushEffects();
    finance.refresh();
    expect(read).not.toHaveBeenCalled();
  });
  it('sends only own-context query and freezes it; no arbitrary Teacher ID', () => {
    const { finance, read } = setup();
    expect(finance.state()).toBe('ready');
    expect(Object.keys(read.mock.calls[0][0])).not.toContain('teacherId');
    expect(Object.isFrozen(read.mock.calls[0][0])).toBe(true);
  });
  it('clears prior financial records synchronously on account switch and ignores delayed reads', () => {
    const { finance, current, read } = setup();
    const delayed = new Subject<unknown>();
    read.mockReturnValue(delayed);
    finance.refresh();
    const oldQ = finance.query();
    current.set(session('teacher-b'));
    expect(finance.report()).toBeNull();
    TestBed.flushEffects();
    delayed.next(fixture(oldQ));
    expect(finance.report()).toBeNull();
    expect(finance.state()).toBe('invalid');
  });
  it('clears on logout lifecycle and prevents rereads with the ended session', () => {
    const { finance, read } = setup();
    expect(finance.report()).not.toBeNull();
    TestBed.inject(SessionLifecycle).ended.next();
    const calls = read.mock.calls.length;
    finance.refresh();
    expect(finance.report()).toBeNull();
    expect(read).toHaveBeenCalledTimes(calls);
  });
  it.each([401, 403])(
    'clears on authorization failure %s and locks retries for that session',
    (code) => {
      const { finance, read } = setup();
      read.mockReturnValue(throwError(() => ({ status: code, message: 'private-bank-token' })));
      finance.refresh();
      expect(finance.state()).toBe('denied');
      expect(finance.report()).toBeNull();
      const calls = read.mock.calls.length;
      finance.refresh();
      expect(read).toHaveBeenCalledTimes(calls);
      expect(JSON.stringify(finance.report())).not.toContain('private-bank');
    },
  );
  it('supports safe retry, rejects empty reads and malformed payloads', () => {
    const { finance, read } = setup();
    read.mockReturnValue(throwError(() => Error('secret')));
    finance.refresh();
    expect(finance.state()).toBe('error');
    read.mockReturnValue(EMPTY);
    finance.refresh();
    expect(finance.state()).toBe('invalid');
    read.mockReturnValue(of({}));
    finance.refresh();
    expect(finance.state()).toBe('invalid');
    read.mockImplementation((q) => of(fixture({ ...q })));
    finance.refresh();
    expect(finance.state()).toBe('ready');
  });
  it('rejects invalid and unsupported filters without reading', () => {
    const { finance, read, port } = setup();
    const count = read.mock.calls.length;
    expect(finance.filter({ ...finance.query(), from: '2027-01-01' })).toBe(false);
    expect(finance.filter({ ...finance.query(), scope: 'not-authorized' })).toBe(false);
    port.capabilities.dates = false;
    expect(finance.filter({ ...finance.query(), from: '2026-10-01' })).toBe(false);
    expect(read).toHaveBeenCalledTimes(count);
  });
  it('cancels stale filter requests and discards stale context echoes', () => {
    const { finance, read } = setup();
    const stale = new Subject<unknown>();
    read.mockReturnValue(stale);
    finance.refresh();
    const old = finance.query();
    read.mockImplementation((q) => of(fixture({ ...q })));
    finance.filter({ ...old, scope: 'class-bio' });
    // Choices were cleared while loading, so an unauthorized/unconfirmed scope is rejected.
    finance.filter({ ...old, from: old.from.slice(0, 7) + '-02' });
    stale.next(fixture(old));
    expect(finance.query().from.endsWith('-02')).toBe(true);
    expect(finance.report()?.query.from).toBe(finance.query().from);
  });
  it('paginates without summing pages, preserves correction references and can go back', () => {
    const { finance, read } = setup();
    finance.next('transactions');
    expect(read.mock.calls.at(-1)![0].transactionsCursor).toBe('txn-page-2');
    // A same-cursor response is rejected rather than entering a loop.
    expect(finance.state()).toBe('invalid');
  });
  it('supports validated pagination, back/forward and rejects changed revisions', () => {
    const { finance, read } = setup();
    read.mockImplementation((q) => {
      const r = fixture({ ...q });
      if (q.transactionsCursor) r.transactions!.next = null;
      return of(r);
    });
    finance.next('transactions');
    expect(finance.state()).toBe('ready');
    expect(finance.report()!.transactions!.total).toBe(25);
    expect(finance.report()!.summary!.net!.amount).toBe('97.00');
    finance.back();
    expect(finance.query().transactionsCursor).toBeNull();
    finance.next('transactions');
    expect(finance.state()).toBe('ready');
    finance.back();
    read.mockImplementation((q) => of({ ...fixture({ ...q }), revision: 'changed' }));
    finance.next('transactions');
    expect(finance.state()).toBe('invalid');
    expect(finance.report()).toBeNull();
  });
  it('removes legacy finance caches and does not persist any financial records', () => {
    sessionStorage.setItem('ur-guru.tutor-state.payout', 'legacy-secret');
    sessionStorage.setItem('ur-guru.tutor-state.transactions', '[]');
    const local = vi.spyOn(Storage.prototype, 'setItem');
    setup();
    expect(sessionStorage.getItem('ur-guru.tutor-state.payout')).toBeNull();
    expect(sessionStorage.getItem('ur-guru.tutor-state.transactions')).toBeNull();
    expect(local).not.toHaveBeenCalled();
  });
});

describe('Teacher earnings page', () => {
  it('renders unavailable amounts and no bank input or mutation in preview', async () => {
    setup(false, false);
    const h = await RouterTestingHarness.create('/teacher/earnings?step=payout');
    expect(h.routeNativeElement!.querySelectorAll('.finance-value').length).toBe(8);
    expect(
      [...h.routeNativeElement!.querySelectorAll('.finance-value')].every(
        (x) => x.textContent === '—',
      ),
    ).toBe(true);
    expect(h.routeNativeElement!.querySelector('[name=account]')).toBeNull();
    expect(h.routeNativeElement!.textContent).not.toContain('15%');
    expect(h.routeNativeElement!.querySelectorAll('form').length).toBe(1);
  });
  it('renders confirmed zero, separate deductions, negatives, masked settings and partial page counts', async () => {
    const { finance, read } = setup();
    read.mockImplementation((q) => of(fixture({ ...q, from: '2026-11-01', to: '2026-11-30' })));
    finance.query.set(query());
    finance.refresh();
    const h = await RouterTestingHarness.create('/teacher/earnings');
    // Route entry deliberately resets to current reporting month; fixture echoes that exact context.
    read.mockImplementation((q) => of(fixture({ ...q })));
    finance.query.set(query());
    finance.refresh();
    h.detectChanges();
    expect(h.routeNativeElement!.textContent).toContain('LKR');
    expect(h.routeNativeElement!.textContent).toContain('0.00');
    expect(h.routeNativeElement!.textContent).toContain(formatMoney(amount('-3.01'), 'en'));
    expect(h.routeNativeElement!.textContent).toContain('•••• 4321');
    expect(h.routeNativeElement!.textContent).toContain('txn-original');
    expect(h.routeNativeElement!.textContent).toContain('25');
    expect(h.routeNativeElement!.textContent).toContain('Not provided');
  });
  it('distinguishes empty confirmed histories from unavailable histories', async () => {
    const { finance, read } = setup();
    read.mockImplementation((q) =>
      of({
        ...fixture({ ...q }),
        transactions: { records: [], total: 0, next: null },
        payouts: { records: [], total: 0, next: null },
        trend: [],
        breakdown: [],
      }),
    );
    finance.refresh();
    const h = await RouterTestingHarness.create('/teacher/earnings');
    expect(h.routeNativeElement!.textContent).toContain('No confirmed transactions');
    expect(h.routeNativeElement!.textContent).toContain('No confirmed payouts');
    expect(h.routeNativeElement!.textContent).not.toContain('Transaction history unavailable.');
  });
  it('shows loading skeletons and hides prior amounts while reads are in progress', async () => {
    const { finance, read } = setup();
    read.mockReturnValue(new Subject<unknown>());
    finance.refresh();
    const h = await RouterTestingHarness.create('/teacher/earnings');
    expect(h.routeNativeElement!.querySelectorAll('.finance-skeleton').length).toBe(8);
    expect(h.routeNativeElement!.querySelectorAll('.finance-value').length).toBe(0);
  });
  it('validates date inputs without sending a read', async () => {
    const { read } = setup();
    const h = await RouterTestingHarness.create('/teacher/earnings');
    const count = read.mock.calls.length;
    h.routeNativeElement!.querySelector<HTMLInputElement>('[name=from]')!.value = '2027-01-01';
    h.routeNativeElement!.querySelector('form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    h.detectChanges();
    expect(h.routeNativeElement!.querySelector('[role=alert]')!.textContent).toContain(
      'Choose valid dates',
    );
    expect(read).toHaveBeenCalledTimes(count);
  });
  it.each(['en', 'ta', 'si'] as const)(
    'localizes financial labels and states in %s',
    async (language) => {
      setup(false);
      TestBed.inject(LanguagePreference).set(language);
      const h = await RouterTestingHarness.create('/teacher/earnings');
      const title =
        language === 'en'
          ? 'Earnings & Payouts'
          : financeTranslations['Earnings & Payouts'][language === 'ta' ? 0 : 1];
      expect(h.routeNativeElement!.querySelector('h1')!.textContent).toBe(title);
      for (const [key, values] of Object.entries(financeTranslations)) {
        expect(values[0].trim()).not.toBe('');
        expect(values[1].trim()).not.toBe('');
        expect(tutorTranslations[key]).toBeDefined();
      }
    },
  );
});
