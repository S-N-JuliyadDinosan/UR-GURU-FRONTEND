import { TutorDraftService } from '../../tutor-draft.service';
import { teachingStreams } from '../../teaching-streams';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { TEACHER_SESSION_PORT } from '@ur/core/auth/teacher-session-port';
import { ApiClient } from '@ur/api/http/api-client.service';
import { afterEach, expect, it, describe, vi } from 'vitest';
import { Observable, of, Subject, throwError } from 'rxjs';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TeacherAuthService, TeacherSessionHttpPort } from '../../teacher-auth.service';
import { TeacherApplicationApiAdapter } from '../../teacher-api.adapters';
import { TEACHER_APPLICATION_PORT } from '../../teacher-application.model';
import { TutorPortalComponent } from './tutor-portal.component';

afterEach(() => sessionStorage.removeItem('ur-guru.teacher-preview-session'));

describe('TutorPortalComponent', () => {
  it.each(['teaching-preferences', 'qualifications', 'review-application'])(
    'keeps the %s step on reload with a backend-restored teacher session',
    async (step) => {
      const email = 'tutor@example.test';
      sessionStorage.setItem('ur-guru.tutor-session.v1', JSON.stringify({
        registration: { firstName: 'Sample', lastName: 'Tutor', email, mobile: '0771234567' },
        subjects: ['Biology'],
      }));
      try {
        TestBed.configureTestingModule({ providers: [
          provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' } },
          { provide: TEACHER_SESSION_PORT, useExisting: TeacherSessionHttpPort },
        ] });
        const session = TestBed.inject(SessionService);
        const requests = TestBed.inject(HttpTestingController);
        let restoring = session.initialize();
        const url = `/teacher/portal?step=${step}`;
        const harness = await RouterTestingHarness.create(url);
        expect(TestBed.inject(Router).url).toBe(url);
        if (step === 'teaching-preferences') {
          requests.expectOne('/api/v1/auth/refresh').flush(null, { status: 503, statusText: 'Unavailable' });
          await restoring;
          harness.detectChanges();
          expect(TestBed.inject(Router).url).toBe(url);
          const retry = harness.routeNativeElement!.querySelector<HTMLButtonElement>('button.access-primary')!;
          retry.click();
          restoring = session.initialize();
        }
        const token = `header.${btoa(JSON.stringify({ sub: 'teacher-id', role: 'Teacher' })).replace(/=+$/, '')}.signature`;
        requests.expectOne('/api/v1/auth/refresh').flush({ accessToken: token });
        await Promise.resolve();
        const me = requests.expectOne('/api/v1/users/me');
        expect(me.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
        me.flush({ userId: 'teacher-id', email });
        await restoring;
        harness.detectChanges();
        await harness.fixture.whenStable();

        expect(TestBed.inject(Router).url).toBe(url);
        expect(harness.routeNativeElement!.querySelector('li[aria-current="step"]')).toBeTruthy();
        expect(TestBed.inject(TutorDraftService).subjects()).toEqual(['Biology']);
        requests.verify();
      } finally {
        sessionStorage.removeItem('ur-guru.tutor-session.v1');
      }
    },
  );
  it('keeps the requested step when refresh returns 401 and resumes it after sign-in', async () => {
    const email = 'tutor@example.test';
    const url = '/teacher/portal?step=qualifications';
    TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' } },
      { provide: TEACHER_SESSION_PORT, useExisting: TeacherSessionHttpPort },
    ] });
    const draft = TestBed.inject(TutorDraftService);
    draft.registration.update((current) => ({ ...current, email }));
    draft.subjects.set(['Biology']);
    const session = TestBed.inject(SessionService);
    const http = TestBed.inject(HttpTestingController);
    const restoring = session.initialize();
    const harness = await RouterTestingHarness.create(url);
    http.expectOne('/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    await restoring;
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe(url);
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain('Identity');
    expect(harness.routeNativeElement!.querySelector('#verification-code')).toBeNull();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button.access-primary')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const password = harness.routeNativeElement!.querySelector<HTMLInputElement>('#tutor-password')!;
    password.value = 'Example!42';
    password.dispatchEvent(new Event('input'));
    harness.detectChanges();
    password.form!.requestSubmit();
    http.expectOne('/api/v1/auth/login').flush({
      accessToken: 'teacher-test-token', user: { id: 'teacher-id', email, role: 'teacher' },
    });
    http.expectOne('/api/v1/teachers/me/application').flush({
      stage: 'Draft',
      currentOccupation: '',
      experienceYears: 0,
      experienceAdditionalMonths: 0,
      subjectIds: ['11111111-1111-1111-1111-111111111111'],
      subjectNames: ['Biology'],
      streamCode: 'BIO',
      teachingMedium: 'Tamil',
      bio: 'Biology teaching.',
      nicFrontUploaded: false,
      nicBackUploaded: false,
      facialImageUploaded: false,
      nicCheckStatus: 'Matched',
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe(url);
    expect(draft.subjects()).toEqual(['Biology']);
    expect(harness.routeNativeElement!.querySelector('#facial-photo')).toBeTruthy();
    http.verify();
  });
  it('opens the tutor welcome screen, follows the existing-account link, validates email/password, toggles password visibility, and enables sign-in only when valid', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
        },
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})) } },
      ],
    });

    const harness = await RouterTestingHarness.create('/teacher/portal');
    const view = () => harness.routeNativeElement!;

    expect(view().querySelector('h1')?.textContent).toBe('Let’s get teaching');
    const actions = view().querySelectorAll<HTMLAnchorElement>('.intro-actions a');
    expect(actions[0].getAttribute('href')).toContain('step=register');
    actions[1].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(view().querySelector('h1')?.textContent).toBe('Tutor Sign In');
    expect(view().querySelector('.portal-header')).toBeNull();
    expect(view().querySelector('ur-teacher-session-notice')).toBeNull();
    expect(view().querySelector('.teacher-visual-caption')).toBeNull();

    const emailInput = view().querySelector<HTMLInputElement>('#tutor-email')!;
    const passwordInput = view().querySelector<HTMLInputElement>('#tutor-password')!;
    const submitBtn = view().querySelector<HTMLButtonElement>('button[type=submit]')!;

    // 2. Empty email and password: button is disabled
    expect(submitBtn.disabled).toBe(true);

    // 3. Invalid email format: displays error on blur and keeps button disabled
    emailInput.value = 'invalid-email';
    emailInput.dispatchEvent(new Event('input'));
    emailInput.dispatchEvent(new Event('blur'));
    passwordInput.value = 'Secret123!';
    passwordInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    expect(view().querySelector('#email-error')?.textContent).toContain(
      'Enter a valid email address',
    );
    expect(submitBtn.disabled).toBe(true);

    // 4. Valid email and password: error is cleared and button is enabled
    emailInput.value = 'tutor@example.com';
    emailInput.dispatchEvent(new Event('input'));
    emailInput.dispatchEvent(new Event('blur'));
    harness.detectChanges();

    expect(view().querySelector('#email-error')).toBeNull();
    expect(submitBtn.disabled).toBe(false);

    // 5. Password visibility toggle
    expect(passwordInput.type).toBe('password');
    const toggleBtn = view().querySelector<HTMLButtonElement>('.password-toggle')!;
    toggleBtn.click();
    harness.detectChanges();
    expect(passwordInput.type).toBe('text');
    toggleBtn.click();
    harness.detectChanges();
    expect(passwordInput.type).toBe('password');
  });

  it('opens tutor registration from sign-in in production mode', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
        },
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})) } },
      ],
    });

    const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
    const registerLink = harness.routeNativeElement!.querySelector<HTMLAnchorElement>(
      '.form-actions a.cancel-link',
    )!;
    expect(registerLink.textContent?.trim()).toBe('Register as tutor');
    registerLink.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/teacher/portal?step=register');
  });

  it('omits the header and session banner on every registration step', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true } },
        { provide: ApiClient, useValue: { post: vi.fn() } },
      ],
    });
    TestBed.inject(SessionService).enterPreview('teacher');
    const harness = await RouterTestingHarness.create();

    for (const step of ['register', 'verify-contact', 'verify-otp', 'teaching-preferences', 'qualifications', 'review-application']) {
      await harness.navigateByUrl(`/teacher/portal?step=${step}`);
      const page = harness.routeNativeElement!;
      expect(page.querySelector('li[aria-current="step"]')).toBeTruthy();
      expect(page.querySelector('.portal-header, ur-teacher-session-notice')).toBeNull();
    }
  });

  it('checks password confirmation and OTP length and retains editable application fields', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
        },
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})) } },
      ],
    });
    expect(teachingStreams).toHaveLength(2);
    const base = '/teacher/portal?step=';
    const harness = await RouterTestingHarness.create(base + 'register');
    const field = (id: string) =>
      harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
    const enter = (id: string, value: string) => {
      const input = field(id);
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      harness.detectChanges();
    };
    enter('new-password', 'Example!42');
    enter('confirm-password', 'different');
    expect(field('confirm-error').textContent).toContain('do not match');
    enter('confirm-password', 'Example!42');
    expect(field('confirm-password').validity.valid).toBe(true);
    TestBed.inject(SessionService).enterPreview('teacher');
    await harness.navigateByUrl(base + 'verify-otp');
    enter('verification-code', '12345');
    field('verification-code').form!.requestSubmit();
    expect(TestBed.inject(Router).url).toContain('verify-otp');
    TestBed.inject(TutorDraftService).registration.update((value) => ({
      ...value,
      email: 'teacher@example.com',
    }));
    const api = TestBed.inject(ApiClient);
    vi.mocked(api.post).mockReturnValue(of({ verified: true }));
    harness.detectChanges();
    enter('verification-code', '123456');
    field('verification-code').form!.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('teaching-preferences');
    expect(harness.routeNativeElement!.querySelector('#full-name')).toBeNull();
    // The current application requires only three identity images.
    expect(harness.routeNativeElement!.querySelector('#supporting-certificate')).toBeNull();
    expect(field('professional-biography').form!.checkValidity()).toBe(false);
    enter('professional-biography', 'Teaching experience');
    await harness.navigateByUrl(base + 'qualifications');
    expect(harness.routeNativeElement!.querySelector('#nic-front')).toBeTruthy();
    await harness.navigateByUrl(base + 'review-application');
    await harness.navigateByUrl(base + 'personal-information');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toContain('teaching-preferences');
    expect(field('professional-biography').value).toBe('Teaching experience');
    expect(harness.routeNativeElement!.querySelector('#supporting-certificate')).toBeNull();
  });
});
it.each([false, true])('uses real registration unless teacher preview is active (%s)', async (preview) => {
  const post = vi.fn().mockReturnValue(of(null));
  const get = vi.fn((path: string): Observable<unknown> => path.includes('/subjects?')
    ? of([{ id: '11111111-1111-1111-1111-111111111111', name: 'Biology' }])
    : of({ stage: 'Incomplete', subjectIds: [], teachingMedium: '', nicFrontUploaded: false,
      nicBackUploaded: false, facialImageUploaded: false, currentOccupation: '' }));
  const put = vi.fn((_path: string, body: { subjectIds?: string[]; teachingMedium?: string;
    currentOccupation?: string; experienceYears?: number; experienceAdditionalMonths?: number }) =>
    of({ ...body, subjectIds: body.subjectIds ?? [], teachingMedium: body.teachingMedium ?? '' }));
  const patch = vi.fn().mockReturnValue(of({}));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true } },
      { provide: ApiClient, useValue: { get, post, put, patch } },
      { provide: TEACHER_APPLICATION_PORT, useExisting: TeacherApplicationApiAdapter },
    ],
  });
  if (preview) TestBed.inject(SessionService).enterPreview('teacher');
  const harness = await RouterTestingHarness.create('/teacher/portal?step=register');
  const page = harness.routeNativeElement!;
  const form = page.querySelector<HTMLInputElement>('#registration-email')!.form!;
  const fill = (selector: string, value: string) => {
    form.querySelector<HTMLInputElement>(selector)!.value = value;
  };
  fill('#first-name', 'Demo');
  fill('#last-name', 'Tutor');
  fill('#registration-email', 'demo@example.com');
  fill('#mobile', '0771234567');
  fill('#nic-number', '200012345678');
  fill('#date-of-birth', '1995-05-15');
  const district = form.querySelector<HTMLSelectElement>('#district-city');
  if (district) {
    district.value = 'Colombo';
    district.dispatchEvent(new Event('change'));
  }
  fill('#new-password', 'Example!42');
  fill('#confirm-password', 'Example!42');
  form.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked = true;
  form.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toContain('verify-contact');
  if (preview) {
    expect(post).not.toHaveBeenCalled();
  } else {
    expect(post).toHaveBeenCalledWith('/auth/register/teacher', expect.objectContaining({ email: 'demo@example.com' }));
  }
  harness.detectChanges();
  harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a[href*="verify-otp"]')!.click();
  await harness.fixture.whenStable();
  harness.detectChanges();
  const resend = harness.routeNativeElement!.querySelector<HTMLButtonElement>('.resend-btn');
  if (preview) {
    expect(resend).toBeNull();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.change-email-btn')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(SessionService).previewRole()).toBeNull();
  } else {
    resend!.click();
    expect(post).toHaveBeenLastCalledWith('/auth/resend-verification', { email: 'demo@example.com', type: 'email' });
    post.mockReturnValueOnce(of(null)).mockReturnValueOnce(of({
      accessToken: 'teacher-test-token',
      user: { id: 'teacher-1', role: 'teacher', email: 'demo@example.com' },
    }));
    const code = harness.routeNativeElement!.querySelector<HTMLInputElement>('#verification-code')!;
    code.value = '123456';
    code.dispatchEvent(new Event('input'));
    harness.detectChanges();
    code.form!.requestSubmit();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toContain('teaching-preferences');
    expect(TestBed.inject(TutorDraftService).registration().email).toBe('demo@example.com');

    const field = (selector: string) => harness.routeNativeElement!.querySelector<HTMLInputElement>(selector)!;
    const enter = (selector: string, value: string, event = 'input') => {
      const control = field(selector);
      control.value = value;
      control.dispatchEvent(new Event(event, { bubbles: true }));
      harness.detectChanges();
    };
    harness.detectChanges();
    field('input[name=grade]').click();
    harness.detectChanges();
    enter('#teaching-stream', 'Biological Science (Bio)', 'change');
    field('input[name=subject][value=Biology]').click();
    field('input[name=medium][value=English]').click();
    enter('#professional-biography', 'Biology lessons');
    field('#professional-biography').form!.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('qualifications');
    expect(field('#facial-photo input[type=file]')).toBeTruthy();
    enter('#current-occupation', 'Tutor');
    enter('#teaching-experience', '0');
    enter('#experience-months', '3');
    const receipt = { stage: 'Draft', nicFrontUploaded: true, nicBackUploaded: true, facialImageUploaded: true };
    get.mockReturnValueOnce(of(receipt));
    field('#current-occupation').form!.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('review-application');
    get.mockReturnValueOnce(of([{ id: 'biology', name: 'Biology' }]));
    post.mockReturnValueOnce(of({ ...receipt, stage: 'Submitted' }));
    const submit = harness.routeNativeElement!.querySelector<HTMLButtonElement>('ur-application-status button.access-primary')!;
    expect(submit.disabled).toBe(false);
    submit.click();
    harness.detectChanges();
    expect(put).toHaveBeenCalledWith('/teachers/me/application', expect.objectContaining({
      currentOccupation: 'Tutor', subjectIds: ['biology'], teachingMedium: 'English', experienceAdditionalMonths: 3,
    }));
    expect(harness.routeNativeElement!.textContent).toContain('Application receipt confirmed by the backend.');
  }
});

