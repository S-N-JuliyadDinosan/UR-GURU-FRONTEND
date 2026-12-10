import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LucideAngularModule } from 'lucide-angular';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TEACHER_DASHBOARD_PORT } from './teacher-account.model';
import { TeacherClock } from './teacher-clock.service';
import { TeacherClasses } from './class-management.service';
import { batchSchedules, classBundle, TEACHER_CLASS_READ_PORT } from './class-management.model';
import { TutorDraftService } from './tutor-draft.service';
import { TutorActivity } from './tutor-activity.service';
import { TutorSessionState } from './session-state.service';
import { TeacherRoster } from './roster.service';
import { rosterSnapshot, TEACHER_ROSTER_PORT } from './roster.model';
import { endTime, overlaps, sameDayDuration, scheduleInstant } from './schedule-time';
import { ScheduleComponent } from './schedule/pages/schedule.component';
import { StudentsComponent } from './students/pages/students.component';
import { DraftConfirmation } from './draft-confirmation.component';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
const timing = (time = '09:00') => ({
  date: '2027-01-02',
  time,
  duration: 45,
  timezone: 'Asia/Colombo',
});
const confirmed = [
  {
    ownerId: 'a',
    serverReference: 'class-a',
    version: 'v1',
    title: 'Authorized class',
    statusLabel: 'Backend state',
    pricingText: null,
    batches: [
      {
        serverReference: 'batch-a',
        parentReference: 'class-a',
        name: 'Batch A',
        capacity: 20,
        availableSeats: null,
      },
      {
        serverReference: 'batch-b',
        parentReference: 'class-a',
        name: 'Batch B',
        capacity: 20,
        availableSeats: null,
      },
    ],
  },
];
const rosterResponse = (batch = 'batch-a') => ({
  ownerId: 'a',
  classReference: 'class-a',
  batchReference: batch,
  capacity: 20,
  enrolledCount: 1,
  reservedCount: null,
  availableSeats: null,
  students: [
    {
      reference: 'student-test',
      displayName: 'Synthetic Student',
      enrollmentLabel: 'Enrolled',
      nic: 'MUST-NOT-COPY',
      email: 'private@example.com',
    },
  ],
  nextCursor: null,
});
function setup(port: unknown = null, production = true) {
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherRoster,
      {
        provide: APP_SETTINGS,
        useValue: { production, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_CLASS_READ_PORT, useValue: { readCurrent: () => of(confirmed) } },
      { provide: TEACHER_ROSTER_PORT, useValue: port },
    ],
  });
  const session = TestBed.inject(SessionService);
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-only',
    identity: { id: 'a', email: 'a@example.com' },
  });
  const tutor = TestBed.inject(TutorDraftService);
  tutor.subjects.set(['Biology']);
  tutor.preferences.set({
    grades: ['Grade 12'],
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    qualification: 'BSc',
  });
  const classes = TestBed.inject(TeacherClasses);
  TestBed.flushEffects();
  const classId = classes.saveOffering({
    title: 'Synthetic Class',
    subject: 'Biology',
    grade: 'Grade 12',
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    description: 'Private science draft',
    capacity: 20,
  })!;
  const batchId = classes.saveBatch(classId, {
    name: 'Synthetic Batch',
    capacity: 20,
    ...timing(),
  })!;
  classes.refresh();
  TestBed.flushEffects();
  return { classes, classId, batchId, session, roster: TestBed.inject(TeacherRoster) };
}
const currentBatch = (classes: TeacherClasses, id: string) =>
  classes.batches().find((b) => b.localId === id)!;
afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
});
it.each([
  ['', '09:00'],
  ['2027-02-30', '09:00'],
  ['2027-01-02', ''],
  ['2027-01-02', '24:01'],
  ['2027-01-02', '12:60'],
])('rejects invalid local timestamp %s %s', (date, time) =>
  expect(scheduleInstant(date, time, 'Asia/Colombo')).toBeNull(),
);
it('converts Colombo to the previous UTC date without browser offsets', () =>
  expect(scheduleInstant('2027-01-02', '01:00', 'Asia/Colombo')).toBe(
    Date.parse('2027-01-01T19:30:00Z'),
  ));
it('does not infer an unknown timezone', () =>
  expect(scheduleInstant('2027-01-02', '09:00', null)).toBeNull());
it('rejects invalid timezone', () =>
  expect(scheduleInstant('2027-01-02', '09:00', 'Invalid/Zone')).toBeNull());
