import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { serverReference } from './class-change.model';
import { scheduleInstant } from './schedule-time';
/** Normalized adapter concepts, not deployed DTOs, status policy or endpoint definitions. */
export interface AttendanceScope {
  ownerId: string;
  classReference: string;
  batchReference: string;
}
export interface AttendanceSession {
  reference: string;
  title: string;
  startsAt: string;
  timezone: string;
  statusLabel: string;
  canRead: boolean;
}
export interface AttendanceInterval {
  joinedAt: string | null;
  leftAt: string | null;
}
export interface AttendanceAudit {
  actorLabel: string;
  correctedAt: string;
  reason: string;
  previousLabel: string;
  resultLabel: string;
}
export interface AttendanceRecord {
  studentReference: string;
  displayName: string;
  version: string;
  statusKey: string;
  statusLabel: string;
  durationSeconds: number | null;
  originalStatusLabel: string;
  intervals: AttendanceInterval[];
  audit: AttendanceAudit[] | null;
  correction: {
    allowed: boolean;
    options: { key: string; label: string }[];
    reasonMin: number;
    reasonMax: number;
  };
}
export interface AttendanceSnapshot extends AttendanceScope {
  sessionReference: string;
  version: string;
  state: 'ready' | 'processing';
  records: AttendanceRecord[];
  nextCursor: string | null;
  complete: boolean;
  summary: {
    eligible: number | null;
    present: number | null;
    absent: number | null;
    pending: number | null;
    percentage: number | null;
  };
}
export interface AttendanceCommand extends AttendanceScope {
  sessionReference: string;
  studentReference: string;
  version: string;
  statusKey: string;
  reason: string;
}
export interface TeacherAttendancePort {
  readSessions(scope: AttendanceScope): Observable<unknown>;
  readAttendance(
    scope: AttendanceScope,
    sessionReference: string,
    cursor: string | null,
  ): Observable<unknown>;
  correct(command: AttendanceCommand): Observable<unknown>;
}
export const TEACHER_ATTENDANCE_PORT = new InjectionToken<TeacherAttendancePort | null>(
  'Approved Teacher attendance adapter',
  { providedIn: 'root', factory: () => null },
);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const count = (v: unknown): v is number | null =>
  v === null || (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0);
export function attendanceTimestamp(v: unknown): v is string {
  if (
    !text(v) ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      v,
    )
  )
    return false;
  return (
    scheduleInstant(v.slice(0, 10), v.slice(11, 16), 'UTC') !== null &&
    Number.isFinite(Date.parse(v))
  );
}
const sameScope = (v: AttendanceScope, scope: AttendanceScope) =>
  v.ownerId === scope.ownerId &&
  v.classReference === scope.classReference &&
  v.batchReference === scope.batchReference;