it('requires a teaching medium, supports all three checkboxes, and restores the choices without a preferred-language field', async () => {
  sessionStorage.removeItem('ur-guru.tutor-session.v1');
  const setup = () =>
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true } },
        { provide: ApiClient, useValue: { post: vi.fn() } },
      ],
    });
  setup();
  TestBed.inject(SessionService).enterPreview('teacher');
  const tutor = TestBed.inject(TutorDraftService);
  tutor.preferences.set({
    grades: ['Grade 12'],
    stream: 'Biological Science (Bio)',
    medium: '',
    qualification: '',
  });
  tutor.subjects.set(['Biology']);
  tutor.profile.update((value) => ({ ...value, bio: 'Biology teaching.' }));
  let harness = await RouterTestingHarness.create('/teacher/portal?step=teaching-preferences');
  const form =
    harness.routeNativeElement!.querySelector<HTMLTextAreaElement>(
      '#professional-biography',
    )!.form!;
  expect(form.querySelector('#preferred-language')).toBeNull();
  expect(form.querySelector('select[name=medium]')).toBeNull();
  const boxes = Array.from(form.querySelectorAll<HTMLInputElement>('input[name=medium]'));
  expect(boxes.map((box) => box.value)).toEqual(['Tamil', 'English', 'Sinhala']);
  expect(form.checkValidity()).toBe(false);
  for (const box of boxes) {
    box.click();
    harness.detectChanges();
  }
  expect(form.checkValidity()).toBe(true);
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toContain('qualifications');
  expect(tutor.teachingMedia()).toEqual(['Tamil', 'English', 'Sinhala']);
  TestBed.flushEffects();
  TestBed.resetTestingModule();
  setup();
  harness = await RouterTestingHarness.create('/teacher/portal?step=teaching-preferences');
  const restored = Array.from(
    harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('input[name=medium]'),
  );
  expect(restored.every((box) => box.checked)).toBe(true);
  sessionStorage.removeItem('ur-guru.tutor-session.v1');
});

