import { teachingStreams } from '../../teaching-streams';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { expect, it } from 'vitest';
import { TutorPortalComponent } from './tutor-portal.component';

it('checks password confirmation and OTP length and retains editable application fields', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
    { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true } },
  ] });
  expect(teachingStreams).toHaveLength(2);
  const base = '/teacher/portal?step=';
  const harness = await RouterTestingHarness.create(base + 'register');
  const field = (id: string) => harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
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
