import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LucideAngularModule } from 'lucide-angular';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { ApiClient } from '@ur/api/http/api-client.service';
import { TeacherClasses } from './class-management.service';
import {
  ClassFields,
  BatchFields,
  ClassDraftBundle,
  TEACHER_CLASS_READ_PORT,
  classBundle,
  confirmedClasses,
  emptyClassBundle,
  validCapacity,
} from './class-management.model';
import { TutorDraftService } from './tutor-draft.service';
import { TutorSessionState } from './session-state.service';
import { TutorActivity } from './tutor-activity.service';
import { TeacherAccount } from './teacher-account.service';
import { TeacherApplication } from './teacher-application.service';
import { TeacherWorkspace } from './workspace';
import { DraftConfirmation } from './draft-confirmation.component';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
const fields = (title = 'Biology class'): ClassFields => ({
  title,
  subject: 'Biology',
  stream: 'Biological Science (Bio)',
  grade: 'Grade 12',
  medium: 'Tamil',
  description: 'Private science teaching',
  capacity: 20,
});
const batch = (name = 'Morning'): BatchFields => ({
  name,
  capacity: 20,
  date: '2027-01-02',
  time: '09:00',
  duration: null,
  timezone: null,
});
const response = () => [
  {
    ownerId: 'a',
    serverReference: 'server-class-test',
    version: 'server-v1',
    title: 'Confirmed class',
    statusLabel: 'Backend state',
    pricingText: null,
    batches: [
      {
        serverReference: 'server-batch-test',
        parentReference: 'server-class-test',
        name: 'Confirmed batch',
        capacity: 20,
        availableSeats: null,
      },
    ],
  },
];
function setup(available = false, production = true, preview = false, api?: object) {
  const read = vi.fn(() => of<unknown>(response()));
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherWorkspace,
      {
        provide: APP_SETTINGS,
        useValue: { production, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_CLASS_READ_PORT, useValue: available ? { readCurrent: read } : null },
      ...(api ? [{ provide: ApiClient, useValue: api }] : []),
    ],
  });
  const session = TestBed.inject(SessionService);
  if (preview) session.enterPreview('teacher');
  else
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'test-only',
      identity: { id: 'a', email: 'a@example.com' },
    });
  const tutor = TestBed.inject(TutorDraftService);
  tutor.subjects.set(['Biology', 'Chemistry', 'Physics']);
  tutor.preferences.set({
    grades: ['Grade 12', 'Grade 13'],
    stream: 'Biological Science (Bio)',
    medium: 'Tamil, English',
    qualification: 'BSc',
  });
  const classes = TestBed.inject(TeacherClasses);
  TestBed.flushEffects();
  return { classes, tutor, session, read };
}
afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

it('creates a class with the selected subject from the matching curriculum stream', async () => {
  const api = { get: vi.fn(), post: vi.fn().mockReturnValue(of({ id: 'created-class' })) };
  api.get.mockReturnValueOnce(of([{ id: 'maths', code: 'MATHS' }, { id: 'science', code: 'BIO' }]));
  api.get.mockReturnValueOnce(of([{ id: 'physics', name: 'Physics' }, { id: 'biology', name: 'Biology' }]));
  const { classes } = setup(false, true, false, api);

  expect(await classes.saveOfferingToServer(fields())).toBe('created-class');
  expect(api.get).toHaveBeenLastCalledWith('/curriculum/subjects?streamId=science&grade=12&medium=Tamil');
  expect(api.post).toHaveBeenCalledWith('/teacher/classes', expect.objectContaining({ subjectIds: ['biology'] }));
});

