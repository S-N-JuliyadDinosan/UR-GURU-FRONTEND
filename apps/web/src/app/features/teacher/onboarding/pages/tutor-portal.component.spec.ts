import { TutorDraftService } from '../../tutor-draft.service';
import { teachingStreams } from '../../teaching-streams';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { ApiClient } from '@ur/api/http/api-client.service';
import { expect, it, describe, vi } from 'vitest';
import { of } from 'rxjs';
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
        { provide: ApiClient, useValue: { post: vi.fn().mockReturnValue(of({})) } },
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
    await harness.navigateByUrl(base + 'verify-otp');
    enter('verification-code', '12345');
    field('verification-code').form!.requestSubmit();
    expect(TestBed.inject(Router).url).toContain('verify-otp');
    enter('verification-code', '123456');
    field('verification-code').form!.requestSubmit();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('personal-information');
    expect(field('full-name').form!.checkValidity()).toBe(false);
    expect(field('supporting-certificate').required).toBe(true);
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
it('continues local registration without posting sample credentials', async () => {
  const post = vi.fn();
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
  fill('#new-password', 'Example!42');
  fill('#confirm-password', 'Example!42');
  form.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked = true;
  form.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toContain('verify-contact');
  expect(post).not.toHaveBeenCalled();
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
