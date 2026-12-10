import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EMPTY, NEVER, Subject, of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TEACHER_CLASS_READ_PORT } from './class-management.model';
import { TeacherClasses } from './class-management.service';
import {
  AttendanceRecord,
  AttendanceSnapshot,
  TEACHER_ATTENDANCE_PORT,
  attendanceRecord,
  attendanceSessions,
  attendanceSnapshot,
  attendanceTimestamp,
} from './attendance.model';
import { TeacherAttendance } from './attendance.service';
import { AttendanceComponent } from './attendance/pages/attendance.component';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
const scope = { ownerId: 'a', classReference: 'class-a', batchReference: 'batch-a' };
const classes = [
  {
    ownerId: 'a',
    serverReference: 'class-a',
    version: 'v1',
    title: 'Synthetic Biology',
    statusLabel: 'Approved',
    pricingText: null,
    batches: [
      {
        serverReference: 'batch-a',
        parentReference: 'class-a',
        name: 'Synthetic Batch',
        capacity: 20,
        availableSeats: null,
      },
      {
        serverReference: 'batch-b',
        parentReference: 'class-a',
        name: 'Other Batch',
        capacity: 20,
        availableSeats: null,
      },
    ],
  },
];
const sessions = () => ({
  ...scope,
  sessions: [
    {
      reference: 'session-a',
      title: 'Synthetic Lesson',
      startsAt: '2026-11-27T09:00:00Z',
      timezone: 'Asia/Colombo',
      statusLabel: 'Completed',
      canRead: true,
    },
  ],
});
const record = (): AttendanceRecord => ({
  studentReference: 'student-a',
  displayName: 'Synthetic Student',
  version: 'v1',
  statusKey: 'pending',
  statusLabel: 'Pending',
  durationSeconds: 123,
  originalStatusLabel: 'Pending',
  intervals: [
    { joinedAt: '2026-11-27T09:00:00Z', leftAt: '2026-11-27T09:01:00Z' },
    { joinedAt: '2026-11-27T09:03:00Z', leftAt: null },
  ],
  audit: [],
  correction: {
    allowed: true,
    options: [
      { key: 'present', label: 'Present' },
      { key: 'pending', label: 'Pending' },
    ],
    reasonMin: 5,
    reasonMax: 100,
  },
});
const snapshot = (): AttendanceSnapshot => ({
  ...scope,
  sessionReference: 'session-a',
  version: 's1',
  state: 'ready',
  records: [record()],
  nextCursor: null,
  complete: true,
  summary: { eligible: 1, present: 0, absent: 0, pending: 1, percentage: 0 },
});
function setup(enabled = true, authenticated = true) {
  const port = {
    readSessions: vi.fn(() => of<unknown>(sessions())),
    readAttendance: vi.fn(() => of<unknown>(snapshot())),
    correct: vi.fn(() => of<unknown>({})),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      provideHttpClient(),
      provideHttpClientTesting(),
      TeacherAttendance,
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_CLASS_READ_PORT, useValue: { readCurrent: () => of(classes) } },
      { provide: TEACHER_ATTENDANCE_PORT, useValue: enabled ? port : null },
    ],
  });
  const session = TestBed.inject(SessionService);
  if (authenticated)
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'synthetic-test-only',
      identity: { id: 'a', email: 'synthetic@example.com' },
    });
  const live = TestBed.inject(TeacherAttendance);
  TestBed.flushEffects();
  live.classes.refresh();
  TestBed.flushEffects();
  live.selectClass('class-a');
  live.selectBatch('batch-a');
  TestBed.flushEffects();
  live.loadSessions();
  live.selectSession('session-a');
  live.load();
  TestBed.flushEffects();
  return { live, port, session };
}
afterEach(() => {
  TestBed.resetTestingModule();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});