it('saves an explicitly selected A/L grade when the account has no stored grade preferences', async () => {
  const api = { get: vi.fn(), post: vi.fn().mockReturnValue(of({ id: 'created-class' })) };
  api.get.mockReturnValueOnce(of([{ id: 'science', code: 'BIO' }]));
  api.get.mockReturnValueOnce(of([{ id: 'biology', name: 'Biology' }]));
  const { classes, tutor } = setup(false, true, false, api);
  tutor.preferences.update((prefs) => ({ ...prefs, grades: [] }));

  expect(classes.allowedGrades()).toEqual(['Grade 12', 'Grade 13']);
  expect(await classes.saveOfferingToServer({ ...fields(), grade: '' })).toBeNull();
  expect(api.post).not.toHaveBeenCalled();

  const offering = { ...fields(), grade: 'Grade 13' };
  expect(await classes.saveOfferingToServer(offering)).toBe('created-class');
  expect(api.get).toHaveBeenLastCalledWith('/curriculum/subjects?streamId=science&grade=13&medium=Tamil');
  expect(api.post).toHaveBeenCalledWith('/teacher/classes', expect.objectContaining({ grade: 13 }));
  expect(classes.saveOffering(offering)).not.toBeNull();
});

it('does not create a class under a different subject when the requested subject is unavailable', async () => {
  const api = { get: vi.fn(), post: vi.fn() };
  api.get.mockReturnValueOnce(of([{ id: 'science', code: 'BIO' }]));
  api.get.mockReturnValueOnce(of([{ id: 'physics', name: 'Physics' }]));
  const { classes } = setup(false, true, false, api);

  expect(await classes.saveOfferingToServer(fields())).toBeNull();
  expect(classes.error()).toContain('selected subject is unavailable');
  expect(api.post).not.toHaveBeenCalled();
});

it('creates and activates a batch for a server class without a local draft', async () => {
  const api = {
    post: vi.fn().mockReturnValue(of({ id: 'server-batch-test' })),
    patch: vi.fn().mockReturnValue(of({ id: 'server-batch-test', status: 'Scheduled' })),
  };
  const { classes, read } = setup(true, true, false, api);
  const confirmed = response()[0];
  read.mockReturnValue(of([{ ...confirmed, proposedHourlyRate: 300, batches: [] }]));
  const harness = await RouterTestingHarness.create(
    '/teacher/batches?classId=server-class-test&step=create',
  );
  const component = harness.routeDebugElement!.componentInstance as {
    draft: BatchFields;
    additionalDates: string[];
    setSessionCount(count: number): void;
    review(): void;
    save(): Promise<void>;
    activate(id: string): Promise<void>;
  };

  const form = harness.routeNativeElement!.querySelector('form')!;
  expect(form.querySelector('input[name=sessionCount]')).toBeTruthy();
  expect(form.querySelector('input[name=capacity]')!.getAttribute('max')).toBe('20');
  component.draft = { ...batch('New batch'), duration: 60, timezone: 'Asia/Colombo' };
  component.setSessionCount(5);
  component.additionalDates = ['2027-01-06', '2027-01-10', '2027-01-20', '2027-01-30'];
  await component.save();
  expect(api.post).not.toHaveBeenCalled();
  component.review();
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('1,500.00');
  expect(harness.routeNativeElement!.textContent).toContain('1,200.00');
  expect(api.post).not.toHaveBeenCalled();
  read.mockReturnValue(of([{
    ...confirmed,
    batches: [{ ...confirmed.batches[0], name: 'New batch', status: 'Draft' }],
  }]));
  await component.save();

  expect(api.post).toHaveBeenCalledWith('/teacher/classes/server-class-test/batches', expect.objectContaining({
    batchName: 'New batch',
    endsOn: '2027-01-31',
    schedules: ['2027-01-02', '2027-01-06', '2027-01-10', '2027-01-20', '2027-01-30']
      .map(date => expect.objectContaining({ effectiveFrom: date, effectiveTo: date })),
  }));
  expect(classes.batches()).toEqual([]);
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('New batch');
  read.mockReturnValue(of([{
    ...confirmed,
    batches: [{ ...confirmed.batches[0], name: 'New batch', status: 'Scheduled' }],
  }]));
  await component.activate('server-batch-test');
  expect(api.patch).toHaveBeenCalledWith('/teacher/batches/server-batch-test', { status: 'Scheduled' });
  expect(classes.confirmed()?.[0].batches[0].status).toBe('Scheduled');
});

