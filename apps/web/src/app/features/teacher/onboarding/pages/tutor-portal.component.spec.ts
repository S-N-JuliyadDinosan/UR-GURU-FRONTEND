import { TutorDraftService } from '../../tutor-draft.service';
import { teachingStreams } from '../../teaching-streams';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { ApiClient } from '@ur/api/http/api-client.service';
import { expect, it, describe, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { TeacherAuthService } from '../../teacher-auth.service';
import { TutorPortalComponent } from './tutor-portal.component';

describe('TutorPortalComponent', () => {
  it('opens the tutor welcome screen, follows the existing-account link, validates email/password, toggles password visibility, and enables sign-in only when valid', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
        },
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})), postResponse: vi.fn().mockReturnValue(of(new HttpResponse({ status: 204 }))) } },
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

  it('prevents preview bypass button in production mode', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
        {
          provide: APP_SETTINGS,
          useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
        },
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})), postResponse: vi.fn().mockReturnValue(of(new HttpResponse({ status: 204 }))) } },
      ],
    });

    const harness = await RouterTestingHarness.create('/teacher/portal');
    await harness.navigateByUrl('/teacher/portal?step=sign-in');
    const demoButton = Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Open demo workspace'),
    );
    expect(demoButton).toBeUndefined();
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
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})), postResponse: vi.fn().mockReturnValue(of(new HttpResponse({ status: 204 }))) } },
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
    await harness.navigateByUrl(base + 'verify-otp');
    expect(harness.routeNativeElement!.textContent).toContain(
      'Check your inbox for the verification code.',
    );
    expect(harness.routeNativeElement!.textContent).not.toContain(
      'Session restoration is unavailable.',
    );
    enter('verification-code', '12345');
    field('verification-code').form!.requestSubmit();
    expect(TestBed.inject(Router).url).toContain('verify-otp');
    TestBed.inject(TutorDraftService).registration.update((value) => ({
      ...value,
      email: 'teacher@example.com',
    }));
    const api = TestBed.inject(ApiClient);
    vi.mocked(api.postResponse).mockReturnValue(of(new HttpResponse({ status: 204 })));
    harness.detectChanges();
    enter('verification-code', '123456');
    field('verification-code').form!.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('personal-information');
    expect(field('full-name').form!.checkValidity()).toBe(false);
    // Mandatory evidence policy is unconfirmed; local preview must not invent it.
    expect(field('supporting-certificate').querySelector<HTMLInputElement>('input')?.required).toBe(
      false,
    );
    enter('full-name', 'Sample Tutor');
    await harness.navigateByUrl(base + 'teaching-preferences');
    expect(field('professional-biography').form!.checkValidity()).toBe(false);
    enter('professional-biography', 'Teaching experience');
    await harness.navigateByUrl(base + 'qualifications');
    enter('institution', 'Sample University');
    await harness.navigateByUrl(base + 'review-application');
    await harness.navigateByUrl(base + 'personal-information');
    expect(field('full-name').value).toBe('Sample Tutor');
    expect(field('professional-biography').value).toBe('Teaching experience');
    expect(field('institution').value).toBe('Sample University');
  });
});
it('submits the backend teacher contract before opening verification', async () => {
  const post = vi.fn().mockReturnValue(of({ nicCheckStatus: 'Matched' }));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true } },
      { provide: ApiClient, useValue: { post } },
    ],
  });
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
  fill('#registration-date-of-birth', '1990-05-03');
  fill('#registration-nic-number', '901234567V');
  fill('#registration-district', 'Colombo');
  fill('#new-password', 'Example!42');
  fill('#confirm-password', 'Example!42');
  form.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked = true;
  form.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toContain('verify-contact');
  expect(post).toHaveBeenCalledWith('/auth/register/teacher', {
    email: 'demo@example.com',
    password: 'Example!42',
    fullName: 'Demo Tutor',
    nicNumber: '901234567V',
    headline: null,
    dateOfBirth: '1990-05-03',
    contactNumber: '0771234567',
    districtCity: 'Colombo',
  });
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

it('production OTP waits for backend proof and rejects direct navigation using persisted draft proof', async () => {
  const response = new Subject<unknown>(),
    postResponse = vi.fn().mockReturnValue(response);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
      { provide: APP_SETTINGS, useValue: { production: true, previewEnabled: true } },
      { provide: ApiClient, useValue: { postResponse } },
    ],
  });
  const draft = TestBed.inject(TutorDraftService);
  draft.registration.update((value) => ({ ...value, email: 'teacher@example.com' }));
  draft.verifiedEmail.set('teacher@example.com');
  const harness = await RouterTestingHarness.create('/teacher/portal?step=personal-information');
  expect(harness.routeNativeElement!.querySelector('#full-name')).toBeNull();
  await harness.navigateByUrl('/teacher/portal?step=verify-otp');
  const input = harness.routeNativeElement!.querySelector<HTMLInputElement>('#verification-code')!;
  input.value = '123456';
  input.dispatchEvent(new Event('input'));
  harness.detectChanges();
  input.form!.requestSubmit();
  input.form!.requestSubmit();
  harness.detectChanges();
  expect(postResponse).toHaveBeenCalledTimes(1);
  expect(TestBed.inject(Router).url).toContain('verify-otp');
  expect(TestBed.inject(TeacherAuthService).isEmailVerified()).toBe(false);
  response.next(new HttpResponse({ status: 204 }));
  response.complete();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toContain('personal-information');
});

it.each([false, null, 'missing', 401, 410, 503])(
  'does not advance production OTP for failed confirmation %s',
  async (result) => {
    const postResponse = vi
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
        { provide: ApiClient, useValue: { postResponse } },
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
  ).toEqual(['Qualification Certificate', 'NIC Front', 'NIC Back']);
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