it('rejects nonexistent DST wall time', () =>
  expect(scheduleInstant('2027-03-14', '02:30', 'America/New_York')).toBeNull());
it.each([0, -1, NaN, Infinity])('rejects nonpositive/invalid duration %s', (duration) =>
  expect(sameDayDuration('09:00', duration)).toBe(false),
);
it('retains unavailable duration without assuming sixty', () => {
  expect(sameDayDuration('09:00', null)).toBe(true);
  expect(endTime('09:00', null)).toBeNull();
});
it('does not reinterpret an overnight end', () => {
  expect(sameDayDuration('23:30', 45)).toBe(false);
  expect(endTime('23:30', 45)).toBeNull();
});
it('allows a session ending exactly at midnight', () => expect(endTime('23:30', 30)).toBe('24:00'));
it.each([
  ['09:00', true],
  ['09:30', true],
  ['09:45', false],
  ['10:00', false],
])('handles interval boundaries %s', (time, expected) =>
  expect(overlaps(timing(), timing(time))).toBe(expected),
);
it('marks incomplete conflict data as unknown', () =>
  expect(overlaps({ ...timing(), duration: null }, timing())).toBeNull());
it('compares intervals across timezone representations', () =>
  expect(overlaps(timing(), { ...timing('03:45'), timezone: 'UTC' })).toBe(true));