it('keeps a linked class ID for edits and batch creation', async () => {
  const api = {
    get: vi.fn().mockReturnValueOnce(of([{ id: 'science', code: 'BIO' }]))
      .mockReturnValueOnce(of([{ id: 'biology', name: 'Biology' }])),
    patch: vi.fn().mockReturnValue(of({ id: 'server-class' })),
    post: vi.fn().mockReturnValue(of({ id: 'server-batch' })),
  };
  const { classes } = setup(false, true, false, api);
  const localId = classes.saveOffering(fields(), undefined, undefined, 'server-class');
  const linked = classes.offerings().find((offering) => offering.localId === localId)!;
  expect(linked.serverReference).toBe('server-class');
  expect(await classes.saveOfferingToServer(fields('Updated'), linked.serverReference)).toBe('server-class');
  expect(api.patch).toHaveBeenCalledWith('/teacher/classes/server-class', expect.objectContaining({ title: 'Updated' }));
  expect(await classes.saveBatchToServer(linked.serverReference!, { ...batch(), time: '00:15', duration: 45 })).toBe('server-batch');
  expect(api.post).toHaveBeenCalledWith('/teacher/classes/server-class/batches', expect.objectContaining({
    startsOn: '2027-01-02',
    endsOn: '2027-04-02',
    schedules: [expect.objectContaining({ dayOfWeek: 'Saturday', startTime: '00:15:00', endTime: '01:00:00' })],
  }));
});
describe('T09 local class/batch integrity', () => {
  it('creates independent stable class IDs without a one-class-per-subject restriction', () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields()),
      b = classes.saveOffering(fields());
    expect(a).not.toBe(b);
    expect(a).toMatch(/^local-class-/);
    expect(classes.offerings()).toHaveLength(2);
    expect(
      classes
        .offerings()
        .every((o) => o.ownerKey === 'account:a' && o.provenance === 'local-draft'),
    ).toBe(true);
  });
  it('edits only the requested class and rejects stale revisions', () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('First'))!,
      b = classes.saveOffering(fields('Second'))!;
    expect(classes.saveOffering(fields('Changed'), a, 1)).toBe(a);
    expect(classes.offerings().find((o) => o.localId === b)?.title).toBe('Second');
    expect(classes.saveOffering(fields('Stale'), a, 1)).toBeNull();
    expect(classes.offerings().find((o) => o.localId === a)?.title).toBe('Changed');
  });
  it.each([
    { title: ' ' },
    { description: '' },
    { subject: 'Art' },
    { grade: 'Grade 11' },
    { medium: 'Sinhala' },
    { stream: 'Physical Science (Maths)' },
    { capacity: 21 },
  ])('rejects invalid/ineligible class fields %j', (change) => {
    const { classes } = setup();
    expect(classes.saveOffering({ ...fields(), ...change })).toBeNull();
    expect(classes.offerings()).toEqual([]);
  });
  it('supports both registered grades and media without duplicates or generated catalogue IDs', () => {
    const { classes } = setup();
    expect(
      classes.saveOffering({
        ...fields(),
        grade: 'Grade 13',
        medium: 'English',
        subject: 'Physics',
      }),
    ).toBeTruthy();
    expect(classes.saveOffering({ ...fields(), medium: 'French' })).toBeNull();
    expect(classes.offerings()[0].subject).toBe('Physics');
  });
  it('keeps resources scoped to the intended class', () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('A'))!,
      b = classes.saveOffering(fields('B'))!;
    expect(classes.attachResource(a, 1, 'ordinary-a')).toBe(true);
    expect(classes.attachResource(b, 1, 'ordinary-b')).toBe(true);
    expect(classes.attachResource(a, 1, 'stale')).toBe(false);
    expect(classes.offerings().map((o) => o.resourceId)).toEqual(['ordinary-a', 'ordinary-b']);
  });
  it('creates multiple batches under exactly one parent with stable schedule associations', () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('A'))!,
      b = classes.saveOffering(fields('B'))!;
    const first = classes.saveBatch(a, batch('One'))!,
      second = classes.saveBatch(a, batch('Two'))!,
      other = classes.saveBatch(b, batch('Other'))!;
    expect(new Set([first, second, other]).size).toBe(3);
    expect(classes.batches().filter((x) => x.parentId === a)).toHaveLength(2);
    expect(classes.batches().every((x) => x.schedule.batchId === x.localId)).toBe(true);
    expect(
      classes
        .batches()
        .map((x) => x.schedule.localId)
        .every((id) => id.startsWith('local-schedule-')),
    ).toBe(true);
  });
  it('rejects orphan batches and cannot move an existing batch between parents', () => {
    const { classes } = setup();
    expect(classes.saveBatch('missing', batch())).toBeNull();
    const a = classes.saveOffering(fields('A'))!,
      b = classes.saveOffering(fields('B'))!;
    const id = classes.saveBatch(a, batch())!;
    expect(classes.saveBatch(b, batch('Moved'), id, 1)).toBeNull();
    expect(classes.batches()[0].parentId).toBe(a);
  });
  it('edits one batch, retains IDs and leaves siblings intact', () => {
    const { classes } = setup();
    const parent = classes.saveOffering(fields())!;
    const a = classes.saveBatch(parent, batch('A'))!,
      b = classes.saveBatch(parent, batch('B'))!;
    const schedule = classes.batches()[0].schedule.localId;
    expect(
      classes.saveBatch(
        parent,
        { ...batch('Edited'), duration: 45, timezone: 'Asia/Colombo' },
        a,
        1,
      ),
    ).toBe(a);
    expect(classes.batches()[0].schedule.localId).toBe(schedule);
    expect(classes.batches().find((x) => x.localId === b)?.name).toBe('B');
    expect(classes.saveBatch(parent, batch('Stale'), a, 1)).toBeNull();
  });
  it.each([1, 20, '1', '20'])('accepts batch capacity %j', (capacity) => {
    const { classes } = setup();
    const parent = classes.saveOffering(fields())!;
    expect(classes.saveBatch(parent, { ...batch(), capacity: capacity as number })).toBeTruthy();
  });
  it.each([0, 21, -1, 1.2, NaN, Infinity, '', ' ', 'bad', null, undefined, false])(
    'rejects capacity %j without clamping',
    (capacity) => {
      expect(validCapacity(capacity)).toBe(false);
      const { classes } = setup();
      const parent = classes.saveOffering(fields())!;
      expect(classes.saveBatch(parent, { ...batch(), capacity: capacity as number })).toBeNull();
      expect(classes.batches()).toEqual([]);
    },
  );
  it.each([
    { name: ' ' },
    { date: '2027-02-30' },
    { time: '25:00' },
    { duration: 0 },
    { duration: NaN },
    { timezone: 'not/a/zone' },
  ])('rejects invalid private schedule %j', (change) => {
    const { classes } = setup();
    const parent = classes.saveOffering(fields())!;
    expect(classes.saveBatch(parent, { ...batch(), ...change })).toBeNull();
  });
  it('does not invent duration, price, availability or confirmed dashboard counts', () => {
    const { classes } = setup();
    const parent = classes.saveOffering(fields())!;
    classes.saveBatch(parent, batch());
    expect(classes.batches()[0].schedule.duration).toBeNull();
    expect(classes.serverWritesAvailable).toBe(false);
    expect(classes.publicationAvailable).toBe(false);
    expect(TestBed.inject(TeacherAccount).dashboard()).toBeNull();
    const schedule = TestBed.inject(TutorActivity).schedule();
    expect(schedule[0].batchId).toBe(classes.batches()[0].localId);
    expect(schedule[0].classId).toBe(parent);
    expect(schedule[0].minutes).toBeNull();
  });
  it('discards a class atomically with explicitly identified dependent batches/schedules only', () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('A'))!,
      b = classes.saveOffering(fields('B'))!;
    const child = classes.saveBatch(a, batch())!,
      other = classes.saveBatch(b, batch('Other'))!;
    expect(classes.discardOffering(a, 1, [])).toBe(false);
    expect(classes.discardOffering(a, 1, [child])).toBe(true);
    expect(classes.offerings().map((o) => o.localId)).toEqual([b]);
    expect(classes.batches().map((o) => o.localId)).toEqual([other]);
    expect(TestBed.inject(TutorActivity).schedule()).toHaveLength(1);
  });
  it('discards a single batch with its nested schedule and keeps parent/siblings', () => {
    const { classes } = setup();
    const parent = classes.saveOffering(fields())!;
    const a = classes.saveBatch(parent, batch('A'))!,
      b = classes.saveBatch(parent, batch('B'))!;
    expect(classes.discardBatch(a, 2)).toBe(false);
    expect(classes.discardBatch(a, 1)).toBe(true);
    expect(classes.offerings()).toHaveLength(1);
    expect(classes.batches()[0].localId).toBe(b);
  });
  it.each(['logout', 'switch'])('isolates class/batch state immediately on %s', (action) => {
    const { classes, session } = setup();
    const parent = classes.saveOffering(fields())!;
    const child = classes.saveBatch(parent, batch())!;
    if (action === 'logout') session.clear();
    else
      session.acceptBackendSession({
        role: 'teacher',
        accessToken: 'other',
        identity: { id: 'b', email: 'b@example.com' },
      });
    expect(classes.offerings()).toEqual([]);
    expect(classes.batches()).toEqual([]);
    expect(classes.saveBatch(parent, batch('Cross-account'), child, 1)).toBeNull();
  });
});
describe('T09 migration and contracts', () => {
  it('retains unowned legacy data without assigning or auto-linking by subject', () => {
    const { classes, tutor } = setup();
    const original = { ...fields(), date: '2027-01-01', time: '09:00', duration: 45 };
    tutor.subjectDraft.set(original);
    const state = TestBed.inject(TutorSessionState);
    const old = TestBed.runInInjectionContext(() => state.field<unknown[]>('batches', []));
    old.set([{ name: 'Unowned', subject: 'Biology' }]);
    expect(classes.canImportLegacy()).toBe(false);
    expect(classes.importLegacy()).toBeNull();
    expect(classes.offerings()).toEqual([]);
    expect(classes.batches()).toEqual([]);
    expect(classes.legacyBatchCount()).toBe(1);
    expect(tutor.subjectDraft()).toEqual(original);
  });
  it('recovers an explicitly owned legacy class and its schedule once', () => {
    const { classes, tutor } = setup();
    const original = {
      ...fields(),
      date: '2027-01-01',
      time: '09:00',
      duration: 45,
      ownerKey: 'account:a',
    };
    tutor.subjectDraft.set(original);
    const id = classes.importLegacy();
    expect(id).toBeTruthy();
    expect(classes.offerings()).toHaveLength(1);
    expect(classes.batches()[0].parentId).toBe(id);
    expect(classes.batches()[0].schedule.duration).toBe(45);
    expect(classes.importLegacy()).toBeNull();
    expect(tutor.subjectDraft()).toEqual(original);
  });
  it('does not partially recover malformed legacy schedules or another owner', () => {
    const { classes, tutor } = setup();
    const malformed = {
      ...fields(),
      date: '2027-02-30',
      time: '09:00',
      duration: 45,
      ownerKey: 'account:a',
    };
    tutor.subjectDraft.set(malformed);
    expect(classes.importLegacy()).toBeNull();
    expect(classes.offerings()).toEqual([]);
    const foreign = {
      ...fields(),
      date: '2027-01-01',
      time: '09:00',
      duration: 45,
      ownerKey: 'account:b',
    };
    tutor.subjectDraft.set(foreign);
    expect(classes.importLegacy()).toBeNull();
  });
  it('allows explicit preview-only legacy recovery but never treats it as a server record', () => {
    const { classes, tutor, read } = setup(true, false, true);
    tutor.subjectDraft.set({ ...fields(), date: '2027-01-01', time: '09:00', duration: 45 });
    expect(classes.importLegacy()).toBeTruthy();
    expect(classes.ownerKey()).toMatch(/^preview:/);
    classes.refresh();
    expect(read).not.toHaveBeenCalled();
    expect(classes.confirmed()).toBeNull();
    expect(classes.publicationAvailable).toBe(false);
  });
  it('rejects malformed/foreign-owner bundles without overwriting their original content', () => {
    const { classes } = setup();
    const state = TestBed.inject(TutorSessionState);
    const value = { ownerKey: 'account:b', offerings: [], batches: [], migrations: [] };
    const stored = TestBed.runInInjectionContext(() =>
      state.field<ClassDraftBundle>('class-management-v1', emptyClassBundle()),
    );
    stored.set(value);
    expect(classes.saveOffering(fields())).toBeNull();
    expect(stored()).toEqual(value);
    expect(classBundle({ ownerKey: 123 }, 'account:a')).toBeNull();
  });
  it('rejects orphan/duplicate IDs in restored draft content', () => {
    const { classes } = setup();
    const parent = classes.saveOffering(fields())!;
    classes.saveBatch(parent, batch());
    const state = TestBed.inject(TutorSessionState);
    const value = TestBed.runInInjectionContext(() =>
      state.field<ClassDraftBundle>('class-management-v1', emptyClassBundle()),
    )();
    const invalid = structuredClone(value);
    invalid.batches[0].parentId = 'missing';
    expect(classBundle(invalid, 'account:a')).toBeNull();
    expect(
      classBundle({ ...value, batches: [...value.batches, ...value.batches] }, 'account:a'),
    ).toBeNull();
  });
  it('keeps all runtime writes and publication unavailable regardless of Teacher approval', () => {
    const { classes, read } = setup();
    vi.spyOn(TestBed.inject(TeacherApplication), 'mayPublish').mockReturnValue(true);
    classes.refresh();
    expect(read).not.toHaveBeenCalled();
    expect(classes.serverWritesAvailable).toBe(false);
    expect(classes.publicationAvailable).toBe(false);
  });
  it('loads only confirmed owner-bound server references with nullable pricing/availability', () => {
    const { classes } = setup(true);
    classes.refresh();
    expect(classes.confirmed()?.[0].serverReference).toBe('server-class-test');
    expect(classes.confirmed()?.[0].batches[0].availableSeats).toBeNull();
    expect(classes.offerings()).toEqual([]);
  });
  it('distinguishes confirmed zero availability and empty list from unavailable data', () => {
    const { classes, read } = setup(true);
    const data = response();
    data[0].batches[0].availableSeats = 0 as never;
    read.mockReturnValue(of(data));
    classes.refresh();
    expect(classes.confirmed()?.[0].batches[0].availableSeats).toBe(0);
    read.mockReturnValue(of([]));
    classes.refresh();
    expect(classes.confirmed()).toEqual([]);
  });
  it.each([
    null,
    {},
    [{ ...response()[0], ownerId: 'b' }],
    [{ ...response()[0], serverReference: 'local-class-fake' }],
    [{ ...response()[0], batches: [{ ...response()[0].batches[0], parentReference: 'other' }] }],
  ])('rejects malformed or foreign confirmed data %j', (value) => {
    expect(confirmedClasses(value, 'a')).toBeNull();
  });
  it.each([0, 401, 403, 409, 500])(
    'handles HTTP %i without fake success or diagnostics',
    (status) => {
      const { classes, read } = setup(true);
      read.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status, error: { private: 'secret' } })),
      );
      classes.refresh();
      expect(classes.confirmed()).toBeNull();
      expect(classes.error()).not.toContain('secret');
      expect(classes.busy()).toBe(false);
    },
  );
  it('deduplicates loading and rejects late confirmed response after account replacement', () => {
    const { classes, read, session } = setup(true);
    const pending = new Subject<unknown>();
    read.mockReturnValue(pending);
    classes.refresh();
    classes.refresh();
    expect(read).toHaveBeenCalledTimes(1);
    expect(classes.busy()).toBe(true);
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'b',
      identity: { id: 'b', email: 'b@example.com' },
    });
    pending.next(response());
    pending.complete();
    expect(classes.confirmed()).toBeNull();
  });
  it('rejects empty completed server responses', () => {
    const { classes, read } = setup(true);
    read.mockReturnValue(EMPTY);
    classes.refresh();
    expect(classes.error()).toBeTruthy();
    expect(classes.confirmed()).toBeNull();
  });
  it('production preview flags cannot authorize local edits or confirmed reads', () => {
    const { classes, read } = setup(true, true, true);
    expect(classes.account.preview()).toBe(false);
    expect(classes.saveOffering(fields())).toBeNull();
    classes.refresh();
    expect(read).not.toHaveBeenCalled();
  });
});
describe('T09 class/batch navigation and confirmations', () => {
  it('restores the parent selector after cancelled navigation without emitting another navigation', async () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('A'))!,
      b = classes.saveOffering(fields('B'))!;
    const harness = await RouterTestingHarness.create('/teacher/batches?classId=' + a);
    const component = harness.routeDebugElement!.componentInstance as { draft: BatchFields };
    component.draft.name = 'Unsaved';
    const dialog = harness.routeNativeElement!.querySelector('dialog')!;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const confirmation = harness.routeDebugElement!.injector.get(DraftConfirmation);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const picker = harness.routeNativeElement!.querySelector<HTMLSelectElement>(
      'select[name=parentClass]',
    )!;
    picker.value = b;
    picker.dispatchEvent(new Event('change'));
    await Promise.resolve();
    harness.detectChanges();
    expect(confirmation.request()?.kind).toBe('unsaved');
    confirmation.answer(false);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(picker.value).toBe(a);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(component.draft.name).toBe('Unsaved');
  });
  it('renders individual class links and does not overwrite on create or duplicate submit', async () => {
    const { classes } = setup();
    classes.saveOffering(fields('Existing'));
    const harness = await RouterTestingHarness.create('/teacher/classes?step=create');
    const component = harness.routeDebugElement!.componentInstance as {
      draft: ClassFields;
      save(): Promise<void>;
    };
    component.draft = fields('New');
    const first = component.save(),
      second = component.save();
    await Promise.all([first, second]);
    expect(classes.offerings().map((x) => x.title)).toEqual(['Existing', 'New']);
    expect(TestBed.inject(Router).url).toContain('step=resources');
    expect(TestBed.inject(Router).url).toContain('id=local-class-');
  });
  it('renders only batches for the selected class and rejects forged cross-parent edit URLs', async () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('Alpha'))!,
      b = classes.saveOffering(fields('Beta'))!;
    const id = classes.saveBatch(a, batch('Alpha batch'))!;
    classes.saveBatch(b, batch('Beta batch'));
    const harness = await RouterTestingHarness.create('/teacher/batches?classId=' + a);
    expect(
      harness.routeNativeElement!.querySelector<HTMLSelectElement>('select[name=parentClass]')!
        .value,
    ).toBe(a);
    expect(harness.routeNativeElement!.textContent).toContain('Alpha batch');
    expect(harness.routeNativeElement!.textContent).not.toContain('Beta batch');
    await harness.navigateByUrl('/teacher/batches?classId=' + b + '&step=edit&id=' + id);
    expect(harness.routeNativeElement!.textContent).toContain(
      'Selected private draft is unavailable.',
    );
    expect(harness.routeNativeElement!.querySelector('button[type=submit]')).toBeNull();
  });
  it('confirms dependent discard, supports cancel, and removes no unrelated rows', async () => {
    const { classes } = setup();
    const id = classes.saveOffering(fields())!;
    classes.saveBatch(id, batch());
    const harness = await RouterTestingHarness.create('/teacher/classes');
    const dialog = harness.routeNativeElement!.querySelector('dialog')!;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const confirmation = harness.routeDebugElement!.injector.get(DraftConfirmation);
    const component = harness.routeDebugElement!.componentInstance as {
      discard(row: unknown): Promise<void>;
    };
    const row = classes.offerings()[0];
    const cancelling = component.discard(row);
    harness.detectChanges();
    expect(dialog.textContent).toContain('Dependent batches');
    expect(confirmation.request()?.batches).toBe(1);
    confirmation.answer(false);
    await cancelling;
    expect(classes.offerings()).toHaveLength(1);
    const discarding = component.discard(row);
    harness.detectChanges();
    confirmation.answer(true);
    await discarding;
    expect(classes.offerings()).toEqual([]);
    expect(classes.batches()).toEqual([]);
  });
  it('guards unsaved changes on query-param class switches without moving the editor silently', async () => {
    const { classes } = setup();
    const a = classes.saveOffering(fields('A'))!,
      b = classes.saveOffering(fields('B'))!;
    const harness = await RouterTestingHarness.create('/teacher/classes?step=edit&id=' + a);
    const component = harness.routeDebugElement!.componentInstance as { draft: ClassFields };
    component.draft.title = 'Unsaved';
    const dialog = harness.routeNativeElement!.querySelector('dialog')!;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const confirmation = harness.routeDebugElement!.injector.get(DraftConfirmation);
    const moving = TestBed.inject(Router).navigateByUrl('/teacher/classes?step=edit&id=' + b);
    await Promise.resolve();
    harness.detectChanges();
    expect(confirmation.request()?.kind).toBe('unsaved');
    confirmation.answer(false);
    expect(await moving).toBe(false);
    expect(component.draft.title).toBe('Unsaved');
  });
  it('keeps publication/activation and editable prices unavailable in both pages', async () => {
    const { classes } = setup();
    const id = classes.saveOffering(fields())!;
    const child = classes.saveBatch(id, batch())!;
    const harness = await RouterTestingHarness.create('/teacher/classes?step=review&id=' + id);
    const publish = Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Publish class',
    )!;
    expect(publish.disabled).toBe(true);
    await harness.navigateByUrl('/teacher/batches?classId=' + id + '&step=details&id=' + child);
    expect(harness.routeNativeElement!.textContent).toContain('Private batch drafts');
    expect(harness.routeNativeElement!.textContent).not.toContain('Activate batch');
    expect(harness.routeNativeElement!.querySelector('input[name=price]')).toBeNull();
  });
  it('translates new relationship, discard, migration and unavailable labels', () => {
    for (const key of [
      'Parent class draft',
      'Manage batches',
      'Discard private draft',
      'Default batch capacity (Max 20)',
      'Legacy drafts retained separately',
      'Availability unavailable; no seats are confirmed.',
      'Private class and batch drafts are not server records or published classes.',
    ]) {
      expect(tutorTranslations[key]?.[0]).toBeTruthy();
      expect(tutorTranslations[key]?.[1]).toBeTruthy();
    }
  });
});
