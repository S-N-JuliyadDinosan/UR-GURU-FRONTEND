import { TestBed } from '@angular/core/testing';
import { TEACHER_FINANCE_PORT, TeacherFinancePort, financeMetrics } from './teacher-finance.model';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { TeacherAccount } from './teacher-account.service';
import {
  TEACHER_PROFILE_PORT,
  TEACHER_DASHBOARD_PORT,
  TeacherProfileSnapshot,
  TeacherDashboardSnapshot,
  ConfirmedLesson,
  profileSnapshot,
  dashboardSnapshot,
  upcomingLessons,
} from './teacher-account.model';
import { ProfilePageComponent } from './profile/pages/profile.component';
import { TutorDraftService } from './tutor-draft.service';
import { TeacherClock } from './teacher-clock.service';
import { TutorActivity } from './tutor-activity.service';
import { TutorSessionState } from './session-state.service';
import { ProfilePhotoPreview, localProfilePhotoLimit } from './profile-photo-preview.service';
import { TeacherWorkspace } from './workspace';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
import { TeacherClasses } from './class-management.service';
import { LucideAngularModule } from 'lucide-angular';

const profile = (overrides: Partial<TeacherProfileSnapshot> = {}): TeacherProfileSnapshot => ({
  ownerId: 'a',
  version: 'test-v1',
  displayName: 'Current Tutor',
  bio: 'Teaches science',
  phone: '',
  subjects: ['Biology', 'Chemistry'],
  media: ['Tamil', 'English'],
  qualification: 'BSc',
  experience: '3',
  editableFields: ['displayName', 'bio'],
  canUpdate: true,
  ...overrides,
});
const dashboard = (
  overrides: Partial<TeacherDashboardSnapshot> = {},
): TeacherDashboardSnapshot => ({
  ownerId: 'a',
  activeOfferings: null,
  enrolledStudents: null,
  earnings: null,
  sessions: null,
  ...overrides,
});
const lesson = (overrides: Partial<ConfirmedLesson> = {}): ConfirmedLesson => ({
  reference: 'test-session',
  title: 'Biology lesson',
  subject: 'Biology',
  startsAt: '2027-01-02T09:00:00+05:30',
  timezone: 'Asia/Colombo',
  durationMinutes: 45,
  state: 'scheduled',
  ...overrides,
});
function setup(available = true, production = true, preview = false, financePort: TeacherFinancePort | null = null) {
  const profilePort = {
    readCurrent: vi.fn(() => of<unknown>(profile())),
    updateCurrent: vi.fn(() =>
      of<unknown>(profile({ version: 'test-v2', displayName: 'Updated Tutor' })),
    ),
  };
  const dashboardPort = { readCurrent: vi.fn(() => of<unknown>(dashboard())) };
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherWorkspace,
      {
        provide: APP_SETTINGS,
        useValue: { production, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: TEACHER_PROFILE_PORT, useValue: available ? profilePort : null },
      { provide: TEACHER_DASHBOARD_PORT, useValue: available ? dashboardPort : null },
      { provide: TEACHER_FINANCE_PORT, useValue: financePort },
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
  const account = TestBed.inject(TeacherAccount),
    draft = TestBed.inject(TutorDraftService);
  TestBed.flushEffects();
  return { account, session, draft, profilePort, dashboardPort };
}
function photoFile(
  type = 'image/png',
  name = 'synthetic.png',
  bytes = [137, 80, 78, 71, 13, 10, 26, 10, 0],
) {
  return new File([new Uint8Array(bytes)], name, { type });
}
function photoSetup() {
  const context = setup(false);
  let serial = 0;
  const revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, {
      createObjectURL: vi.fn(() => 'blob:test-' + ++serial),
      revokeObjectURL: revoke,
    }),
  );
  const photo = TestBed.runInInjectionContext(() => new ProfilePhotoPreview());
  TestBed.flushEffects();
  return { ...context, photo, revoke };
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  sessionStorage.clear();
  localStorage.clear();
});
describe('T08 account data and contracts', () => {
  it('does not request or mutate an unavailable contract or manufacture metrics', () => {
    const { account, profilePort, dashboardPort } = setup(false);
    account.refreshProfile();
    account.refreshDashboard();
    account.updateProfile({ displayName: 'Local' });
    expect(account.profile()).toBeNull();
    expect(account.dashboard()).toBeNull();
    expect(profilePort.readCurrent).not.toHaveBeenCalled();
    expect(profilePort.updateCurrent).not.toHaveBeenCalled();
    expect(dashboardPort.readCurrent).not.toHaveBeenCalled();
  });
  it('loads only confirmed current-account fields, including all teaching media', () => {
    const { account } = setup();
    account.refreshProfile();
    expect(account.profile()?.media).toEqual(['Tamil', 'English']);
    expect(account.profile()?.subjects).toEqual(['Biology', 'Chemistry']);
    expect(account.profile()?.displayName).toBe('Current Tutor');
  });
  it('whitelists profile fields without NIC, roles, review results, or private documents', () => {
    const value = profileSnapshot(
      {
        ...profile(),
        nicNumber: 'private',
        role: 'admin',
        approved: true,
        documents: ['private-key'],
      },
      'a',
    );
    expect(JSON.stringify(value)).not.toMatch(/private|admin|approved|nicNumber|documents/);
  });
  it.each([
    null,
    {},
    profile({ ownerId: 'b' }),
    profile({ version: '' }),
    profile({ displayName: ' ' }),
    profile({ subjects: ['Art'] }),
    profile({ media: ['French'] }),
    profile({ subjects: ['Biology', 'Biology'] }),
  ])('rejects invalid profile %j', (value) => {
    expect(profileSnapshot(value, 'a')).toBeNull();
  });
  it('distinguishes confirmed zero and empty sessions from unavailable metrics', () => {
    const { account, dashboardPort } = setup();
    dashboardPort.readCurrent.mockReturnValue(
      of(
        dashboard({
          activeOfferings: 0,
          enrolledStudents: 0,
          earnings: { amount: 0, currency: 'LKR' },
          sessions: [],
        }),
      ),
    );
    account.refreshDashboard();
    expect(account.dashboard()?.activeOfferings).toBe(0);
    expect(account.dashboard()?.enrolledStudents).toBe(0);
    expect(account.dashboard()?.sessions).toEqual([]);
  });
  it.each([
    {},
    dashboard({ ownerId: 'b' }),
    dashboard({ enrolledStudents: -1 }),
    dashboard({ activeOfferings: 1.2 }),
    dashboard({ earnings: { amount: NaN, currency: 'LKR' } }),
    dashboard({ sessions: [lesson({ startsAt: '2027-02-30T09:00:00Z' })] }),
  ])('rejects invalid dashboard data %j', (value) =>
    expect(dashboardSnapshot(value, 'a')).toBeNull(),
  );
  it('requires approved editable field policy and prevents identity/qualification changes', () => {
    const { account, profilePort } = setup();
    account.refreshProfile();
    expect(account.canUpdate({ displayName: 'Valid' })).toBe(true);
    expect(account.canUpdate({ displayName: ' ' })).toBe(false);
    for (const changes of [
      { email: 'other@example.com' },
      { qualification: 'PhD' },
      { role: 'admin' },
      { approved: true },
    ]) {
      account.updateProfile(changes as never);
    }
    expect(profilePort.updateCurrent).not.toHaveBeenCalled();
    profilePort.readCurrent.mockReturnValue(of(profile({ editableFields: [], canUpdate: false })));
    account.refreshProfile();
    expect(account.canUpdate({ bio: 'Different' })).toBe(false);
  });
  it('deduplicates reads/updates and acknowledges only returned confirmed values', () => {
    const { account, profilePort } = setup(),
      read = new Subject<unknown>();
    profilePort.readCurrent.mockReturnValue(read);
    account.refreshProfile();
    account.refreshProfile();
    expect(account.profileBusy()).toBe(true);
    expect(profilePort.readCurrent).toHaveBeenCalledTimes(1);
    read.next(profile());
    const write = new Subject<unknown>();
    profilePort.updateCurrent.mockReturnValue(write);
    account.updateProfile({ displayName: 'Updated Tutor' });
    account.updateProfile({ displayName: 'Updated Tutor' });
    expect(profilePort.updateCurrent).toHaveBeenCalledTimes(1);
    expect(account.savedMessage()).toBe('');
    write.next(profile({ displayName: 'Updated Tutor', version: 'test-v2' }));
    expect(profilePort.updateCurrent).toHaveBeenCalledWith('test-v1', {
      displayName: 'Updated Tutor',
    });
    expect(account.savedMessage()).toContain('confirmed');
  });
  it.each([null, {}, profile({ ownerId: 'b' }), profile()])(
    'does not acknowledge malformed or unconfirmed update %j',
    (response) => {
      const { account, profilePort } = setup();
      account.refreshProfile();
      profilePort.updateCurrent.mockReturnValue(of(response));
      account.updateProfile({ displayName: 'Updated Tutor' });
      expect(account.profile()).toBeNull();
      expect(account.savedMessage()).toBe('');
      expect(account.profileError()).toBeTruthy();
    },
  );
  it.each([0, 401, 403, 500])(
    'handles read/update HTTP %i without diagnostics or fake success',
    (status) => {
      const { account, profilePort, dashboardPort } = setup();
      account.refreshProfile();
      const failure = throwError(
        () => new HttpErrorResponse({ status, error: { private: 'secret' } }),
      );
      profilePort.updateCurrent.mockReturnValue(failure);
      account.updateProfile({ displayName: 'Updated Tutor' });
      dashboardPort.readCurrent.mockReturnValue(failure);
      account.refreshDashboard();
      expect(account.profileError()).not.toContain('secret');
      expect(account.dashboardError()).not.toContain('secret');
      expect(account.savedMessage()).toBe('');
      expect(account.profile()).toBeNull();
      expect(account.dashboard()).toBeNull();
    },
  );
  it('handles empty completed requests as unconfirmed data', () => {
    const { account, profilePort } = setup();
    profilePort.readCurrent.mockReturnValue(EMPTY);
    account.refreshProfile();
    expect(account.profileBusy()).toBe(false);
    expect(account.profileError()).toBeTruthy();
  });
  it.each(['logout', 'switch'])(
    'immediately isolates data and rejects obsolete responses on %s',
    (action) => {
      const { account, session, profilePort, dashboardPort } = setup();
      account.refreshProfile();
      account.refreshDashboard();
      const response = new Subject<unknown>();
      profilePort.readCurrent.mockReturnValue(response);
      account.refreshProfile();
      if (action === 'logout') session.clear();
      else
        session.acceptBackendSession({
          role: 'teacher',
          accessToken: 'b-test',
          identity: { id: 'b', email: 'b@example.com' },
        });
      expect(account.profile()).toBeNull();
      expect(account.dashboard()).toBeNull();
      response.next(profile());
      response.complete();
      TestBed.flushEffects();
      expect(account.profile()).toBeNull();
      expect(account.savedMessage()).toBe('');
      expect(dashboardPort.readCurrent).toHaveBeenCalledTimes(1);
    },
  );
  it('does not consume confirmed APIs in development preview or enable preview in production', () => {
    const { account, profilePort, dashboardPort } = setup(true, false, true);
    expect(account.preview()).toBe(true);
    account.refreshProfile();
    account.refreshDashboard();
    expect(profilePort.readCurrent).not.toHaveBeenCalled();
    expect(dashboardPort.readCurrent).not.toHaveBeenCalled();
  });
});
describe('T08 scheduling', () => {
  it('sorts actual instants, excludes past/cancelled/completed/drafts and retains durations', () => {
    const now = Date.parse('2027-01-01T23:59:00Z');
    const rows = [
      lesson({ reference: 'late', startsAt: '2027-01-02T09:00:00Z', durationMinutes: 90 }),
      lesson({ reference: 'early', startsAt: '2027-01-02T09:00:00+05:30', durationMinutes: 35 }),
      lesson({ reference: 'past', startsAt: '2026-12-31T09:00:00Z' }),
      lesson({ reference: 'cancelled', state: 'cancelled' }),
      lesson({ reference: 'complete', state: 'completed' }),
      lesson({ reference: 'draft', state: 'draft' }),
      lesson({ reference: 'bad', startsAt: 'not a date' }),
    ];
    expect(upcomingLessons(rows, now).map((s) => [s.reference, s.durationMinutes])).toEqual([
      ['early', 35],
      ['late', 90],
    ]);
  });
  it('reacts to clock advance instead of caching the current day forever', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-02T03:29:00Z'));
    const { account, dashboardPort } = setup();
    dashboardPort.readCurrent.mockReturnValue(of(dashboard({ sessions: [lesson()] })));
    account.refreshDashboard();
    expect(account.upcoming()).toHaveLength(1);
    vi.advanceTimersByTime(120_000);
    expect(account.upcoming()).toEqual([]);
  });
  it('keeps local drafts separate, rejects invalid dates, and does not assume batch duration', () => {
    const { draft, account, dashboardPort } = setup();
    draft.subjects.set(['Biology']);
    const state = TestBed.inject(TutorSessionState);
    const batches = TestBed.runInInjectionContext(() =>
      state.field(
        'batches',
        [] as { name: string; subject: string; date: string; time: string; capacity: number }[],
      ),
    );
    batches.set([
      {
        name: 'Valid private batch',
        subject: 'Biology',
        date: '2027-01-02',
        time: '09:00',
        capacity: 20,
      },
      { name: 'Bad', subject: 'Biology', date: '2027-02-30', time: '09:00', capacity: 20 },
    ]);
    const activity = TestBed.inject(TutorActivity);
    const classes = TestBed.inject(TeacherClasses);
    expect(activity.schedule()).toEqual([]);
    expect(classes.legacyBatchCount()).toBe(2);
    draft.preferences.set({
      grades: ['Grade 12'],
      stream: 'Biological Science (Bio)',
      medium: 'Tamil',
      qualification: 'BSc',
    });
    const parent = classes.saveOffering({
      title: 'Private Biology',
      subject: 'Biology',
      stream: 'Biological Science (Bio)',
      grade: 'Grade 12',
      medium: 'Tamil',
      description: 'Cells',
      capacity: 20,
    })!;
    classes.saveBatch(parent, {
      name: 'Valid private batch',
      capacity: 20,
      date: '2027-01-02',
      time: '09:00',
      duration: null,
      timezone: null,
    });
    expect(activity.schedule()).toHaveLength(1);
    expect(activity.schedule()[0].minutes).toBeNull();
    dashboardPort.readCurrent.mockReturnValue(of(dashboard({ sessions: [] })));
    account.refreshDashboard();
    expect(account.upcoming()).toEqual([]);
  });
});
describe('T08 profile/photo UI', () => {
  it('edits/cancels locally, validates existing required name and keeps server submission disabled', async () => {
    const { draft, account } = setup(false);
    draft.profile.set({ name: 'Local Tutor', bio: 'Original', street: '', district: '' });
    const fixture = TestBed.createComponent(ProfilePageComponent);
    fixture.detectChanges();
    const view = fixture.nativeElement as HTMLElement;
    Array.from(view.querySelectorAll('button'))
      .find((b) => b.textContent?.trim() === 'Edit profile')!
      .click();
    fixture.detectChanges();
    const name = view.querySelector<HTMLInputElement>('input[name=name]')!;
    name.value = 'Edited';
    name.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(view.textContent).toContain('unsaved changes');
    const server = Array.from(view.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Save Changes',
    )!;
    expect(server.disabled).toBe(true);
    Array.from(view.querySelectorAll('button'))
      .find((b) => b.textContent?.trim() === 'Cancel')!
      .click();
    fixture.detectChanges();
    expect(draft.profile().name).toBe('Local Tutor');
    expect(account.profile()).toBeNull();
    const component = fixture.componentInstance as unknown as {
      beginEdit(): void;
      name: { set(v: string): void };
      saveLocal(): void;
      error: () => string;
    };
    component.beginEdit();
    component.name.set(' ');
    component.saveLocal();
    expect(component.error()).toContain('display name');
    component.name.set('Local edit');
    component.saveLocal();
    fixture.detectChanges();
    expect(view.textContent).toContain('not a server save');
    expect(draft.profile().name).toBe('Local edit');
  });
  it('shows current identity/read-only contact and academic data without NIC or documents', () => {
    const { draft } = setup();
    draft.onboardingDetails.set({ 'nic-number': 'private-nic' });
    const fixture = TestBed.createComponent(ProfilePageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('a@example.com');
    expect(fixture.nativeElement.textContent).toContain('Current Tutor');
    expect(fixture.nativeElement.textContent).toContain('Tamil');
    expect(fixture.nativeElement.textContent).toContain('English');
    expect(fixture.nativeElement.textContent).not.toContain('private-nic');
    expect(
      fixture.nativeElement.querySelector(
        'input[name=email],input[name=phone],input[name=qualification]',
      ),
    ).toBeNull();
  });
  it('handles unsaved navigation with keep/discard choices and beforeunload', async () => {
    setup(false);
    const harness = await RouterTestingHarness.create('/teacher/profile');
    const dialog = harness.routeNativeElement!.querySelector('dialog')!;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const component = harness.routeDebugElement!.componentInstance as ProfilePageComponent & {
      beginEdit(): void;
      name: { set(v: string): void };
      answerLeave(v: boolean): void;
    };
    (component as never as { beginEdit(): void }).beginEdit();
    (component as never as { name: { set(v: string): void } }).name.set('Unsaved');
    harness.detectChanges();
    const navigation = TestBed.inject(Router).navigateByUrl('/teacher/dashboard');
    await Promise.resolve();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('dialog')?.open).toBe(true);
    (component as never as { answerLeave(v: boolean): void }).answerLeave(false);
    expect(await navigation).toBe(false);
    const event = new Event('beforeunload', { cancelable: true });
    component.beforeUnload(event as BeforeUnloadEvent);
    expect(event.defaultPrevented).toBe(true);
    const leaving = component.confirmLeave();
    harness.detectChanges();
    (component as never as { answerLeave(v: boolean): void }).answerLeave(true);
    expect(await leaving).toBe(true);
  });
  it('dashboard ignores old draft names, students and commercial calculations for real accounts', async () => {
    const { draft } = setup(false);
    draft.profile.update((p) => ({ ...p, name: 'Unconfirmed name' }));
    sessionStorage.setItem('ur-guru.tutor-state.transactions', JSON.stringify([{ reference: 'local', gross: 9000 }]));
    const harness = await RouterTestingHarness.create('/teacher/dashboard');
    const fixture = { nativeElement: harness.routeNativeElement! };
    const view = fixture.nativeElement as HTMLElement;
    expect(view.querySelector('#welcome-heading')?.textContent).not.toContain('Unconfirmed name');
    expect(view.querySelectorAll('.metric strong').length).toBe(4);
    expect(
      Array.from(view.querySelectorAll('.metric strong')).every(
        (s) => s.textContent?.trim() === '—',
      ),
    ).toBe(true);
    expect(view.textContent).not.toContain('15%');
    expect(view.textContent).not.toContain('9,000');
    expect(view.querySelector('.metrics a,.metrics button')).toBeNull();
  });
  it('dashboard displays confirmed zero and server profile name without preview', async () => {
    const { dashboardPort, account } = setup();
    dashboardPort.readCurrent.mockReturnValue(
      of(
        dashboard({
          activeOfferings: 0,
          enrolledStudents: 0,
          earnings: { amount: 0, currency: 'LKR' },
          sessions: [],
        }),
      ),
    );
    const harness = await RouterTestingHarness.create('/teacher/dashboard');
    const fixture = { nativeElement: harness.routeNativeElement! };
    expect(account.preview()).toBe(false);
    expect(fixture.nativeElement.querySelector('.dashboard-tutor-name')!.textContent?.trim()).toBe(
      'Current Tutor',
    );
    expect(fixture.nativeElement.querySelector('#welcome-heading')!.textContent?.trim()).toBe(
      'Empower Learners, Create Brighter Futures',
    );
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('.metric strong'), (s: unknown) =>
        (s as HTMLElement).textContent?.trim(),
      ),
    ).toEqual(['0', '0', '0', '—']);
    expect(fixture.nativeElement.textContent).toContain('No confirmed upcoming classes.');
  });
  it('quick-action links resolve to actual existing Teacher routes', async () => {
    setup(false);
    const harness = await RouterTestingHarness.create('/teacher/dashboard');
    const fixture = { nativeElement: harness.routeNativeElement! };
    const routeNames = routes.map((r) => r.path);
    for (const link of Array.from(
      fixture.nativeElement.querySelectorAll('.action-tile'),
    ) as HTMLAnchorElement[])
      expect(routeNames).toContain(link.getAttribute('href')!.split('?')[0].split('/')[2]);
    expect(fixture.nativeElement.querySelectorAll('.action-tile').length).toBeGreaterThanOrEqual(8);
  });
  it.each([
    photoFile('text/html', 'bad.png'),
    photoFile('image/png', 'bad.exe'),
    photoFile('image/png', 'empty.png', []),
    photoFile('image/png', 'corrupt.png', [1, 2, 3]),
  ])('rejects unsupported, empty or signature-mismatched photos', async (file) => {
    const { photo } = photoSetup();
    await photo.select(file);
    expect(photo.url()).toBe('');
    expect(photo.error()).toContain('5 MB');
  });
  it('rejects files over the inherited local preview limit', async () => {
    const { photo } = photoSetup();
    await photo.select(
      new File([new Uint8Array(localProfilePhotoLimit + 1)], 'large.png', { type: 'image/png' }),
    );
    expect(photo.url()).toBe('');
    expect(photo.error()).toBeTruthy();
  });
  it('previews, replaces, cancels/removes and revokes all temporary URLs without persistence', async () => {
    const { photo, revoke } = photoSetup();
    await photo.select(photoFile());
    const first = photo.url();
    expect(first).toContain('blob:');
    photo.commitLocal();
    await photo.select(photoFile());
    expect(revoke).toHaveBeenCalledWith(first);
    photo.cancel();
    expect(photo.changed()).toBe(false);
    photo.remove();
    expect(photo.url()).toBe('');
    photo.cancel();
    expect(photo.url()).toContain('blob:');
    photo.ngOnDestroy();
    expect(photo.url()).toBe('');
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain('synthetic.png');
  });
  it('rejects late photo read after logout and handles image rendering failure', async () => {
    const { photo, session } = photoSetup();
    const selecting = photo.select(photoFile());
    session.clear();
    await selecting;
    expect(photo.url()).toBe('');
    session.acceptBackendSession({
      role: 'teacher',
      accessToken: 'test',
      identity: { id: 'a', email: 'a@example.com' },
    });
    TestBed.flushEffects();
    await photo.select(photoFile());
    photo.imageFailed();
    expect(photo.url()).toBe('');
    expect(photo.error()).toContain('could not be displayed');
  });
  it('includes Tamil and Sinhala translations for new statuses and photo/edit controls', () => {
    for (const key of [
      'Active class offerings',
      'Statistics unavailable',
      'Private local draft',
      'Confirmed private profile',
      'Ratings unavailable',
      'Save local draft',
      'Save Changes',
      'Remove photo',
      'Discard unsaved changes?',
      'Your unsaved text and photo selection will be discarded.',
      'Profile changes confirmed by the server.',
      'Profile response could not be confirmed. Retry when available.',
    ]) {
      expect(tutorTranslations[key]?.[0]).toBeTruthy();
      expect(tutorTranslations[key]?.[1]).toBeTruthy();
    }
  });
});
it('shares the same precise period and currency summary between dashboard and earnings route', async () => {
  const port: TeacherFinancePort = {
    capabilities: { dates: true, currency: false, scope: false, status: false, pagination: false },
    readCurrent: q => of({ ownerId: 'a', authorized: true, query: { ...q }, asOf: '2026-11-30T06:00:00Z',
      currency: 'LKR', scale: 2, revision: 'synthetic-finance', aggregateScope: 'entire-filtered-period',
      summary: Object.fromEntries(financeMetrics.map(k => [k, { amount: '123456789012345678.09', currency: 'LKR', scale: 2 }])),
      breakdown: null, trend: null, transactions: null, payouts: null, settings: null,
      filters: { currencies: ['LKR'], scopes: [], statuses: [] },
    }),
  };
  setup(false, true, false, port);
  const h = await RouterTestingHarness.create('/teacher/dashboard');
  const dashboardAmount = h.routeNativeElement!.querySelectorAll('.metric strong')[3].textContent!.trim();
  expect(dashboardAmount).toContain('.09');
  await h.navigateByUrl('/teacher/earnings');
  expect(h.routeNativeElement!.querySelector('.finance-value')!.textContent!.trim()).toBe(dashboardAmount);
});
