import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { Subscription, defer, take, timeout } from 'rxjs';
import { TeacherClock } from './teacher-clock.service';
import {
  FinanceQuery,
  FinanceReport,
  TEACHER_FINANCE_PORT,
  financeReport,
  sameFinanceQuery,
  validFinanceQuery,
} from './teacher-finance.model';

export type FinanceState =
  'unavailable' | 'unauthorized' | 'loading' | 'ready' | 'error' | 'invalid' | 'denied';
export function currentFinanceMonth(now = Date.now()): FinanceQuery {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')!.value;
  const month = parts.find((p) => p.type === 'month')!.value;
  const last = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${last}`,
    currency: null,
    scope: null,
    status: null,
    transactionsCursor: null,
    payoutsCursor: null,
  };
}
@Injectable({ providedIn: 'root' })
export class TeacherFinance {
  private readonly session = inject(SessionService);
  private readonly clock = inject(TeacherClock);
  private readonly destroy = inject(DestroyRef);
  private readonly port = inject(TEACHER_FINANCE_PORT);
  readonly available = !!this.port;
  readonly capabilities = this.port?.capabilities ?? {
    dates: false,
    currency: false,
    scope: false,
    status: false,
    pagination: false,
  };
  private owner = signal<ReturnType<SessionService['current']>>(null);
  private blocked: ReturnType<SessionService['current']> = null;
  private data = signal<FinanceReport | null>(null);
  private stateData = signal<FinanceState>('unavailable');
  private request?: Subscription;
  private generation = 0;
  private previous: FinanceQuery[] = [];
  private seen = new Set<string>();
  private previousCount = signal(0);
  readonly query = signal<FinanceQuery>(currentFinanceMonth());
  readonly authorized = computed(() => {
    this.clock.now();
    return validTeacherSession(this.session.current?.() ?? null);
  });
  private active = computed(
    () =>
      this.authorized() &&
      this.owner() === this.session.current?.() &&
      this.blocked !== this.owner(),
  );
  readonly report = computed(() => (this.active() ? this.data() : null));
  readonly state = computed<FinanceState>(() =>
    !this.authorized()
      ? 'unauthorized'
      : this.blocked === this.session.current?.()
        ? 'denied'
        : !this.available
          ? 'unavailable'
          : this.active()
            ? this.stateData()
            : 'unavailable',
  );
  readonly canPrevious = computed(() => this.previousCount() > 0 && this.state() === 'ready');
  constructor() {
    // Retire the previous preview bank form/ledger cache. No finance data is persisted.
    try {
      sessionStorage.removeItem('ur-guru.tutor-state.payout');
      sessionStorage.removeItem('ur-guru.tutor-state.transactions');
    } catch {
      /* Optional legacy storage cleanup; finance remains memory-only. */
    }
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.blocked = this.session.current?.() ?? null;
        this.clear();
      });
    effect(() => {
      const current = this.session.current?.() ?? null;
      if (current !== this.owner())
        untracked(() => {
          this.clear();
          this.owner.set(current);
          if (this.authorized()) this.refresh();
        });
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private clear(): void {
    this.generation++;
    this.request?.unsubscribe();
    this.request = undefined;
    this.data.set(null);
    this.stateData.set('unavailable');
    this.previous = [];
    this.previousCount.set(0);
    this.seen.clear();
    this.query.set(currentFinanceMonth());
  }
  /** Dashboard and route entry always start the same current-month, all-scope report. */
  openOverview(): void {
    const q = currentFinanceMonth();
    if (!sameFinanceQuery(q, this.query())) this.filter(q);
    else if (this.state() !== 'ready' && this.state() !== 'loading') this.refresh();
  }
  filter(q: FinanceQuery): boolean {
    if (!validFinanceQuery(q)) return false;
    const old = this.query();
    if (
      (!this.capabilities.dates && (q.from !== old.from || q.to !== old.to)) ||
      (!this.capabilities.currency && q.currency !== old.currency) ||
      (!this.capabilities.scope && q.scope !== old.scope) ||
      (!this.capabilities.status && q.status !== old.status)
    )
      return false;
    const choices = this.report()?.filters;
    if (
      (q.currency && !choices?.currencies.includes(q.currency)) ||
      (q.scope && !choices?.scopes.some((s) => s.reference === q.scope)) ||
      (q.status && !choices?.statuses.includes(q.status))
    )
      return false;
    this.previous = [];
    this.previousCount.set(0);
    this.seen.clear();
    this.query.set({ ...q, transactionsCursor: null, payoutsCursor: null });
    this.refresh();
    return true;
  }
  next(kind: 'transactions' | 'payouts'): void {
    if (!this.capabilities.pagination || this.state() !== 'ready') return;
    const cursor = this.report()?.[kind]?.next;
    if (!cursor || this.seen.has(kind + ':' + cursor)) return;
    this.seen.add(kind + ':' + cursor);
    this.previous.push({ ...this.query() });
    this.previousCount.set(this.previous.length);
    this.query.update((q) => ({
      ...q,
      [kind === 'transactions' ? 'transactionsCursor' : 'payoutsCursor']: cursor,
    }));
    this.refresh(true);
  }
  back(): void {
    if (!this.canPrevious()) return;
    const q = this.previous.pop();
    if (!q) return;
    const departed = this.query();
    if (departed.transactionsCursor !== q.transactionsCursor)
      this.seen.delete('transactions:' + departed.transactionsCursor);
    if (departed.payoutsCursor !== q.payoutsCursor)
      this.seen.delete('payouts:' + departed.payoutsCursor);
    this.query.set(q);
    this.previousCount.set(this.previous.length);
    this.refresh(true);
  }
  refresh(paging = false): void {
    const session = this.session.current?.() ?? null;
    if (!validTeacherSession(session) || this.blocked === session) {
      this.data.set(null);
      return;
    }
    if (this.owner() !== session) {
      this.clear();
      this.owner.set(session);
    }
    if (!this.port || !validFinanceQuery(this.query())) return;
    this.request?.unsubscribe();
    const generation = ++this.generation;
    const q = { ...this.query() };
    const revision = paging ? this.data()?.revision : null;
    this.data.set(null);
    this.stateData.set('loading');
    const current = () =>
      !this.destroy.destroyed &&
      generation === this.generation &&
      this.session.current?.() === session &&
      validTeacherSession(session) &&
      this.blocked !== session &&
      sameFinanceQuery(q, this.query());
    let emitted = false;
    this.request = defer(() => this.port!.readCurrent(Object.freeze({ ...q })))
      .pipe(take(1), timeout(20000))
      .subscribe({
        next: (value) => {
          if (!current()) return;
          emitted = true;
          const report = financeReport(value, session.identity!.id, q);
          if (!report || (revision && report.revision !== revision)) {
            this.stateData.set('invalid');
            return;
          }
          this.data.set(report);
          this.stateData.set('ready');
        },
        error: (error) => {
          if (!current()) return;
          this.data.set(null);
          if (error?.status === 401 || error?.status === 403) {
            this.blocked = session;
            this.stateData.set('denied');
          } else this.stateData.set('error');
        },
        complete: () => {
          if (current() && !emitted) this.stateData.set('invalid');
        },
      });
  }
}