it('creates multiple stable schedules and edits only the selected one', () => {
  const { classes, batchId } = setup();
  const original = currentBatch(classes, batchId).schedule.localId;
  const added = classes.saveSchedule(
    batchId,
    timing('11:00'),
    currentBatch(classes, batchId).revision,
  )!;
  expect(batchSchedules(currentBatch(classes, batchId)).map((s) => s.localId)).toEqual([
    original,
    added,
  ]);
  classes.saveSchedule(batchId, timing('12:00'), currentBatch(classes, batchId).revision, added);
  expect(batchSchedules(currentBatch(classes, batchId)).map((s) => s.time)).toEqual([
    '09:00',
    '12:00',
  ]);
});
it('rejects stale repeated schedule creation', () => {
  const { classes, batchId } = setup();
  const revision = currentBatch(classes, batchId).revision;
  expect(classes.saveSchedule(batchId, timing(), revision)).toBeTruthy();
  expect(classes.saveSchedule(batchId, timing(), revision)).toBeNull();
});
it('rejects missing/cross-batch parent edits', () => {
  const { classes, batchId } = setup();
  expect(classes.saveSchedule('foreign', timing(), 1)).toBeNull();
  expect(classes.saveSchedule(batchId, timing(), 1, 'foreign-schedule')).toBeNull();
});
it('rejects overnight mutations independently of form validation', () => {
  const { classes, batchId } = setup();
  expect(classes.saveSchedule(batchId, timing('23:50'), 1)).toBeNull();
});
it('discards one schedule while retaining its batch and sibling', () => {
  const { classes, batchId } = setup();
  const first = currentBatch(classes, batchId).schedule.localId;
  classes.saveSchedule(batchId, timing('11:00'), 1);
  expect(classes.discardSchedule(batchId, first, 2)).toBe(true);
  expect(classes.batches()).toHaveLength(1);
  expect(batchSchedules(currentBatch(classes, batchId))).toHaveLength(1);
  expect(TestBed.inject(TutorActivity).schedule()).toHaveLength(1);
});
it('rejects malformed additional schedule parents without replacing stored data', () => {
  const { classes, batchId } = setup();
  classes.saveSchedule(batchId, timing('11:00'), 1);
  const state = TestBed.inject(TutorSessionState).field<any>('class-management-v1', null);
  const bad = structuredClone(state());
  bad.batches[0].schedules[0].batchId = 'foreign';
  expect(classBundle(bad, classes.ownerKey())).toBeNull();
});
it('sorts private schedules by real instant across UTC date boundaries', () => {
  const { classes, batchId } = setup();
  classes.saveSchedule(
    batchId,
    { date: '2027-01-02', time: '01:00', duration: null, timezone: 'Asia/Colombo' },
    1,
  );
  classes.saveSchedule(
    batchId,
    { date: '2027-01-01', time: '20:00', duration: null, timezone: 'UTC' },
    2,
  );
  expect(
    TestBed.inject(TutorActivity)
      .schedule()
      .slice(0, 2)
      .map((s) => s.time),
  ).toEqual(['01:00', '20:00']);
});
it('removes all child schedules with a discarded batch', () => {
  const { classes, batchId } = setup();
  classes.saveSchedule(batchId, timing('11:00'), 1);
  classes.discardBatch(batchId, 2);
  expect(TestBed.inject(TutorActivity).schedule()).toEqual([]);
});
it('keeps server mutations disabled for schedule drafts', () => {
  const { classes } = setup();
  expect(classes.serverWritesAvailable).toBe(false);
  expect(classes.publicationAvailable).toBe(false);
});
it('hides private schedules after account replacement', () => {
  const { classes, session } = setup();
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'another-test',
    identity: { id: 'b', email: 'b@example.com' },
  });
  expect(classes.batches()).toEqual([]);
  expect(TestBed.inject(TutorActivity).schedule()).toEqual([]);
});
it('retains T09 original schedules without remigration or duplication', () => {
  const { classes, batchId } = setup();
  const old = { ...currentBatch(classes, batchId) };
  delete old.schedules;
  delete old.scheduleDiscarded;
  const state = TestBed.inject(TutorSessionState).field<any>('class-management-v1', null);
  state.set({ ...state(), batches: [old] });
  expect(batchSchedules(classes.batches()[0])).toHaveLength(1);
});
it('whitelists student fields and keeps unavailable counts distinct from zero', () => {
  const result = rosterSnapshot(rosterResponse(), 'a', 'class-a', 'batch-a', 20)!;
  expect(result.students[0]).toEqual({
    reference: 'student-test',
    displayName: 'Synthetic Student',
    enrollmentLabel: 'Enrolled',
  });
  expect(result.availableSeats).toBeNull();
  expect(result.reservedCount).toBeNull();
});
it('accepts authoritative zero and empty roster', () => {
  const result = rosterSnapshot(
    { ...rosterResponse(), students: [], enrolledCount: 0, availableSeats: 0, reservedCount: 20 },
    'a',
    'class-a',
    'batch-a',
    20,
  )!;
  expect(result.enrolledCount).toBe(0);
  expect(result.availableSeats).toBe(0);
});
it.each([
  { ownerId: 'other' },
  { classReference: 'other' },
  { batchReference: 'other' },
  { capacity: 21 },
  { availableSeats: 21 },
  { enrolledCount: -1 },
  { students: [{ reference: 'x', displayName: 'name' }] },
  { nextCursor: '' },
])('rejects unauthorized or malformed roster %j', (change) =>
  expect(
    rosterSnapshot({ ...rosterResponse(), ...change }, 'a', 'class-a', 'batch-a', 20),
  ).toBeNull(),
);
it('does not derive availability from a partial roster', () => {
  const result = rosterSnapshot(
    { ...rosterResponse(), enrolledCount: 10, nextCursor: 'page2' },
    'a',
    'class-a',
    'batch-a',
    20,
  )!;
  expect(result.students).toHaveLength(1);
  expect(result.enrolledCount).toBe(10);
  expect(result.availableSeats).toBeNull();
});
it('leaves unavailable roster null without claiming an empty class', () => {
  const { roster } = setup();
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load();
  expect(roster.snapshot()).toBeNull();
  expect(roster.available).toBe(false);
});
it('does not request students for local or unknown batch identifiers', () => {
  const readBatch = vi.fn(() => of(rosterResponse()));
  const { roster, classId, batchId } = setup({ readBatch });
  roster.select(classId, batchId);
  TestBed.flushEffects();
  roster.load();
  expect(readBatch).not.toHaveBeenCalled();
  roster.select('class-a', 'unauthorized');
  TestBed.flushEffects();
  roster.load();
  expect(readBatch).not.toHaveBeenCalled();
});
it('loads only an owned confirmed batch and prevents duplicate requests', () => {
  const stream = new Subject<unknown>(),
    readBatch = vi.fn(() => stream);
  const { roster } = setup({ readBatch });
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load();
  roster.load();
  expect(readBatch).toHaveBeenCalledTimes(1);
  expect(roster.busy()).toBe(true);
  stream.next(rosterResponse());
  stream.complete();
  expect(roster.snapshot()?.enrolledCount).toBe(1);
  expect(roster.busy()).toBe(false);
});
it('rejects old roster responses immediately when switching batches', () => {
  const stream = new Subject<unknown>();
  const { roster } = setup({ readBatch: () => stream });
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load();
  roster.select('class-a', 'batch-b');
  stream.next(rosterResponse());
  expect(roster.snapshot()).toBeNull();
});
it('invalidates roster immediately on account change', () => {
  const { roster, session } = setup({ readBatch: () => of(rosterResponse()) });
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load();
  expect(roster.snapshot()).toBeTruthy();
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-b',
    identity: { id: 'b', email: 'b@example.com' },
  });
  expect(roster.snapshot()).toBeNull();
});
it.each([
  EMPTY,
  throwError(() => new Error('private error must not be copied')),
  of({ wrong: true }),
])('provides safe roster error for empty/malformed/failed adapters', (response) => {
  const { roster } = setup({ readBatch: () => response });
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load();
  expect(roster.snapshot()).toBeNull();
  expect(roster.busy()).toBe(false);
  expect(roster.error()).toBe('Roster could not be retrieved. Retry when available.');
});
it('uses only the returned authorized pagination cursor', () => {
  const readBatch = vi.fn(() => of({ ...rosterResponse(), nextCursor: 'next-approved-page' }));
  const { roster } = setup({ readBatch });
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load('guessed');
  expect(readBatch).not.toHaveBeenCalled();
  roster.load();
  roster.load('next-approved-page');
  expect(readBatch).toHaveBeenLastCalledWith('class-a', 'batch-a', 'next-approved-page');
});
it('renders unavailable private roster with capacity and without fixtures', async () => {
  const { classId, batchId } = setup();
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(
    '/teacher/students?classId=' + classId + '&batchId=' + batchId,
    StudentsComponent,
  );
  expect(harness.routeNativeElement!.textContent).toContain(
    'Private batch drafts have no enrolled student roster.',
  );
  expect(harness.routeNativeElement!.textContent).toContain('Configured capacity');
  expect(harness.routeNativeElement!.textContent).not.toContain('Synthetic Student');
});
it('renders only whitelisted roster fields and searches the authorized page', async () => {
  setup({ readBatch: () => of(rosterResponse()) });
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(
    '/teacher/students?classId=class-a&batchId=batch-a',
    StudentsComponent,
  );
  TestBed.flushEffects();
  page.roster.load();
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('Synthetic Student');
  expect(harness.routeNativeElement!.textContent).not.toContain('MUST-NOT-COPY');
  page.search = 'not-found';
  expect(page.filtered()).toEqual([]);
});
it('protects unsaved schedule navigation and preserves form data on cancellation', async () => {
  const { classId, batchId } = setup();
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(
    '/teacher/schedule?classId=' + classId + '&batchId=' + batchId + '&step=create',
    ScheduleComponent,
  );
  page.draft.time = '12:30';
  const confirmation = harness.routeDebugElement!.injector.get(DraftConfirmation);
  const navigation = TestBed.inject(Router).navigateByUrl('/teacher/students');
  await vi.waitFor(() => expect(confirmation.request()?.kind).toBe('unsaved'));
  confirmation.answer(false);
  expect(await navigation).toBe(false);
  expect(page.draft.time).toBe('12:30');
});
it('does not count private schedules as confirmed upcoming sessions', () => {
  const { classes, batchId } = setup();
  classes.saveSchedule(batchId, timing('11:00'), 1);
  expect(TestBed.inject(TutorActivity).schedule()).toHaveLength(2);
  expect(classes.account.upcoming()).toEqual([]);
  expect(classes.account.dashboard()).toBeNull();
});
it('includes translations for schedule and roster warnings', () => {
  for (const key of [
    'Create private schedule',
    'Potential overlaps',
    'Loading authorized roster',
    'Configured capacity',
    'Private batch drafts have no enrolled student roster.',
  ])
    expect(tutorTranslations[key].every((text) => text.length > 0)).toBe(true);
});

