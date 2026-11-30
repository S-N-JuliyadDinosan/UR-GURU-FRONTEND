import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LucideAngularModule } from 'lucide-angular';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TeacherClasses } from './class-management.service';
import { TEACHER_CLASS_READ_PORT } from './class-management.model';
import { TEACHER_DASHBOARD_PORT } from './teacher-account.model';
import { TeacherClassChanges } from './class-change.service';
import {
  ChangeContext,
  ChangeTarget,
  TEACHER_CLASS_CHANGE_PORT,
  changeContext,
} from './class-change.model';
import { TeacherRoster } from './roster.service';
import { TEACHER_ROSTER_PORT } from './roster.model';
import { ClassChangeComponent } from './class-change.component';
import { TeacherClock } from './teacher-clock.service';
import { TutorDraftService } from './tutor-draft.service';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
const target: ChangeTarget = { kind: 'session', reference: 'session-a' };
const original = { date: '2027-01-02', time: '09:00', duration: 45, timezone: 'Asia/Colombo' };
const classData = () => [
  {
    ownerId: 'a',
    serverReference: 'class-a',
    version: 'class-v1',
    title: 'Synthetic confirmed class',
    statusLabel: 'Confirmed fixture',
    pricingText: null,
    batches: [
      {
        serverReference: 'batch-a',
        parentReference: 'class-a',
        name: 'Synthetic batch',
        capacity: 20,
        availableSeats: null,
      },
      {
        serverReference: 'batch-b',
        parentReference: 'class-a',
        name: 'Another batch',
        capacity: 20,
        availableSeats: null,
      },
    ],
  },
];
const lesson = (reference = 'session-a', time = '03:30', state = 'scheduled') => ({
  reference,
  title: reference,
  subject: 'Biology',
  startsAt: '2027-01-02T' + time + ':00Z',
  timezone: 'Asia/Colombo',
  durationMinutes: 45,
  state,
});
const context = (selected: ChangeTarget = target): ChangeContext => ({
  ownerId: 'a',
  target: { ...selected },
  classReference: 'class-a',
  batchReference:
    selected.kind === 'class' ? null : selected.kind === 'batch' ? selected.reference : 'batch-a',
  version: 'v1',
  scopeDescription:
    selected.kind === 'session'
      ? 'One synthetic confirmed session'
      : selected.kind === 'batch'
        ? 'Entire synthetic batch'
        : 'Entire synthetic class',
  statusLabel: 'Scheduled fixture',
  original: { ...original },
  permissions: {
    cancel: { allowed: true, reasonRequired: true },
    reschedule: { allowed: true, reasonRequired: true },
  },
  affectedEnrollmentCount: null,
  notificationGuidance: null,
  financialGuidance: null,
  notificationStatus: null,
});
function setup(available = true, production = true) {
  let dashboard: any = {
    ownerId: 'a',
    activeOfferings: 1,
    enrolledStudents: null,
    earnings: null,
    sessions: [lesson(), lesson('unrelated', '07:00')],
  };
  const readTarget = vi.fn((selected: ChangeTarget) => of<unknown>(context(selected)));
  const execute = vi.fn((_command: unknown) => of<unknown>({}));
  const reconcile = vi.fn((_command: unknown) => of<unknown>({}));
  const readBatch = vi.fn(() =>
    of<unknown>({
      ownerId: 'a',
      classReference: 'class-a',
      batchReference: 'batch-a',
      capacity: 20,
      enrolledCount: 9,
      reservedCount: null,
      availableSeats: null,
      students: [
        {
          reference: 'student-test',
          displayName: 'Synthetic student',
          enrollmentLabel: 'Enrolled',
        },
      ],
      nextCursor: 'page2',
    }),
  );
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherClassChanges,
      TeacherRoster,
      {
        provide: APP_SETTINGS,
        useValue: { production, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_CLASS_READ_PORT, useValue: { readCurrent: () => of(classData()) } },
      { provide: TEACHER_DASHBOARD_PORT, useValue: { readCurrent: () => of(dashboard) } },
      {
        provide: TEACHER_CLASS_CHANGE_PORT,
        useValue: available ? { readTarget, execute, reconcile } : null,
      },
      { provide: TEACHER_ROSTER_PORT, useValue: { readBatch } },
    ],
  });
  const session = TestBed.inject(SessionService);
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-only',
    identity: { id: 'a', email: 'a@example.com' },
  });
  const changes = TestBed.inject(TeacherClassChanges),
    classes = TestBed.inject(TeacherClasses);
  TestBed.flushEffects();
  classes.refresh();
  classes.account.refreshDashboard();
  TestBed.flushEffects();
  TestBed.inject(TeacherClock).now.set(Date.parse('2026-11-28T00:00:00Z'));
  changes.select(target);
  TestBed.flushEffects();
  if (available) changes.load();
  TestBed.flushEffects();
  return {
    changes,
    classes,
    session,
    readTarget,
    execute,
    reconcile,
    readBatch,
    setDashboard: (value: any) => (dashboard = value),
  };
}
const prepare = (changes: TeacherClassChanges, action: 'cancel' | 'reschedule' = 'cancel') => {
  changes.setAction(action);
  changes.reason.set('Synthetic operational reason');
  if (action === 'reschedule') changes.proposed.set({ ...original, time: '11:00' });
  changes.review();
};
const result = (action: 'cancel' | 'reschedule' = 'cancel', selected: ChangeTarget = target) => {
  const current = context(selected);
  current.version = 'v2';
  current.statusLabel = action === 'cancel' ? 'Cancelled fixture' : 'Rescheduled fixture';
  if (action === 'cancel') {
    current.permissions.cancel.allowed = false;
    current.permissions.reschedule.allowed = false;
  } else current.original = { ...original, time: '11:00' };
  return {
    ownerId: 'a',
    target: selected,
    baseVersion: 'v1',
    action,
    outcome: 'confirmed',
    current,
  };
};
afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
});
it('keeps real operations disabled without an approved adapter', () => {
  const { changes, execute } = setup(false);
  prepare(changes);
  expect(changes.dialog()).toBe(true);
  expect(changes.canSubmit()).toBe(false);
  changes.submit();
  expect(execute).not.toHaveBeenCalled();
});
it.each(['class', 'batch', 'session'] as const)(
  'validates the correct %s cancellation scope',
  (kind) => {
    const selected: ChangeTarget = {
      kind,
      reference: kind === 'class' ? 'class-a' : kind === 'batch' ? 'batch-a' : 'session-a',
    };
    expect(changeContext(context(selected), 'a', selected)?.scopeDescription).toContain(kind);
  },
);
it.each([
  { ownerId: 'b' },
  { target: { kind: 'session', reference: 'other' } },
  { batchReference: 'local-batch-test' },
  { classReference: 'local-class-test' },
  { version: '' },
  { permissions: {} },
  { affectedEnrollmentCount: -1 },
  { original: { ...original, date: '2027-02-30' } },
])('rejects malformed/foreign operation metadata %j', (change) =>
  expect(changeContext({ ...context(), ...change }, 'a', target)).toBeNull(),
);
it('drops private notes, student contacts and unknown response fields', () => {
  const normalized = changeContext(
    { ...context(), privateNotes: 'do-not-copy', students: [{ nic: 'private' }] },
    'a',
    target,
  )!;
  expect(normalized).not.toHaveProperty('privateNotes');
  expect(normalized).not.toHaveProperty('students');
});
it('rejects locally generated IDs and unknown URL-like identifiers', () => {
  const { changes, execute } = setup();
  changes.select({ kind: 'session', reference: 'local-schedule-test' });
  expect(changes.target()).toBeNull();
  changes.select({ kind: 'batch', reference: 'unknown' });
  prepare(changes);
  changes.submit();
  expect(execute).not.toHaveBeenCalled();
});
it('requires explicit operation permission rather than Teacher role', () => {
  const { changes, readTarget } = setup();
  readTarget.mockReturnValue(
    of({
      ...context(),
      permissions: {
        cancel: { allowed: false, reasonRequired: false },
        reschedule: { allowed: false, reasonRequired: false },
      },
    }),
  );
  changes.load();
  prepare(changes);
  expect(changes.canSubmit()).toBe(false);
});
it('does not gate legitimate cancellation on publication permission', () => {
  const { changes, classes } = setup();
  expect(classes.publicationAvailable).toBe(false);
  prepare(changes);
  expect(changes.canSubmit()).toBe(true);
});
it('requires the backend-mapped reason only when required', () => {
  const { changes } = setup();
  changes.review();
  expect(changes.message()).toBe('Enter the required operation reason.');
  expect(changes.dialog()).toBe(false);
});
it('does not invent mandatory reason requirements', () => {
  const { changes, readTarget } = setup();
  readTarget.mockReturnValue(
    of({
      ...context(),
      permissions: {
        cancel: { allowed: true, reasonRequired: false },
        reschedule: { allowed: true, reasonRequired: false },
      },
    }),
  );
  changes.load();
  changes.review();
  expect(changes.canSubmit()).toBe(true);
});
it('dismissing confirmation preserves all confirmed records', () => {
  const { changes, classes, execute } = setup();
  const previous = structuredClone(classes.account.dashboard());
  prepare(changes);
  changes.dismiss();
  expect(changes.dialog()).toBe(false);
  expect(classes.account.dashboard()).toEqual(previous);
  expect(execute).not.toHaveBeenCalled();
});
it('binds confirmation to the exact reason and proposed values', () => {
  const { changes } = setup();
  prepare(changes);
  expect(changes.canSubmit()).toBe(true);
  changes.reason.set('Changed after review');
  expect(changes.canSubmit()).toBe(false);
});
it('does not mutate original schedules while proposing a change', () => {
  const { changes, classes } = setup();
  const before = structuredClone(classes.account.dashboard());
  prepare(changes, 'reschedule');
  expect(changes.context()?.original).toEqual(original);
  expect(classes.account.dashboard()).toEqual(before);
});
it.each([
  { date: '' },
  { date: '2027-02-30' },
  { time: '' },
  { time: '24:30' },
  { duration: 0 },
  { duration: -1 },
  { timezone: 'Invalid/Zone' },
  { time: '23:50' },
])('rejects invalid proposed schedules %j', (patch) => {
  const { changes, execute } = setup();
  changes.setAction('reschedule');
  changes.reason.set('Synthetic reason');
  changes.proposed.set({ ...original, time: '11:00', ...patch });
  changes.review();
  expect(changes.canSubmit()).toBe(false);
  changes.submit();
  expect(execute).not.toHaveBeenCalled();
});
it('does not silently change billable duration', () => {
  const { changes } = setup();
  prepare(changes, 'reschedule');
  changes.proposed.set({ ...original, time: '11:00', duration: 90 });
  expect(changes.validation()).toBe(
    'Duration changes require an approved financial policy and are unavailable.',
  );
});
it('does not allow an unchanged rescheduling request', () => {
  const { changes } = setup();
  changes.setAction('reschedule');
  changes.reason.set('Synthetic');
  changes.review();
  expect(changes.message()).toBe('Choose a new schedule before requesting rescheduling.');
});
it('retains missing original duration without assuming sixty', () => {
  const { changes, readTarget } = setup();
  readTarget.mockReturnValue(of({ ...context(), original: { ...original, duration: null } }));
  changes.load();
  changes.setAction('reschedule');
  expect(changes.proposed().duration).toBeNull();
  expect(changes.eligible()).toBe(false);
});
it('excludes the current session from its own overlap check', () => {
  const { changes } = setup();
  changes.setAction('reschedule');
  expect(changes.conflicts().count).toBe(0);
});
it('warns on overlaps and accepts adjacent boundaries', () => {
  const { changes } = setup();
  changes.setAction('reschedule');
  changes.proposed.set({ ...original, time: '12:30' });
  expect(changes.conflicts().count).toBe(1);
  changes.proposed.set({ ...original, time: '13:15' });
  expect(changes.conflicts().count).toBe(0);
});
it('excludes cancelled confirmed sessions from conflict warnings', () => {
  const { changes, classes, setDashboard } = setup();
  setDashboard({
    ownerId: 'a',
    activeOfferings: 1,
    enrolledStudents: null,
    earnings: null,
    sessions: [lesson(), lesson('cancelled', '05:30', 'cancelled')],
  });
  classes.account.refreshDashboard();
  changes.proposed.set({ ...original, time: '11:00' });
  expect(changes.conflicts().count).toBe(0);
});
it('keeps affected counts unavailable rather than assuming zero', () => {
  const { changes } = setup();
  expect(changes.impact()).toBeNull();
});
it('accepts authorized zero impact', () => {
  const { changes, readTarget } = setup();
  readTarget.mockReturnValue(of({ ...context(), affectedEnrollmentCount: 0 }));
  changes.load();
  expect(changes.impact()).toBe(0);
});
it('keeps authoritative batch enrollment separate from unavailable affected impact', () => {
  const { changes } = setup();
  changes.select({ kind: 'batch', reference: 'batch-a' });
  changes.load();
  TestBed.flushEffects();
  changes.roster.load();
  expect(changes.roster.snapshot()?.students).toHaveLength(1);
  expect(changes.roster.snapshot()?.enrolledCount).toBe(9);
  expect(changes.impact()).toBeNull();
});
it('does not substitute batch enrollment total for session-specific impact', () => {
  const { changes } = setup();
  TestBed.flushEffects();
  changes.roster.load();
  expect(changes.impact()).toBeNull();
});
it('prevents duplicate mutations while submitting', () => {
  const stream = new Subject<unknown>();
  const { changes, execute } = setup();
  execute.mockReturnValue(stream);
  prepare(changes);
  changes.submit();
  changes.submit();
  expect(execute).toHaveBeenCalledTimes(1);
  expect(changes.phase()).toBe('submitting');
});
it.each([EMPTY, throwError(() => new Error('private diagnostic')), of({})])(
  'treats failed/empty/malformed mutation outcomes as unconfirmed without retries',
  (value) => {
    const { changes, execute, classes } = setup();
    const before = structuredClone(classes.account.dashboard());
    execute.mockReturnValue(value);
    prepare(changes);
    changes.submit();
    expect(changes.phase()).toBe('unconfirmed');
    changes.review();
    changes.submit();
    expect(execute).toHaveBeenCalledTimes(1);
    expect(classes.account.dashboard()).toEqual(before);
    expect(changes.message()).not.toContain('private diagnostic');
  },
);
it.each([
  { ownerId: 'b' },
  { baseVersion: 'wrong' },
  { target: { kind: 'session', reference: 'unrelated' } },
  { action: 'reschedule' },
  { outcome: 'made-up' },
  { current: null },
])('rejects mismatched operation result %j', (patch) => {
  const { changes, execute } = setup();
  execute.mockReturnValue(of({ ...result(), ...patch }));
  prepare(changes);
  changes.submit();
  expect(changes.phase()).toBe('unconfirmed');
});
it('rejects a result that has not advanced its authoritative version', () => {
  const { changes, execute } = setup();
  const value = result();
  value.current.version = 'v1';
  execute.mockReturnValue(of(value));
  prepare(changes);
  changes.submit();
  expect(changes.phase()).toBe('unconfirmed');
});
it('rejects an unexpected returned reschedule time', () => {
  const { changes, execute } = setup();
  const value = result('reschedule');
  value.current.original = { ...original, time: '16:00' };
  execute.mockReturnValue(of(value));
  prepare(changes, 'reschedule');
  changes.submit();
  expect(changes.phase()).toBe('unconfirmed');
});
it('rejects a response leaking onto another owned batch', () => {
  const { changes, execute } = setup();
  const value = result();
  value.current.batchReference = 'batch-b';
  execute.mockReturnValue(of(value));
  prepare(changes);
  changes.submit();
  expect(changes.phase()).toBe('unconfirmed');
});
it('handles authoritative version/restriction rejection without claiming success', () => {
  const { changes, execute, classes } = setup();
  const before = structuredClone(classes.account.dashboard());
  execute.mockReturnValue(of({ ...result(), outcome: 'rejected' }));
  prepare(changes);
  changes.submit();
  expect(changes.phase()).toBe('rejected');
  expect(classes.account.dashboard()).toEqual(before);
  expect(changes.context()?.permissions.cancel.allowed).toBe(false);
});
it('reconciles an unknown outcome without replaying the mutation', () => {
  const { changes, execute, reconcile } = setup();
  prepare(changes);
  changes.submit();
  expect(changes.phase()).toBe('unconfirmed');
  reconcile.mockReturnValue(of(result()));
  changes.reconcile();
  expect(execute).toHaveBeenCalledTimes(1);
  expect(reconcile).toHaveBeenCalledWith({ target, version: 'v1', action: 'cancel' });
  expect(changes.phase()).toBe('confirmed');
});
it('retains an uncertainty latch when switching away and back to the same target', () => {
  const { changes, execute } = setup();
  prepare(changes);
  changes.submit();
  changes.select({ kind: 'session', reference: 'unrelated' });
  changes.select(target);
  expect(changes.phase()).toBe('unconfirmed');
  changes.load();
  prepare(changes);
  changes.submit();
  expect(execute).toHaveBeenCalledTimes(1);
});
it('ignores obsolete responses after changing targets', () => {
  const stream = new Subject<unknown>();
  const { changes, execute } = setup();
  execute.mockReturnValue(stream);
  prepare(changes);
  changes.submit();
  changes.select({ kind: 'session', reference: 'unrelated' });
  stream.next(result());
  expect(changes.context()).toBeNull();
  expect(changes.phase()).toBe('editing');
});
it('closes confirmation and rejects operations immediately on logout', async () => {
  const { changes, session, execute } = setup();
  prepare(changes);
  await session.logout();
  expect(changes.dialog()).toBe(false);
  expect(changes.context()).toBeNull();
  changes.submit();
  expect(execute).not.toHaveBeenCalled();
});
it('ignores stale mutation responses after account replacement', () => {
  const stream = new Subject<unknown>();
  const { changes, session, execute } = setup();
  execute.mockReturnValue(stream);
  prepare(changes);
  changes.submit();
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-b',
    identity: { id: 'b', email: 'b@example.com' },
  });
  stream.next(result());
  expect(changes.context()).toBeNull();
  TestBed.flushEffects();
  expect(changes.dialog()).toBe(false);
});
it('cannot authorize mutations through previewRole in production', () => {
  const { changes, session } = setup(true, true);
  session.clear();
  session.enterPreview('teacher');
  TestBed.flushEffects();
  changes.select(target);
  changes.load();
  expect(changes.context()).toBeNull();
  expect(changes.choices()).toEqual([]);
});
it('keeps legitimate development preview separate from operational authority', () => {
  const { changes, session } = setup(true, false);
  session.clear();
  session.enterPreview('teacher');
  TestBed.flushEffects();
  expect(changes.account.preview()).toBe(true);
  expect(changes.choices()).toEqual([]);
  expect(changes.canSubmit()).toBe(false);
});
it('accepts confirmed cancellation only through authoritative data and refreshes upcoming sessions', () => {
  const { changes, execute, classes, setDashboard } = setup();
  execute.mockImplementation(() => {
    setDashboard({
      ownerId: 'a',
      activeOfferings: 1,
      enrolledStudents: null,
      earnings: null,
      sessions: [lesson('session-a', '03:30', 'cancelled'), lesson('unrelated', '07:00')],
    });
    return of(result());
  });
  prepare(changes);
  changes.submit();
  expect(changes.phase()).toBe('confirmed');
  expect(changes.context()?.statusLabel).toBe('Cancelled fixture');
  expect(classes.account.upcoming().map((s) => s.reference)).toEqual(['unrelated']);
  expect(classes.account.dashboard()?.sessions).toHaveLength(2);
  expect(changes.context()?.notificationStatus).toBeNull();
});
it('refreshes a confirmed reschedule without duplicating the old active session', () => {
  const { changes, execute, classes, setDashboard } = setup();
  execute.mockImplementation(() => {
    setDashboard({
      ownerId: 'a',
      activeOfferings: 1,
      enrolledStudents: null,
      earnings: null,
      sessions: [lesson('session-a', '05:30'), lesson('unrelated', '07:00')],
    });
    return of(result('reschedule'));
  });
  prepare(changes, 'reschedule');
  changes.submit();
  expect(changes.phase()).toBe('confirmed');
  expect(classes.account.upcoming().map((s) => s.startsAt)).toEqual([
    '2027-01-02T05:30:00Z',
    '2027-01-02T07:00:00Z',
  ]);
  expect(classes.account.dashboard()?.sessions).toHaveLength(2);
});
it('never persists operational reasons or student-impact data in browser storage', () => {
  const { changes } = setup();
  prepare(changes);
  changes.dismiss();
  changes.reason.set('Protected synthetic reason');
  changes.review();
  TestBed.flushEffects();
  expect(JSON.stringify(sessionStorage)).not.toContain('Protected synthetic reason');
  expect(JSON.stringify(localStorage)).not.toContain('Protected synthetic reason');
});
it('renders the unavailable interface, impact and policy guidance without fake targets', () => {
  setup(false);
  const fixture = TestBed.createComponent(ClassChangeComponent);
  fixture.detectChanges();
  const text = fixture.nativeElement.textContent;
  expect(text).toContain('Cancellation and rescheduling are unavailable');
  expect(text).toContain(
    'Financial outcomes require platform confirmation or review. Automatic refunds are not promised.',
  );
  expect(text).not.toContain('All students notified');
});
it('renders accessible before/after confirmation and Go Back preserves the original', () => {
  setup();
  const fixture = TestBed.createComponent(ClassChangeComponent);
  fixture.detectChanges();
  const nativeDialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
  // jsdom lacks native modal methods; real browser dialog behavior is verified separately.
  nativeDialog.showModal = () => {
    nativeDialog.open = true;
  };
  nativeDialog.close = () => {
    nativeDialog.open = false;
  };
  const changes = fixture.componentInstance.changes;
  changes.select(target);
  changes.load();
  prepare(changes, 'reschedule');
  fixture.detectChanges();
  const dialog = fixture.nativeElement.querySelector('dialog');
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('Original schedule');
  expect(dialog.textContent).toContain('Proposed schedule');
  expect(dialog.textContent).toContain('09:00');
  expect(dialog.textContent).toContain('11:00');
  changes.dismiss();
  fixture.detectChanges();
  expect(changes.context()?.original?.time).toBe('09:00');
  expect(dialog.open).toBe(false);
});
it('integrates the operations panel into existing schedule, class and batch routes', async () => {
  setup(false);
  const harness = await RouterTestingHarness.create();
  for (const path of ['schedule', 'classes', 'batches']) {
    await harness.navigateByUrl('/teacher/' + path);
    expect(harness.routeNativeElement!.querySelector('ur-class-change')).toBeTruthy();
  }
});
it('contains translated operation, impact and policy messages', () => {
  for (const key of [
    'Cancellation & Rescheduling',
    'Review cancellation',
    'Review rescheduling',
    'Affected enrollments',
    'Operation unavailable',
  ])
    expect(tutorTranslations[key]?.every((v) => !!v)).toBe(true);
});