it('waits for a confirmed Teaching save before advancing to Identity', async () => {
  const saved = new Subject<unknown>();
  const post = vi.fn().mockReturnValue(of({ accessToken: 'teacher-test-token',
    user: { id: 'teacher-1', role: 'teacher', email: 'teacher@example.com' } }));
  const get = vi.fn((path: string) => path.includes('/subjects?')
    ? of([{ id: '11111111-1111-1111-1111-111111111111', name: 'Biology' }])
    : of({ stage: 'Incomplete', subjectIds: [], teachingMedium: '', bio: '',
      nicFrontUploaded: false, nicBackUploaded: false, facialImageUploaded: false }));
  const put = vi.fn().mockReturnValue(saved);
  const patch = vi.fn().mockReturnValue(of({}));
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
    { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
    { provide: ApiClient, useValue: { post, get, put, patch } },
  ] });
  const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
  const signIn = harness.routeNativeElement!.querySelector<HTMLFormElement>('form')!;
  const email = signIn.querySelector<HTMLInputElement>('#tutor-email')!;
  const password = signIn.querySelector<HTMLInputElement>('#tutor-password')!;
  email.value = 'teacher@example.com';
  email.dispatchEvent(new Event('input'));
  password.value = 'Valid!Pass123';
  password.dispatchEvent(new Event('input'));
  harness.detectChanges();
  signIn.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toContain('teaching-preferences');

  const form = harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('#professional-biography')!.form!;
  form.querySelector<HTMLInputElement>('input[name=grade]')!.click();
  harness.detectChanges();
  const stream = form.querySelector<HTMLSelectElement>('#teaching-stream')!;
  stream.value = 'Biological Science (Bio)';
  stream.dispatchEvent(new Event('change', { bubbles: true }));
  harness.detectChanges();
  form.querySelector<HTMLInputElement>('input[name=subject][value=Biology]')!.click();
  form.querySelector<HTMLInputElement>('input[name=medium][value=English]')!.click();
  const bio = form.querySelector<HTMLTextAreaElement>('#professional-biography')!;
  bio.value = 'Biology lessons';
  bio.dispatchEvent(new Event('input', { bubbles: true }));
  harness.detectChanges();
  form.requestSubmit();
  harness.detectChanges();
  expect(get).toHaveBeenCalledWith('/teachers/me/application/subjects?streamCode=BIO');
  expect(put).toHaveBeenCalledWith('/teachers/me/application', {
    teachingMedium: 'English', subjectIds: ['11111111-1111-1111-1111-111111111111'],
  });
  expect(TestBed.inject(Router).url).toContain('teaching-preferences');
  expect(patch).not.toHaveBeenCalled();
  saved.next({ subjectIds: ['11111111-1111-1111-1111-111111111111'], teachingMedium: 'English' });
  saved.complete();
  await harness.fixture.whenStable();
  expect(patch).toHaveBeenCalledWith('/teachers/me/profile', { bio: 'Biology lessons' });
  expect(TestBed.inject(Router).url).toContain('qualifications');
});

