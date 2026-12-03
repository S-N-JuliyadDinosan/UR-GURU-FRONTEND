import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/** Internal read-only presentation boundary. Not a wire DTO or approved API contract.
 * A future approved adapter must map policy, authorization, precision and enums explicitly. */
export interface Money {
  amount: string;
  currency: string;
  scale: number;
}
export const financeMetrics = [
  'gross',
  'commission',
  'deductions',
  'net',
  'pending',
  'eligible',
  'held',
  'paid',
] as const;
export type FinanceMetric = (typeof financeMetrics)[number];
export type FinanceStatus =
  'pending' | 'processing' | 'paid' | 'failed' | 'held' | 'reversed' | 'unknown';
export interface FinanceQuery {
  from: string;
  to: string;
  currency: string | null;
  scope: string | null;
  status: FinanceStatus | null;
  transactionsCursor: string | null;
  payoutsCursor: string | null;
}
export interface FinanceTransaction {
  reference: string;
  scope: string | null;
  label: string | null;
  date: string;
  type: 'tuition' | 'refund' | 'reversal' | 'adjustment' | 'unknown';
  originalReference: string | null;
  status: FinanceStatus;
  gross: Money | null;
  commission: Money | null;
  deductions: Money | null;
  net: Money | null;
}
export interface FinancePayout {
  reference: string;
  from: string;
  to: string;
  amount: Money | null;
  settledAt: string | null;
  transferLast4: string | null;
  status: FinanceStatus;
}
export interface FinancePage<T> {
  records: T[];
  total: number | null;
  next: string | null;
}
export interface MaskedPayoutSettings {
  bank: string;
  accountLast4: string;
  payee: 'verified' | 'pending' | 'unknown';
  preference: string | null;
  destinationLabel: string | null;
}
export interface FinanceReport {
  ownerId: string;
  authorized: true;
  query: FinanceQuery;
  asOf: string;
  currency: string;
  scale: number;
  revision: string;
  aggregateScope: 'entire-filtered-period';
  // Summary and trend cover the entire reporting period, NEVER the loaded page.
  summary: Record<FinanceMetric, Money | null> | null;
  breakdown: { label: string; amount: Money | null }[] | null;
  trend:
    | {
        from: string;
        to: string;
        gross: Money | null;
        commission: Money | null;
        net: Money | null;
        paid: Money | null;
      }[]
    | null;
  transactions: FinancePage<FinanceTransaction> | null;
  payouts: FinancePage<FinancePayout> | null;
  settings: MaskedPayoutSettings | null;
  filters: {
    currencies: string[];
    scopes: { reference: string; label: string }[];
    statuses: FinanceStatus[];
  };
}
export interface TeacherFinancePort {
  /** Only set these after real filter/pagination contracts are approved. */
  readonly capabilities: {
    dates: boolean;
    currency: boolean;
    scope: boolean;
    status: boolean;
    pagination: boolean;
  };
  readCurrent(query: Readonly<FinanceQuery>): Observable<unknown>;
}
export const TEACHER_FINANCE_PORT = new InjectionToken<TeacherFinancePort | null>(
  'Approved own Teacher finance read adapter',
  { providedIn: 'root', factory: () => null },
);
export const validFinanceDate = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s + 'T00:00:00Z')) &&
  new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const timestamp = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s) &&
  validFinanceDate(s.slice(0, 10)) &&
  Number.isFinite(Date.parse(s));
const text = (v: unknown): v is string =>
  typeof v === 'string' && !!v.trim() && v.length <= 200 && !/[\u0000-\u001f\u007f]/.test(v);
const currency = (v: unknown): v is string => typeof v === 'string' && /^[A-Z]{3}$/.test(v);
const nullableText = (v: unknown) => v === null || text(v);
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const statuses: readonly string[] = [
  'pending',
  'processing',
  'paid',
  'failed',
  'held',
  'reversed',
  'unknown',
];
const status = (v: unknown): FinanceStatus =>
  typeof v === 'string' && statuses.includes(v) ? (v as FinanceStatus) : 'unknown';