it.each([
  '2026-02-30T09:00:00Z',
  'invalid',
  '2026-11-27T09:00:00',
  '2026-11-27T25:00:00Z',
  '2026-11-27T09:00:00+99:99',
])('rejects invalid attendance timestamp %s', (value) =>
  expect(attendanceTimestamp(value)).toBe(false),
);
it.each([
  { ownerId: 'b' },
  { classReference: 'other' },
  { batchReference: 'other' },
  { sessions: [{ ...sessions().sessions[0], reference: 'local-session-a' }] },
  { sessions: [{ ...sessions().sessions[0], timezone: 'Invalid/Zone' }] },
  { sessions: [sessions().sessions[0], sessions().sessions[0]] },
])('rejects invalid session ownership/metadata %#', (change) =>
  expect(attendanceSessions({ ...sessions(), ...change }, scope)).toBeNull(),
);
it('whitelists records and audit fields without private student information', () => {
  const r = attendanceRecord({
    ...record(),
    email: 'PRIVATE',
    nic: 'PRIVATE',
    audit: [
      {
        actorLabel: 'Authorized actor',
        correctedAt: '2026-11-27T10:00:00Z',
        reason: 'Valid reason',
        previousLabel: 'Pending',
        resultLabel: 'Present',
        secret: 'PRIVATE',
      },
    ],
  });
  expect(JSON.stringify(r)).not.toContain('PRIVATE');
});
it('uses authoritative duration despite duplicate and overlapping intervals', () => {
  const r = record();
  r.intervals = [
    { joinedAt: '2026-11-27T09:00:00Z', leftAt: '2026-11-27T09:10:00Z' },
    { joinedAt: '2026-11-27T09:00:00Z', leftAt: '2026-11-27T09:10:00Z' },
    { joinedAt: '2026-11-27T09:05:00Z', leftAt: '2026-11-27T09:15:00Z' },
  ];
  expect(attendanceRecord(r)?.durationSeconds).toBe(123);
});
it('preserves unknown duration and missing evidence without classifying absence', () => {
  const r = { ...record(), durationSeconds: null, intervals: [{ joinedAt: null, leftAt: null }] };
  expect(attendanceRecord(r)?.statusKey).toBe('pending');
  expect(attendanceRecord(r)?.durationSeconds).toBeNull();
});
it.each([
  { intervals: [{ joinedAt: 'bad', leftAt: null }] },
  { intervals: [{ joinedAt: '2026-11-27T10:00:00Z', leftAt: '2026-11-27T09:00:00Z' }] },
  { durationSeconds: -1 },
  { studentReference: 'local-student-a' },
  {
    audit: [
      {
        actorLabel: 'Actor',
        reason: 'x',
        previousLabel: 'Pending',
        resultLabel: 'Present',
        correctedAt: 'bad',
      },
    ],
  },
  { correction: { ...record().correction, reasonMin: 0 } },
  {
    correction: {
      ...record().correction,
      options: [
        { key: 'x', label: 'Present' },
        { key: 'x', label: 'Present' },
      ],
    },
  },
])('rejects malformed attendance/evidence/policy %#', (change) =>
  expect(attendanceRecord({ ...record(), ...change })).toBeNull(),
);
it('never presents a partial page summary as full enrollment', () => {
  const data = attendanceSnapshot(
    { ...snapshot(), complete: false, nextCursor: 'cursor' },
    scope,
    'session-a',
    null,
  )!;
  expect(Object.values(data.summary)).toEqual([null, null, null, null, null]);
});
it('does not show processing data as reconciled totals', () =>
  expect(
    attendanceSnapshot({ ...snapshot(), state: 'processing' }, scope, 'session-a', null)?.summary
      .present,
  ).toBeNull());