it('shows accurate Step 4 error messages for 404, 401, unavailable subject, and network failure while preserving values', async () => {
  const get = vi
    .fn()
    .mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    )
    .mockReturnValueOnce(
      of([]),
    )
    .mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    )
    .mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { get, put: vi.fn(), patch: vi.fn(), post: vi.fn() } },
    ],
  });
  TestBed.inject(SessionService).acceptBackendSession({
    role: 'teacher',
    accessToken: 'teacher-token',
    identity: { id: 'teacher-1', email: 'teacher@example.com' },
  });
  TestBed.inject(TutorDraftService).registration.update((r) => ({ ...r, email: 'teacher@example.com' }));

  const harness = await RouterTestingHarness.create('/teacher/portal?step=teaching-preferences');
  const form = harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('#professional-biography')!.form!;
  form.querySelector<HTMLInputElement>('input[name=grade]')!.click();
  harness.detectChanges();
  const stream = form.querySelector<HTMLSelectElement>('#teaching-stream')!;
  stream.value = 'Physical Science (Maths)';
  stream.dispatchEvent(new Event('change', { bubbles: true }));
  harness.detectChanges();
  form.querySelector<HTMLInputElement>('input[name=subject][value="Combined Mathematics"]')!.click();
  form.querySelector<HTMLInputElement>('input[name=medium][value=Tamil]')!.click();
  const bio = form.querySelector<HTMLTextAreaElement>('#professional-biography')!;
  bio.value = 'Maths lessons';
  bio.dispatchEvent(new Event('input', { bubbles: true }));
  harness.detectChanges();

  const submitAndReadAlert = async () => {
    form.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement!.querySelector('[role=alert]')?.textContent ?? '';
  };

  expect(await submitAndReadAlert()).toContain('unavailable on the running API');
  expect(await submitAndReadAlert()).toContain('A selected subject is unavailable.');
  expect(await submitAndReadAlert()).toContain('session expired');
  expect(await submitAndReadAlert()).toContain('Could not reach the server');
  expect(TestBed.inject(Router).url).toContain('teaching-preferences');
  expect(TestBed.inject(TutorDraftService).subjects()).toEqual(['Combined Mathematics']);
  expect(TestBed.inject(TutorDraftService).profile().bio).toBe('Maths lessons');
});