export function validFinanceQuery(q: FinanceQuery): boolean {
  return (
    validFinanceDate(q.from) &&
    validFinanceDate(q.to) &&
    q.from <= q.to &&
    (q.currency === null || currency(q.currency)) &&
    nullableText(q.scope) &&
    (q.status === null || statuses.includes(q.status)) &&
    nullableText(q.transactionsCursor) &&
    nullableText(q.payoutsCursor)
  );
}
export function sameFinanceQuery(a: FinanceQuery, b: FinanceQuery): boolean {
  return (
    ['from', 'to', 'currency', 'scope', 'status', 'transactionsCursor', 'payoutsCursor'] as const
  ).every((k) => a[k] === b[k]);
}
export function money(value: unknown, code: string, scale: number): Money | null {
  if (
    !object(value) ||
    value['currency'] !== code ||
    value['scale'] !== scale ||
    typeof value['amount'] !== 'string' ||
    !Number.isInteger(scale) ||
    scale < 0 ||
    scale > 6
  )
    return null;
  const pattern = new RegExp(
    '^-?(?:0|[1-9][0-9]{0,29})' + (scale ? '\\.[0-9]{' + scale + '}' : '') + '$',
  );
  if (!pattern.test(value['amount'])) return null;
  return { amount: value['amount'], currency: code, scale };
}
/** BigInt integral formatting plus exact fractional digits. No binary floating-point money. */
export function formatMoney(value: Money | null | undefined, locale: string): string {
  if (!value || !money(value, value.currency, value.scale)) return '—';
  const negative = value.amount.startsWith('-');
  const [whole, fraction = ''] = value.amount.replace(/^-/, '').split('.');
  const n = BigInt(whole);
  const fmt = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: value.currency,
    currencyDisplay: 'code',
    minimumFractionDigits: value.scale,
    maximumFractionDigits: value.scale,
  });
  const parts = fmt.formatToParts(negative ? -(n || 1n) : n);
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  return parts
    .map((p) =>
      p.type === 'fraction'
        ? [...fraction].map((d) => digits.format(Number(d))).join('')
        : negative && n === 0n && p.type === 'integer'
          ? digits.format(0)
          : p.value,
    )
    .join('');
}
/** Reject an entire malformed/foreign report. Whitelist fields; never retain gateway/bank payloads. */
export function financeReport(
  value: unknown,
  owner: string,
  query: FinanceQuery,
): FinanceReport | null {
  if (!object(value)) return null;
  const v = value;
  if (
    v['ownerId'] !== owner ||
    v['authorized'] !== true ||
    !object(v['query']) ||
    !sameFinanceQuery(v['query'] as unknown as FinanceQuery, query) ||
    !validFinanceQuery(query) ||
    v['aggregateScope'] !== 'entire-filtered-period' ||
    !timestamp(v['asOf']) ||
    !currency(v['currency']) ||
    !Number.isInteger(v['scale']) ||
    Number(v['scale']) < 0 ||
    Number(v['scale']) > 6 ||
    !text(v['revision'])
  )
    return null;
  const code = v['currency'],
    scale = v['scale'] as number;
  if (query.currency !== null && query.currency !== code) return null;
  const parseMoney = (m: unknown) => {
    if (m === null) return null;
    const parsed = money(m, code, scale);
    if (!parsed) throw Error();
    return parsed;
  };
  try {
    let summary: FinanceReport['summary'] = null;
    if (v['summary'] !== null) {
      if (!object(v['summary'])) return null;
      summary = Object.fromEntries(
        financeMetrics.map((k) => [k, parseMoney((v['summary'] as Record<string, unknown>)[k])]),
      ) as FinanceReport['summary'];
    }
    const breakdown =
      v['breakdown'] === null
        ? null
        : list(v['breakdown'], (r) => {
            if (!text(r['label'])) throw Error();
            return { label: r['label'], amount: parseMoney(r['amount']) };
          });
    const trend =
      v['trend'] === null
        ? null
        : list(v['trend'], (r) => {
            if (
              !validFinanceDate(r['from']) ||
              !validFinanceDate(r['to']) ||
              r['from'] > r['to'] ||
              r['from'] < query.from ||
              r['to'] > query.to
            )
              throw Error();
            return {
              from: r['from'],
              to: r['to'],
              gross: parseMoney(r['gross']),
              commission: parseMoney(r['commission']),
              net: parseMoney(r['net']),
              paid: parseMoney(r['paid']),
            };
          });
    if (trend?.some((r, i) => i > 0 && trend[i - 1].to >= r.from)) return null;
    if (!object(v['filters'])) return null;
    const f = v['filters'];
    if (
      !Array.isArray(f['currencies']) ||
      !f['currencies'].every(currency) ||
      !f['currencies'].includes(code) ||
      new Set(f['currencies']).size !== f['currencies'].length ||
      !Array.isArray(f['statuses']) ||
      !f['statuses'].every((s) => statuses.includes(s)) ||
      new Set(f['statuses']).size !== f['statuses'].length
    )
      return null;
    const scopes = list(f['scopes'], (r) => {
      if (!text(r['reference']) || !text(r['label'])) throw Error();
      return { reference: r['reference'], label: r['label'] };
    });
    if (
      new Set(scopes.map((s) => s.reference)).size !== scopes.length ||
      (query.scope && !scopes.some((s) => s.reference === query.scope)) ||
      (query.status && !f['statuses'].includes(query.status))
    )
      return null;
    const transactions = page(v['transactions'], query.transactionsCursor, (r) => {
      if (
        !text(r['reference']) ||
        !nullableText(r['label']) ||
        !nullableText(r['scope']) ||
        !timestamp(r['date']) ||
        !nullableText(r['originalReference']) ||
        r['originalReference'] === r['reference']
      )
        throw Error();
      // Filter membership and date semantics are confirmed by the adapter; enforce exact returned scope/status too.
      if (r['scope'] !== null && !scopes.some((s) => s.reference === r['scope'])) throw Error();
      const date = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Colombo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(Date.parse(r['date']));
      if (date < query.from || date > query.to) throw Error();
      if (
        (query.scope && r['scope'] !== query.scope) ||
        (query.status && status(r['status']) !== query.status)
      )
        throw Error();
      const type = ['tuition', 'refund', 'reversal', 'adjustment'].includes(String(r['type']))
        ? (r['type'] as FinanceTransaction['type'])
        : 'unknown';
      if ((type === 'refund' || type === 'reversal') && !text(r['originalReference']))
        throw Error();
      return {
        reference: r['reference'],
        scope: r['scope'] as string | null,
        label: r['label'] as string | null,
        date: r['date'],
        type,
        originalReference: r['originalReference'] as string | null,
        status: status(r['status']),
        gross: parseMoney(r['gross']),
        commission: parseMoney(r['commission']),
        deductions: parseMoney(r['deductions']),
        net: parseMoney(r['net']),
      };
    });
    const payouts = page(v['payouts'], query.payoutsCursor, (r) => {
      if (
        !text(r['reference']) ||
        !validFinanceDate(r['from']) ||
        !validFinanceDate(r['to']) ||
        r['from'] > r['to'] ||
        !(r['settledAt'] === null || timestamp(r['settledAt'])) ||
        !(r['transferLast4'] === null || /^\d{4}$/.test(String(r['transferLast4'])))
      )
        throw Error();
      if (status(r['status']) === 'paid' && (!timestamp(r['settledAt']) || r['amount'] === null))
        throw Error();
      return {
        reference: r['reference'],
        from: r['from'],
        to: r['to'],
        amount: parseMoney(r['amount']),
        settledAt: r['settledAt'] as string | null,
        transferLast4: r['transferLast4'] as string | null,
        status: status(r['status']),
      };
    });
    let settings: MaskedPayoutSettings | null = null;
    if (v['settings'] !== null) {
      const s = v['settings'];
      if (
        !object(s) ||
        !text(s['bank']) ||
        typeof s['accountLast4'] !== 'string' ||
        !/^\d{4}$/.test(s['accountLast4']) ||
        !nullableText(s['preference']) ||
        !nullableText(s['destinationLabel']) ||
        [s['bank'], s['preference'], s['destinationLabel']].some(
          (x) => typeof x === 'string' && /\d[\d\s-]{3,}\d/.test(x),
        )
      )
        return null;
      settings = {
        bank: s['bank'],
        accountLast4: s['accountLast4'],
        payee: s['payee'] === 'verified' || s['payee'] === 'pending' ? s['payee'] : 'unknown',
        preference: s['preference'] as string | null,
        destinationLabel: s['destinationLabel'] as string | null,
      };
    }
    return {
      ownerId: owner,
      authorized: true,
      aggregateScope: 'entire-filtered-period',
      query: { ...query },
      asOf: v['asOf'],
      currency: code,
      scale,
      revision: v['revision'],
      summary,
      breakdown,
      trend,
      transactions,
      payouts,
      settings,
      filters: {
        currencies: [...f['currencies']],
        scopes,
        statuses: [...f['statuses']] as FinanceStatus[],
      },
    };
  } catch {
    return null;
  }
}
function list<T>(v: unknown, parse: (row: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(v) || v.length > 1000 || !v.every(object)) throw Error();
  return v.map(parse);
}
function page<T extends { reference: string }>(
  v: unknown,
  cursor: string | null,
  parse: (row: Record<string, unknown>) => T,
): FinancePage<T> | null {
  if (v === null) return null;
  if (
    !object(v) ||
    !(v['total'] === null || (Number.isSafeInteger(v['total']) && Number(v['total']) >= 0)) ||
    !nullableText(v['next']) ||
    (v['next'] !== null && v['next'] === cursor)
  )
    throw Error();
  const records = list(v['records'], parse);
  if (
    new Set(records.map((r) => r.reference)).size !== records.length ||
    (v['total'] !== null && Number(v['total']) < records.length) ||
    (v['next'] !== null && records.length === 0)
  )
    throw Error();
  return { records, total: v['total'] as number | null, next: v['next'] as string | null };
}