it('refreshes previously-read unavailable confirmed class data when its adapter resolves', () => {
  const stream = new Subject<unknown>();
  TestBed.resetTestingModule();
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_CLASS_READ_PORT, useValue: { readCurrent: () => stream } },
    ],
  });
  const session = TestBed.inject(SessionService);
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-only',
    identity: { id: 'a', email: 'a@example.com' },
  });
  const store = TestBed.inject(TeacherClasses);
  TestBed.flushEffects();
  expect(store.confirmed()).toBeNull();
  store.refresh();
  stream.next(confirmed);
  expect(store.confirmed()).toHaveLength(1);
});
it('updates cached unavailable dashboard data and clock-driven confirmed filters', async () => {
  const stream = new Subject<unknown>();
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_DASHBOARD_PORT, useValue: { readCurrent: () => stream } },
    ],
  });
  TestBed.inject(SessionService).acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-only',
    identity: { id: 'a', email: 'a@example.com' },
  });
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/schedule', ScheduleComponent);
  const now = Date.parse('2027-01-02T00:00:00Z');
  TestBed.inject(TeacherClock).now.set(now);
  expect(page.classes.account.dashboard()).toBeNull();
  const lesson = (reference: string, state: string, offset: number) => ({
    reference,
    title: reference,
    subject: 'Biology',
    startsAt: new Date(now + offset).toISOString(),
    timezone: 'Asia/Colombo',
    durationMinutes: 45,
    state,
  });
  stream.next({
    ownerId: 'a',
    activeOfferings: null,
    enrolledStudents: null,
    earnings: null,
    sessions: [
      lesson('future', 'scheduled', 3600000),
      lesson('past', 'scheduled', -3600000),
      lesson('cancelled', 'cancelled', 3600000),
      lesson('completed', 'completed', -3600000),
    ],
  });
  expect(page.confirmedRows().map((s) => s.reference)).toEqual(['future']);
  page.confirmedPeriod.set('past');
  expect(page.confirmedRows().map((s) => s.reference)).toEqual(['past', 'completed']);
  page.confirmedPeriod.set('upcoming');
  TestBed.inject(TeacherClock).now.set(now + 7200000);
  expect(page.confirmedRows()).toEqual([]);
});
it('detects cross-batch overlaps, excludes the edited record and warns on duplicate unknown durations', async () => {
  const { classes, classId, batchId } = setup();
  classes.saveBatch(classId, { name: 'Another batch', capacity: 20, ...timing('09:15') });
  const harness = await RouterTestingHarness.create();
  const id = currentBatch(classes, batchId).schedule.localId;
  const page = await harness.navigateByUrl(
    '/teacher/schedule?classId=' + classId + '&batchId=' + batchId + '&step=edit&id=' + id,
    ScheduleComponent,
  );
  expect(page.conflicts().count).toBe(1);
  expect(page.conflicts().incomplete).toBe(true);
});
it('filters upcoming, past and unknown private schedules using the injected clock', async () => {
  const { classes, classId, batchId } = setup();
  classes.saveSchedule(batchId, { ...timing(), date: '2020-01-01' }, 1);
  classes.saveSchedule(batchId, { ...timing(), timezone: null }, 2);
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(
    '/teacher/schedule?classId=' + classId + '&batchId=' + batchId,
    ScheduleComponent,
  );
  TestBed.inject(TeacherClock).now.set(Date.parse('2026-01-01T00:00:00Z'));
  page.period.set('past');
  expect(page.rows()).toHaveLength(1);
  page.period.set('upcoming');
  expect(page.rows()).toHaveLength(1);
  page.period.set('unknown');
  expect(page.rows()).toHaveLength(1);
});
it('clears roster and schedules on explicit logout', async () => {
  const { roster, session, classes } = setup({ readBatch: () => of(rosterResponse()) });
  roster.select('class-a', 'batch-a');
  TestBed.flushEffects();
  roster.load();
  expect(roster.snapshot()).toBeTruthy();
  await session.logout();
  expect(roster.snapshot()).toBeNull();
  expect(classes.batches()).toEqual([]);
});
it('renders fractional positive duration accurately without imposing a minimum', () =>
  expect(endTime('09:00', 0.5)).toBe('09:00:30'));
it('rejects malformed additional schedule arrays safely', () => {
  const { classes } = setup();
  const state = TestBed.inject(TutorSessionState).field<any>('class-management-v1', null);
  const bad = structuredClone(state());
  bad.batches[0].schedules = 'invalid';
  expect(classBundle(bad, classes.ownerKey())).toBeNull();
});

it('projects UTC schedules onto the Colombo dashboard day and excludes unknown timing', () => {
  const { classes, batchId } = setup();
  classes.saveSchedule(
    batchId,
    { date: '2027-01-01', time: '23:30', duration: null, timezone: 'UTC' },
    1,
  );
  classes.saveSchedule(
    batchId,
    { date: '2027-01-02', time: '09:00', duration: null, timezone: null },
    2,
  );
  TestBed.inject(TeacherClock).now.set(Date.parse('2027-01-01T22:00:00Z'));
  expect(
    TestBed.inject(TutorActivity)
      .today()
      .map((s) => s.time),
  ).toEqual(['23:30', '09:00']);
});