it.each([0, null])('rejects percentage with zero/unknown denominator %s', (eligible) =>
  expect(
    attendanceSnapshot(
      { ...snapshot(), summary: { ...snapshot().summary, eligible, percentage: 50 } },
      scope,
      'session-a',
      null,
    ),
  ).toBeNull(),
);
it('preserves genuine zero when the backend returns complete empty data', () => {
  const s = {
    ...snapshot(),
    records: [],
    summary: { eligible: 0, present: 0, absent: 0, pending: 0, percentage: null },
  };
  expect(attendanceSnapshot(s, scope, 'session-a', null)?.summary.eligible).toBe(0);
});
it.each([
  { ownerId: 'b' },
  { sessionReference: 'other' },
  { batchReference: 'other' },
  { records: [record(), record()] },
  { nextCursor: 'next', complete: true },
])('rejects attendance scope/page mismatch %#', (change) =>
  expect(attendanceSnapshot({ ...snapshot(), ...change }, scope, 'session-a', null)).toBeNull(),
);
it('keeps production retrieval gated without a contract', () => {
  const { live, port } = setup(false);
  live.loadSessions();
  live.load();
  expect(port.readSessions).not.toHaveBeenCalled();
  expect(live.snapshot()).toBeNull();
  expect(live.available).toBe(false);
});
it('cannot retrieve attendance without an authenticated Teacher', () => {
  const { live, port } = setup(true, false);
  expect(port.readSessions).not.toHaveBeenCalled();
  expect(live.snapshot()).toBeNull();
});
it.each([
  ['local-class-a', 'batch-a'],
  ['class-a', 'forged-batch'],
])('rejects invalid/private parents %s', (c, b) => {
  const { live, port } = setup();
  port.readSessions.mockClear();
  live.selectClass(c);
  live.selectBatch(b);
  live.loadSessions();
  expect(port.readSessions).not.toHaveBeenCalled();
});
it('requires explicit session attendance permission, regardless of status label', () => {
  const { live, port } = setup();
  live.selectBatch('batch-a');
  port.readSessions.mockReturnValue(
    of({
      ...sessions(),
      sessions: [{ ...sessions().sessions[0], canRead: false, statusLabel: 'Cancelled' }],
    }),
  );
  live.loadSessions();
  live.selectSession('session-a');
  port.readAttendance.mockClear();
  live.load();
  expect(port.readAttendance).not.toHaveBeenCalled();
});
it('permits explicit authoritative access to historical/cancelled sessions without invented timing rules', () => {
  const { live, port } = setup();
  live.selectBatch('batch-a');
  port.readSessions.mockReturnValue(
    of({ ...sessions(), sessions: [{ ...sessions().sessions[0], statusLabel: 'Cancelled' }] }),
  );
  live.loadSessions();
  live.selectSession('session-a');
  live.load();
  expect(live.snapshot()).not.toBeNull();
});
it('filters only loaded records and exposes no fake rows', () => {
  const { live } = setup();
  expect(live.filtered().length).toBe(1);
  live.search.set('missing');
  expect(live.filtered()).toEqual([]);
  live.search.set('student');
  live.status.set('present');
  expect(live.filtered()).toEqual([]);
  live.status.set('pending');
  expect(live.filtered().length).toBe(1);
});
it('clears obsolete child selections and data', () => {
  const { live } = setup();
  live.selectClass('class-a');
  expect(live.batchId()).toBe('');
  expect(live.sessions()).toEqual([]);
  expect(live.snapshot()).toBeNull();
});
it('clears data and rejects late reads after changing batches', () => {
  const { live, port } = setup();
  const stream = new Subject<unknown>();
  port.readAttendance.mockReturnValue(stream);
  live.load();
  live.selectBatch('batch-b');
  stream.next(snapshot());
  expect(live.snapshot()).toBeNull();
});
it('clears data immediately when account identity changes', () => {
  const { live, session } = setup();
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'synthetic-b',
    identity: { id: 'b', email: 'b@example.com' },
  });
  expect(live.snapshot()).toBeNull();
  TestBed.flushEffects();
  expect(live.sessions()).toEqual([]);
});
it('clears attendance on logout', async () => {
  const { live, session } = setup();
  await session.logout();
  expect(live.snapshot()).toBeNull();
  expect(live.classId()).toBe('');
});
it('invalidates attendance when confirmed class ownership/metadata changes', () => {
  const { live } = setup();
  vi.spyOn(live.classes, 'confirmed').mockReturnValue([]);
  live.selectClass('forged');
  expect(live.snapshot()).toBeNull();
});
it.each([
  EMPTY,
  throwError(() => ({ code: 'permission-denied' })),
  throwError(() => ({ code: 'session-unavailable' })),
  of({}),
])('handles unavailable/empty/malformed responses without zero attendance %#', (response) => {
  const { live, port } = setup();
  port.readAttendance.mockReturnValue(response);
  live.load();
  expect(live.snapshot()).toBeNull();
  expect(live.message()).not.toBe('');
  expect(live.busy()).toBe(false);
});
it('deduplicates reads and only accepts adapter-issued pagination cursors', () => {
  const { live, port } = setup();
  port.readAttendance.mockClear();
  live.load('forged');
  expect(port.readAttendance).not.toHaveBeenCalled();
  port.readAttendance.mockReturnValue(NEVER);
  live.load();
  live.load();
  expect(port.readAttendance).toHaveBeenCalledTimes(1);
});
function edit(live: TeacherAttendance) {
  live.openCorrection(live.snapshot()!.records[0]);
  live.proposed.set('present');
  live.reason.set('Authorized correction reason');
}
it('requires permitted value and backend reason policy before review', () => {
  const { live, port } = setup();
  edit(live);
  live.reason.set(' ');
  live.review();
  live.submit();
  expect(port.correct).not.toHaveBeenCalled();
  live.reason.set('Valid reason');
  live.proposed.set('forged');
  expect(live.validCorrection()).toBe(false);
  live.proposed.set('pending');
  expect(live.validCorrection()).toBe(false);
});
it('does not submit before confirmation and supports cancellation', () => {
  const { live, port } = setup();
  edit(live);
  live.submit();
  expect(port.correct).not.toHaveBeenCalled();
  live.closeCorrection();
  expect(live.snapshot()?.records[0].statusKey).toBe('pending');
});
it('deduplicates corrections and binds the immutable original version and scope', () => {
  const { live, port } = setup();
  port.correct.mockReturnValue(NEVER);
  edit(live);
  live.review();
  live.submit();
  live.submit();
  expect(port.correct).toHaveBeenCalledTimes(1);
  expect(port.correct.mock.calls[0]).toEqual([
    {
      ...scope,
      sessionReference: 'session-a',
      studentReference: 'student-a',
      version: 'v1',
      statusKey: 'present',
      reason: 'Authorized correction reason',
    },
  ]);
  expect(live.snapshot()?.records[0].statusKey).toBe('pending');
});
const result = () => ({
  ...scope,
  sessionReference: 'session-a',
  studentReference: 'student-a',
  baseVersion: 'v1',
  outcome: 'confirmed',
  record: {
    ...record(),
    version: 'v2',
    statusKey: 'present',
    statusLabel: 'Present',
    audit: [
      {
        actorLabel: 'Backend Teacher',
        correctedAt: '2026-11-27T10:00:00Z',
        reason: 'Authorized correction reason',
        previousLabel: 'Pending',
        resultLabel: 'Present',
      },
    ],
  },
});
it('accepts correction only with authoritative audit and preserved evidence, then requires summary refresh', () => {
  const { live, port } = setup();
  port.correct.mockReturnValue(of(result()));
  edit(live);
  live.review();
  live.submit();
  expect(live.message()).toContain('Correction confirmed');
  expect(live.snapshot()).toBeNull();
  expect(port.readAttendance).toHaveBeenCalledTimes(1);
});
it.each([
  { ownerId: 'b' },
  { baseVersion: 'wrong' },
  { record: { ...result().record, intervals: [] } },
  { record: { ...result().record, audit: [] } },
  { record: { ...result().record, studentReference: 'other' } },
  { record: { ...result().record, version: 'v1' } },
])('rejects forged correction success %#', (change) => {
  const { live, port } = setup();
  port.correct.mockReturnValue(of({ ...result(), ...change }));
  edit(live);
  live.review();
  live.submit();
  expect(live.message()).toContain('unconfirmed');
  expect(live.snapshot()).toBeNull();
});
it.each([EMPTY, throwError(() => new Error('Private transport error')), of({})])(
  'does not replay unknown correction outcomes %#',
  (response) => {
    const { live, port } = setup();
    port.correct.mockReturnValue(response);
    edit(live);
    live.review();
    live.submit();
    expect(live.message()).toContain('unconfirmed');
    live.load();
    expect(live.canCorrect(live.snapshot()!.records[0])).toBe(false);
    expect(port.correct).toHaveBeenCalledTimes(1);
    expect(live.message()).not.toContain('Private');
  },
);
it('requires reconciliation after mutation timeout without automatic replay', async () => {
  const { live, port } = setup();
  vi.useFakeTimers();
  port.correct.mockReturnValue(NEVER);
  edit(live);
  live.review();
  live.submit();
  await vi.advanceTimersByTimeAsync(30001);
  expect(live.message()).toContain('unconfirmed');
  expect(port.correct).toHaveBeenCalledTimes(1);
});
it.each(['permission-denied', 'conflict'])(
  'handles correction failure %s without success',
  (code) => {
    const { live, port } = setup();
    port.correct.mockReturnValue(throwError(() => ({ code })));
    edit(live);
    live.review();
    live.submit();
    expect(live.snapshot()).toBeNull();
    expect(live.writing()).toBe(false);
  },
);
it('keeps a definitively rejected correction editable', () => {
  const { live, port } = setup();
  port.correct.mockReturnValue(of({ ...result(), outcome: 'rejected' }));
  edit(live);
  live.review();
  live.submit();
  expect(live.message()).toContain('rejected');
  expect(live.reviewed()).toBe(false);
  expect(live.validCorrection()).toBe(true);
});
it('rejects a late correction response after context changes', () => {
  const { live, port } = setup();
  const stream = new Subject<unknown>();
  port.correct.mockReturnValue(stream);
  edit(live);
  live.review();
  live.submit();
  live.selectSession('other');
  stream.next(result());
  expect(live.snapshot()).toBeNull();
  expect(live.message()).not.toContain('confirmed');
});
it('does not persist attendance or infer records from LiveKit participants', () => {
  const { live } = setup();
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  live.load();
  expect(live.snapshot()!.records.length).toBe(1);
  expect(writes).not.toHaveBeenCalled();
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('Synthetic Student');
  expect(JSON.stringify(live.snapshot())).not.toContain('participant');
});
it('renders authorized records, original evidence and audit without private fields', async () => {
  setup();
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/attendance', AttendanceComponent);
  page.attendance.selectClass('class-a');
  page.attendance.selectBatch('batch-a');
  page.attendance.loadSessions();
  page.attendance.selectSession('session-a');
  page.attendance.load();
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('Synthetic Student');
  expect(harness.routeNativeElement!.textContent).toContain('Join and leave evidence');
  expect(harness.routeNativeElement!.textContent).toContain('123');
});
it('renders unavailable data as a dash and keeps correction operations absent', async () => {
  setup(false);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/teacher/attendance', AttendanceComponent);
  expect(harness.routeNativeElement!.textContent).toContain('Attendance records unavailable');
  expect(harness.routeNativeElement!.textContent).not.toContain('Synthetic Student');
  expect(harness.routeNativeElement!.textContent).toContain('—');
});
it('has translations for attendance operations and errors', () => {
  for (const key of [
    'Attendance',
    'Correct attendance',
    'Attendance summary',
    'Attendance access denied.',
    'Correction reason',
    'Session history',
  ])
    expect(tutorTranslations[key]?.every((v) => !!v)).toBe(true);
});
it('distinguishes confirmed empty session history from unavailable history', () => {
  const { live, port } = setup();
  live.selectBatch('batch-a');
  expect(live.sessionsLoaded()).toBe(false);
  port.readSessions.mockReturnValue(of({ ...scope, sessions: [] }));
  live.loadSessions();
  expect(live.sessionsLoaded()).toBe(true);
  expect(live.sessions()).toEqual([]);
});