it('production OTP waits for backend proof and rejects direct navigation using persisted draft proof', async () => {
  const response = new Subject<unknown>(),
    post = vi.fn().mockReturnValue(response);
  const get = vi.fn().mockReturnValue(of({ stage: 'Incomplete', subjectIds: [],
    teachingMedium: '', nicFrontUploaded: false, nicBackUploaded: false, facialImageUploaded: false }));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: true } },
      { provide: ApiClient, useValue: { post, get } },
    ],
  });
  const draft = TestBed.inject(TutorDraftService);
  draft.registration.update((value) => ({ ...value, email: 'teacher@example.com' }));
  draft.verifiedEmail.set('teacher@example.com');
  const harness = await RouterTestingHarness.create('/teacher/portal?step=personal-information');
  await harness.fixture.whenStable();
  expect(harness.routeNativeElement!.querySelector('#full-name')).toBeNull();
  expect(TestBed.inject(Router).url).toContain('teaching-preferences');
  await harness.navigateByUrl('/teacher/portal?step=verify-otp');
  const input = harness.routeNativeElement!.querySelector<HTMLInputElement>('#verification-code')!;
  input.value = '123456';
  input.dispatchEvent(new Event('input'));
  harness.detectChanges();
  input.form!.requestSubmit();
  input.form!.requestSubmit();
  harness.detectChanges();
  expect(post).toHaveBeenCalledTimes(1);
  expect(TestBed.inject(Router).url).toContain('verify-otp');
  expect(TestBed.inject(TeacherAuthService).isEmailVerified()).toBe(false);
  response.next({ verified: true });
  response.complete();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toContain('step=sign-in&resume=registration');

  post.mockReturnValue(of({ accessToken: 'teacher-test-token', user: {
    id: 'teacher-1', role: 'teacher', email: 'teacher@example.com',
  } }));
  const password = harness.routeNativeElement!.querySelector<HTMLInputElement>('#tutor-password')!;
  password.value = 'Example!42';
  password.dispatchEvent(new Event('input'));
  harness.detectChanges();
  password.form!.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toContain('teaching-preferences');
});