it('invalidates confirmation when the authoritative session changes', () => {
  const { changes, classes, setDashboard } = setup();
  prepare(changes);
  expect(changes.canSubmit()).toBe(true);
  setDashboard({
    ownerId: 'a',
    activeOfferings: 1,
    enrolledStudents: null,
    earnings: null,
    sessions: [lesson('session-a', '03:30', 'completed'), lesson('unrelated', '07:00')],
  });
  classes.account.refreshDashboard();
  expect(changes.canSubmit()).toBe(false);
  TestBed.flushEffects();
  expect(changes.dialog()).toBe(false);
  expect(changes.context()).toBeNull();
});
it('cancels obsolete permission reads when confirmed source data changes', () => {
  const { changes, classes, setDashboard, readTarget } = setup();
  const stream = new Subject<unknown>();
  readTarget.mockReturnValue(stream);
  changes.load();
  setDashboard({
    ownerId: 'a',
    activeOfferings: 1,
    enrolledStudents: null,
    earnings: null,
    sessions: [lesson('session-a', '04:00'), lesson('unrelated', '07:00')],
  });
  classes.account.refreshDashboard();
  TestBed.flushEffects();
  stream.next(context());
  expect(changes.busy()).toBe(false);
  expect(changes.context()).toBeNull();
});
it('prevents duplicate permission reads and rejects unauthorized ownership responses', () => {
  const { changes, readTarget } = setup();
  const stream = new Subject<unknown>();
  readTarget.mockReturnValue(stream);
  readTarget.mockClear();
  changes.load();
  changes.load();
  expect(readTarget).toHaveBeenCalledTimes(1);
  stream.next({ ...context(), classReference: 'foreign-class' });
  expect(changes.phase()).toBe('failed');
  expect(changes.context()).toBeNull();
});
it('renders confirmed cancellation history separately and sorts rescheduled sessions', async () => {
  const { classes, setDashboard } = setup(false);
  setDashboard({
    ownerId: 'a',
    activeOfferings: 1,
    enrolledStudents: null,
    earnings: null,
    sessions: [
      lesson('later', '12:00'),
      lesson('cancelled', '03:30', 'cancelled'),
      lesson('earlier', '07:00'),
    ],
  });
  classes.account.refreshDashboard();
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/schedule');
  const component = page as import('./schedule/pages/schedule.component').ScheduleComponent;
  expect(component.confirmedRows().map((s) => s.reference)).toEqual(['earlier', 'later']);
  component.confirmedPeriod.set('history');
  expect(component.confirmedRows().map((s) => s.reference)).toEqual(['cancelled']);
});
it('shows authoritative notification outcomes without sending another notification', () => {
  const { changes, execute } = setup();
  const response = result();
  response.current.notificationStatus = 'Queued fixture';
  execute.mockReturnValue(of(response));
  prepare(changes);
  changes.submit();
  expect(changes.context()?.notificationStatus).toBe('Queued fixture');
  expect(execute).toHaveBeenCalledTimes(1);
});