it('shows a read loading state and discards late session history after selection changes', () => {
  const { live, port } = setup();
  const stream = new Subject<unknown>();
  port.readSessions.mockReturnValue(stream);
  live.loadSessions();
  expect(live.busy()).toBe(true);
  live.selectClass('other');
  stream.next(sessions());
  expect(live.sessions()).toEqual([]);
  expect(live.busy()).toBe(false);
});
it('retrieves only the supplied next cursor and keeps partial totals unavailable', () => {
  const { live, port } = setup();
  port.readAttendance.mockReturnValue(
    of({ ...snapshot(), complete: false, nextCursor: 'approved-next' }),
  );
  live.load();
  port.readAttendance.mockClear();
  live.load('approved-next');
  expect(port.readAttendance).toHaveBeenCalledWith(scope, 'session-a', 'approved-next');
  expect(live.snapshot()?.summary.eligible).toBeNull();
});
it('does not correct a forged record or processing session', () => {
  const { live, port } = setup();
  expect(live.canCorrect(record())).toBe(false);
  port.readAttendance.mockReturnValue(of({ ...snapshot(), state: 'processing' }));
  live.load();
  expect(live.canCorrect(live.snapshot()!.records[0])).toBe(false);
});
it('respects authoritative denial of record correction', () => {
  const { live, port } = setup();
  port.readAttendance.mockReturnValue(
    of({
      ...snapshot(),
      records: [{ ...record(), correction: { ...record().correction, allowed: false } }],
    }),
  );
  live.load();
  live.openCorrection(live.snapshot()!.records[0]);
  expect(live.correction()).toBeNull();
});
it('preserves all previous audit entries before accepting a new correction', () => {
  const { live, port } = setup();
  const old = {
    actorLabel: 'Earlier actor',
    correctedAt: '2026-11-27T09:30:00Z',
    reason: 'Original reason',
    previousLabel: 'Unavailable',
    resultLabel: 'Pending',
  };
  port.readAttendance.mockReturnValue(
    of({ ...snapshot(), records: [{ ...record(), audit: [old] }] }),
  );
  live.load();
  port.correct.mockReturnValue(of(result()));
  edit(live);
  live.review();
  live.submit();
  expect(live.message()).toContain('unconfirmed');
});
it('a fresh authoritative record version permits a new reviewed correction after reconciliation', () => {
  const { live, port } = setup();
  edit(live);
  live.review();
  live.submit();
  port.readAttendance.mockReturnValue(
    of({ ...snapshot(), records: [{ ...record(), version: 'v2' }] }),
  );
  live.load();
  expect(live.canCorrect(live.snapshot()!.records[0])).toBe(true);
  expect(port.correct).toHaveBeenCalledTimes(1);
});
it('drops pending correction outcomes on component destruction', () => {
  const { live, port } = setup();
  const stream = new Subject<unknown>();
  port.correct.mockReturnValue(stream);
  edit(live);
  live.review();
  live.submit();
  TestBed.resetTestingModule();
  stream.next(result());
  expect(live.snapshot()).toBeNull();
  expect(live.correction()).toBeNull();
});
it('renders correction review, required reason and cancel using isolated synthetic data', async () => {
  setup();
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/attendance', AttendanceComponent);
  const live = page.attendance;
  live.selectClass('class-a');
  live.selectBatch('batch-a');
  live.loadSessions();
  live.selectSession('session-a');
  live.load();
  harness.detectChanges();
  const dialog = harness.routeNativeElement!.querySelector('dialog')!;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  page.open(live.snapshot()!.records[0]);
  harness.detectChanges();
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('Correction reason');
  expect(live.validCorrection()).toBe(false);
  live.proposed.set('present');
  live.reason.set('Authorized correction reason');
  live.review();
  harness.detectChanges();
  expect(dialog.textContent).toContain('Confirm attendance correction');
  expect(dialog.textContent).toContain('Original provider evidence is preserved');
  page.close();
  harness.detectChanges();
  expect(dialog.open).toBe(false);
  expect(live.snapshot()!.records[0].statusKey).toBe('pending');
});
it('blocks route departure while an attendance mutation is pending', async () => {
  const { port } = setup();
  port.correct.mockReturnValue(NEVER);
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/attendance', AttendanceComponent);
  const live = page.attendance;
  live.selectClass('class-a');
  live.selectBatch('batch-a');
  live.loadSessions();
  live.selectSession('session-a');
  live.load();
  edit(live);
  live.review();
  live.submit();
  expect(await TestBed.inject(Router).navigateByUrl('/teacher/schedule')).toBe(false);
});
it('formats returned evidence in the selected session timezone', async () => {
  setup();
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/attendance', AttendanceComponent);
  const live = page.attendance;
  live.selectClass('class-a');
  live.selectBatch('batch-a');
  live.loadSessions();
  live.selectSession('session-a');
  expect(page.timestamp('2026-11-27T09:00:00Z')).toContain('14:30');
  expect(page.timestamp(null)).toBe('—');
});