it.each([false, 'missing', 401, 410, 503])(
  'does not advance production OTP for failed confirmation %s',
  async (result) => {
    const post = vi
      .fn()
      .mockReturnValue(
        typeof result === 'number'
          ? throwError(() => new HttpErrorResponse({ status: result }))
          : of(result === 'missing' ? {} : result === null ? null : { verified: result }),
      );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
        { provide: ApiClient, useValue: { post } },
      ],
    });
    TestBed.inject(TutorDraftService).registration.update((value) => ({
      ...value,
      email: 'teacher@example.com',
    }));
    const harness = await RouterTestingHarness.create('/teacher/portal?step=verify-otp');
    const input =
      harness.routeNativeElement!.querySelector<HTMLInputElement>('#verification-code')!;
    input.value = '123456';
    input.dispatchEvent(new Event('input'));
    harness.detectChanges();
    input.form!.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('verify-otp');
    expect(harness.routeNativeElement!.querySelector('[role=alert]')?.textContent).toBeTruthy();
    expect(TestBed.inject(TeacherAuthService).isEmailVerified()).toBe(false);
  },
);

it('denies private document selection and preview on direct unauthenticated production routes', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: true } },
      { provide: ApiClient, useValue: { post: vi.fn() } },
    ],
  });
  const draft = TestBed.inject(TutorDraftService);
  draft.registration.update((value) => ({ ...value, email: 'teacher@example.com' }));
  draft.verifiedEmail.set('teacher@example.com');
  const harness = await RouterTestingHarness.create('/teacher/portal?step=submitted-documents');
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(
    (
      harness.routeDebugElement!.componentInstance as unknown as {
        documentTypes: readonly string[];
      }
    ).documentTypes,
  ).toEqual(['NIC Front', 'NIC Back', 'Facial Photograph']);
  expect(harness.routeNativeElement!.querySelectorAll('ur-identity-document')).toHaveLength(3);
  expect(harness.routeNativeElement!.querySelector('input[type=file]')).toBeNull();
  expect(harness.routeNativeElement!.textContent).toContain(
    'Verify your current registration email',
  );
  expect(harness.routeNativeElement!.textContent).not.toContain(
    'Enable synthetic document preview',
  );
  expect(harness.routeNativeElement!.querySelector('iframe')).toBeNull();
  await harness.navigateByUrl('/teacher/portal?step=resubmit-documents');
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(harness.routeNativeElement!.querySelector('input[type=file]')).toBeNull();
  expect(draft.identity.uploadAvailable).toBe(false);
});