export function attendanceSessions(
  value: unknown,
  scope: AttendanceScope,
): AttendanceSession[] | null {
  const v = value as AttendanceScope & { sessions: AttendanceSession[] };
  if (!v || !sameScope(v, scope) || !Array.isArray(v.sessions)) return null;
  const rows: AttendanceSession[] = [];
  for (const s of v.sessions) {
    if (
      !s ||
      !serverReference(s.reference) ||
      !text(s.title) ||
      !text(s.statusLabel) ||
      !attendanceTimestamp(s.startsAt) ||
      !text(s.timezone) ||
      typeof s.canRead !== 'boolean'
    )
      return null;
    try {
      new Intl.DateTimeFormat('en', { timeZone: s.timezone }).format(0);
    } catch {
      return null;
    }
    rows.push({
      reference: s.reference,
      title: s.title,
      startsAt: s.startsAt,
      timezone: s.timezone,
      statusLabel: s.statusLabel,
      canRead: s.canRead,
    });
  }
  return new Set(rows.map((s) => s.reference)).size === rows.length ? rows : null;
}
export function attendanceRecord(value: unknown): AttendanceRecord | null {
  const r = value as AttendanceRecord;
  if (
    !r ||
    !serverReference(r.studentReference) ||
    ![r.displayName, r.version, r.statusKey, r.statusLabel, r.originalStatusLabel].every(text) ||
    !(
      r.durationSeconds === null ||
      (typeof r.durationSeconds === 'number' &&
        Number.isFinite(r.durationSeconds) &&
        r.durationSeconds >= 0)
    ) ||
    !Array.isArray(r.intervals) ||
    !(r.audit === null || Array.isArray(r.audit))
  )
    return null;
  if (
    !r.intervals.every(
      (i) =>
        i &&
        (i.joinedAt === null || attendanceTimestamp(i.joinedAt)) &&
        (i.leftAt === null || attendanceTimestamp(i.leftAt)) &&
        !(i.joinedAt && i.leftAt && Date.parse(i.leftAt) < Date.parse(i.joinedAt)),
    )
  )
    return null;
  if (
    r.audit &&
    !r.audit.every(
      (a) =>
        a &&
        [a.actorLabel, a.reason, a.previousLabel, a.resultLabel].every(text) &&
        attendanceTimestamp(a.correctedAt),
    )
  )
    return null;
  const c = r.correction;
  if (
    !c ||
    typeof c.allowed !== 'boolean' ||
    !Array.isArray(c.options) ||
    !c.options.every((o) => o && text(o.key) && text(o.label)) ||
    new Set(c.options.map((o) => o.key)).size !== c.options.length ||
    !Number.isSafeInteger(c.reasonMin) ||
    c.reasonMin < 1 ||
    !Number.isSafeInteger(c.reasonMax) ||
    c.reasonMax < c.reasonMin ||
    (c.allowed && !c.options.length)
  )
    return null;
  return {
    studentReference: r.studentReference,
    displayName: r.displayName,
    version: r.version,
    statusKey: r.statusKey,
    statusLabel: r.statusLabel,
    durationSeconds: r.durationSeconds,
    originalStatusLabel: r.originalStatusLabel,
    intervals: r.intervals.map((i) => ({ joinedAt: i.joinedAt, leftAt: i.leftAt })),
    audit:
      r.audit?.map((a) => ({
        actorLabel: a.actorLabel,
        reason: a.reason,
        correctedAt: a.correctedAt,
        previousLabel: a.previousLabel,
        resultLabel: a.resultLabel,
      })) ?? null,
    correction: {
      allowed: c.allowed,
      options: c.options.map((o) => ({ key: o.key, label: o.label })),
      reasonMin: c.reasonMin,
      reasonMax: c.reasonMax,
    },
  };
}
export function attendanceSnapshot(
  value: unknown,
  scope: AttendanceScope,
  session: string,
  cursor: string | null,
): AttendanceSnapshot | null {
  const v = value as AttendanceSnapshot;
  if (
    !v ||
    !sameScope(v, scope) ||
    v.sessionReference !== session ||
    !text(v.version) ||
    !['ready', 'processing'].includes(v.state) ||
    typeof v.complete !== 'boolean' ||
    !(v.nextCursor === null || text(v.nextCursor)) ||
    (v.complete && (cursor !== null || v.nextCursor !== null)) ||
    !Array.isArray(v.records)
  )
    return null;
  const records = v.records.map(attendanceRecord);
  if (
    records.some((r) => !r) ||
    new Set(records.map((r) => r!.studentReference)).size !== records.length
  )
    return null;
  const s = v.summary;
  if (
    !s ||
    ![s.eligible, s.present, s.absent, s.pending].every(count) ||
    !(
      s.percentage === null ||
      (typeof s.percentage === 'number' &&
        Number.isFinite(s.percentage) &&
        s.percentage >= 0 &&
        s.percentage <= 100 &&
        s.eligible !== null &&
        s.eligible > 0)
    )
  )
    return null;
  if (
    s.eligible !== null &&
    ([s.present, s.absent, s.pending].some((n) => n !== null && n > s.eligible!) ||
      (v.complete && s.eligible !== records.length))
  )
    return null;
  // Totals are accepted only for complete, reconciled datasets. Never derive from presence or a partial page.
  const summary =
    v.complete && v.state === 'ready'
      ? {
          eligible: s.eligible,
          present: s.present,
          absent: s.absent,
          pending: s.pending,
          percentage: s.percentage,
        }
      : { eligible: null, present: null, absent: null, pending: null, percentage: null };
  return {
    ...scope,
    sessionReference: session,
    version: v.version,
    state: v.state,
    records: records as AttendanceRecord[],
    complete: v.complete,
    nextCursor: v.nextCursor,
    summary,
  };
}