it('resumes a returning verified teacher directly at Teaching when teaching is incomplete', async () => {
  const post = vi.fn().mockReturnValue(
    of({
      accessToken: 'teacher-resume-token',
      user: { id: 'teacher-42', role: 'teacher', email: 'verified@example.com' },
    }),
  );
  const get = vi.fn().mockReturnValue(
    of({
      stage: 'Incomplete',
      currentOccupation: '',
      experienceYears: 0,
      experienceAdditionalMonths: 0,
      subjectIds: [],
      subjectNames: [],
      teachingMedium: '',
      fullName: 'Nimal Perera',
      email: 'verified@example.com',
      contactNumber: '0771234567',
      districtCity: 'Colombo',
      nicFrontUploaded: false,
      nicBackUploaded: false,
      facialImageUploaded: false,
      nicCheckStatus: 'Matched',
    }),
  );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { post, get } },
    ],
  });

  const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
  const form = harness.routeNativeElement!.querySelector<HTMLFormElement>('form')!;
  const email = form.querySelector<HTMLInputElement>('#tutor-email')!;
  const password = form.querySelector<HTMLInputElement>('#tutor-password')!;
  email.value = 'verified@example.com';
  email.dispatchEvent(new Event('input'));
  password.value = 'Valid!Pass123';
  password.dispatchEvent(new Event('input'));
  harness.detectChanges();
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();

  expect(post).toHaveBeenCalledWith('/auth/login', {
    email: 'verified@example.com',
    password: 'Valid!Pass123',
  });
  expect(post).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith('/teachers/me/application');
  expect(TestBed.inject(Router).url).toContain('step=teaching-preferences');
  expect(
    harness.routeNativeElement!.querySelector('li[aria-current="step"]')?.textContent,
  ).toContain('Teaching');
});

it('restores saved teaching answers and resumes at Qualifications when Teaching is complete', async () => {
  const post = vi.fn().mockReturnValue(
    of({
      accessToken: 'teacher-resume-token',
      user: { id: 'teacher-43', role: 'teacher', email: 'saved@example.com' },
    }),
  );
  const get = vi.fn().mockReturnValue(
    of({
      stage: 'Draft',
      currentOccupation: '',
      experienceYears: 0,
      experienceAdditionalMonths: 0,
      subjectIds: ['11111111-1111-1111-1111-111111111111'],
      subjectNames: ['Physics'],
      streamCode: 'MATHS',
      teachingGrades: [12],
      teachingMedium: 'English',
      bio: 'Experienced Physics tutor',
      fullName: 'Kamal Silva',
      email: 'saved@example.com',
      contactNumber: '0779876543',
      districtCity: 'Kandy',
      nicFrontUploaded: false,
      nicBackUploaded: false,
      facialImageUploaded: false,
      nicCheckStatus: 'Matched',
    }),
  );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { post, get } },
    ],
  });

  const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
  const form = harness.routeNativeElement!.querySelector<HTMLFormElement>('form')!;
  const email = form.querySelector<HTMLInputElement>('#tutor-email')!;
  const password = form.querySelector<HTMLInputElement>('#tutor-password')!;
  email.value = 'saved@example.com';
  email.dispatchEvent(new Event('input'));
  password.value = 'Valid!Pass123';
  password.dispatchEvent(new Event('input'));
  harness.detectChanges();
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();

  expect(TestBed.inject(Router).url).toContain('step=qualifications');
  const draft = TestBed.inject(TutorDraftService);
  expect(draft.preferences().stream).toBe('Physical Science (Maths)');
  expect(draft.preferences().grades).toEqual(['Grade 12']);
  expect(draft.subjects()).toEqual(['Physics']);
  expect(draft.teachingMedia()).toEqual(['English']);
  expect(draft.profile().bio).toBe('Experienced Physics tutor');
});

it('keeps an unverified teacher on sign-in when backend rejects login', async () => {
  const post = vi
    .fn()
    .mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
  const get = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { post, get } },
    ],
  });

  const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
  const form = harness.routeNativeElement!.querySelector<HTMLFormElement>('form')!;
  const email = form.querySelector<HTMLInputElement>('#tutor-email')!;
  const password = form.querySelector<HTMLInputElement>('#tutor-password')!;
  email.value = 'unverified@example.com';
  email.dispatchEvent(new Event('input'));
  password.value = 'Valid!Pass123';
  password.dispatchEvent(new Event('input'));
  harness.detectChanges();
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();

  expect(get).not.toHaveBeenCalled();
  expect(TestBed.inject(Router).url).toContain('step=sign-in');
  expect(harness.routeNativeElement!.querySelector('[role=alert]')?.textContent).toBeTruthy();
  expect(TestBed.inject(TeacherAuthService).isEmailVerified()).toBe(false);
});

it('keeps Teaching active on refresh when session is restored', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' } },
      { provide: TEACHER_SESSION_PORT, useExisting: TeacherSessionHttpPort },
    ],
  });
  const session = TestBed.inject(SessionService);
  const http = TestBed.inject(HttpTestingController);
  const restoring = session.initialize();
  const harness = await RouterTestingHarness.create('/teacher/portal?step=teaching-preferences');
  http.expectOne('/api/v1/auth/refresh').flush({
    accessToken: 'teacher-restored-token',
    user: { id: 'teacher-44', email: 'restored@example.com', role: 'teacher' },
  });
  await restoring;
  await harness.fixture.whenStable();
  harness.detectChanges();

  expect(TestBed.inject(Router).url).toContain('step=teaching-preferences');
  expect(harness.routeNativeElement!.querySelector('#professional-biography')).toBeTruthy();
  http.verify();
});

it('overrides returnStep=qualifications to Teaching when Teaching is incomplete on backend', async () => {
  const post = vi.fn().mockReturnValue(
    of({
      accessToken: 'teacher-resume-token',
      user: { id: 'teacher-45', role: 'teacher', email: 'otp-only@example.com' },
    }),
  );
  const get = vi.fn().mockReturnValue(
    of({
      stage: 'Incomplete',
      currentOccupation: '',
      experienceYears: 0,
      experienceAdditionalMonths: 0,
      subjectIds: [],
      teachingMedium: '',
      nicFrontUploaded: false,
      nicBackUploaded: false,
      facialImageUploaded: false,
      nicCheckStatus: 'Matched',
    }),
  );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { post, get } },
    ],
  });

  const harness = await RouterTestingHarness.create(
    '/teacher/portal?step=sign-in&resume=registration&returnStep=qualifications',
  );
  const form = harness.routeNativeElement!.querySelector<HTMLFormElement>('form')!;
  const email = form.querySelector<HTMLInputElement>('#tutor-email')!;
  const password = form.querySelector<HTMLInputElement>('#tutor-password')!;
  email.value = 'otp-only@example.com';
  email.dispatchEvent(new Event('input'));
  password.value = 'Valid!Pass123';
  password.dispatchEvent(new Event('input'));
  harness.detectChanges();
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();

  expect(TestBed.inject(Router).url).toContain('step=teaching-preferences');
});

it('resumes at Review when Identity is complete and at Status when Submitted', async () => {
  const post = vi.fn().mockReturnValue(
    of({
      accessToken: 'teacher-resume-token',
      user: { id: 'teacher-46', role: 'teacher', email: 'complete@example.com' },
    }),
  );
  const get = vi
    .fn()
    .mockReturnValueOnce(
      of({
        stage: 'Draft',
        currentOccupation: 'Lecturer',
        experienceYears: 3,
        experienceAdditionalMonths: 0,
        subjectIds: ['11111111-1111-1111-1111-111111111111'],
        subjectNames: ['Physics'],
        streamCode: 'MATHS',
        teachingMedium: 'English',
        bio: 'Experienced Physics tutor',
        nicFrontUploaded: true,
        nicBackUploaded: true,
        facialImageUploaded: true,
        nicCheckStatus: 'Matched',
      }),
    )
    .mockReturnValueOnce(
      of({
        stage: 'Submitted',
        currentOccupation: 'Lecturer',
        experienceYears: 3,
        experienceAdditionalMonths: 0,
        subjectIds: ['11111111-1111-1111-1111-111111111111'],
        teachingMedium: 'English',
        nicFrontUploaded: true,
        nicBackUploaded: true,
        facialImageUploaded: true,
        nicCheckStatus: 'Matched',
        submittedAtUtc: '2026-12-08T00:00:00Z',
      }),
    );
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { post, get } },
    ],
  });

  const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
  const submit = async () => {
    const form = harness.routeNativeElement!.querySelector<HTMLFormElement>('form')!;
    const email = form.querySelector<HTMLInputElement>('#tutor-email')!;
    const password = form.querySelector<HTMLInputElement>('#tutor-password')!;
    email.value = 'complete@example.com';
    email.dispatchEvent(new Event('input'));
    password.value = 'Valid!Pass123';
    password.dispatchEvent(new Event('input'));
    harness.detectChanges();
    form.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
  };

  await submit();
  expect(TestBed.inject(Router).url).toContain('step=review-application');

  await harness.navigateByUrl('/teacher/portal?step=sign-in');
  await submit();
  expect(TestBed.inject(Router).url).toContain('step=verification-status');
});

it('blocks direct URL access to Teaching without authentication', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: false } },
      { provide: ApiClient, useValue: { post: vi.fn() } },
    ],
  });

  const harness = await RouterTestingHarness.create('/teacher/portal?step=teaching-preferences');
  await harness.fixture.whenStable();
  harness.detectChanges();

  expect(harness.routeNativeElement!.querySelector('input[name=subject]')).toBeNull();
  expect(harness.routeNativeElement!.textContent).toContain('Sign in to continue from this step.');
});
