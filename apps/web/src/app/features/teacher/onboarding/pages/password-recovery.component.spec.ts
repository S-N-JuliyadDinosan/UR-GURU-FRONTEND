import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Location } from '@angular/common';
import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { ApiClient } from '@ur/api/http/api-client.service';
import { routes } from '../../../../app.routes';
import {
  TeacherAuthService,
  TEACHER_RECOVERY_CONTRACT,
  recoveryConfirmation,
} from '../../teacher-auth.service';
import { PasswordRecoveryComponent } from './password-recovery.component';
import { tutorTranslations } from '../../tutor-translations';

function setup(approved = true, post = vi.fn().mockReturnValue(of({ success: true }))) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      {
        provide: APP_SETTINGS,
        useValue: { production: true, previewEnabled: false, apiBaseUrl: '/api/v1' },
      },
      { provide: ApiClient, useValue: { post } },
      { provide: TEACHER_RECOVERY_CONTRACT, useValue: approved ? { confirmed: true } : null },
    ],
  });
  return post;
}
const password = 'Example!42';
const resetRequest = { token: 'test-only-opaque-token', newPassword: password };

describe('Teacher AUTH04 recovery', () => {
  it('opens recovery unauthenticated from sign in and returns to sign in', async () => {
    setup(false);
    const harness = await RouterTestingHarness.create('/teacher/portal?step=sign-in');
    const link = harness.routeNativeElement!.querySelector<HTMLAnchorElement>(
      'a[href="/teacher/forgot-password"]',
    )!;
    expect(link).toBeTruthy();
    link.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain(
      'Forgot Password',
    );
    expect(harness.routeNativeElement!.textContent).toContain('currently unavailable');
    expect(
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled,
    ).toBe(true);
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a.cancel-link')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toContain('step=sign-in');
  });
  it.each(['', 'bad', 'a@', 'a b@example.com'])(
    'rejects invalid email %s without HTTP',
    (email) => {
      const post = setup();
      const auth = TestBed.inject(TeacherAuthService);
      auth.requestPasswordReset({ email }).subscribe();
      expect(post).not.toHaveBeenCalled();
    },
  );
  it('trims valid email, blocks duplicate requests, and gives generic confirmation', () => {
    const pending = new Subject<{ success: boolean }>(),
      post = setup(true, vi.fn().mockReturnValue(pending));
    const auth = TestBed.inject(TeacherAuthService);
    auth.requestPasswordReset({ email: ' tutor@example.com ' }).subscribe();
    auth.requestPasswordReset({ email: 'tutor@example.com' }).subscribe();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'tutor@example.com' });
    expect(auth.recoveryBusy()).toBe(true);
    pending.next({ success: true });
    pending.complete();
    expect(auth.recoveryMessage()).toBe(recoveryConfirmation);
    expect(auth.recoveryBusy()).toBe(false);
  });
  it.each([400, 404, 409, 422, 0, 503])(
    'does not expose backend account details on HTTP %s',
    (status) => {
      setup(
        true,
        vi
          .fn()
          .mockReturnValue(
            throwError(
              () =>
                new HttpErrorResponse({ status, error: { message: 'Teacher account not found' } }),
            ),
          ),
      );
      const auth = TestBed.inject(TeacherAuthService);
      auth.requestPasswordReset({ email: 'tutor@example.com' }).subscribe({ error: () => {} });
      expect(auth.recoveryMessage()).toBeNull();
      expect(auth.recoveryError()).toBeTruthy();
      expect(auth.recoveryError()).not.toContain('account not found');
      expect(auth.recoveryBusy()).toBe(false);
    },
  );
  it('honors backend rate limit without inventing retry durations', () => {
    const post = setup(
      true,
      vi.fn().mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 429,
              headers: new HttpHeaders({ 'Retry-After': '60' }),
            }),
        ),
      ),
    );
    const auth = TestBed.inject(TeacherAuthService);
    auth.requestPasswordReset({ email: 'tutor@example.com' }).subscribe({ error: () => {} });
    auth.requestPasswordReset({ email: 'tutor@example.com' }).subscribe();
    expect(post).toHaveBeenCalledTimes(1);
    expect(auth.recoveryError()).toContain('Too many');
  });
  it('makes no recovery HTTP calls when contracts are unavailable', () => {
    const post = setup(false),
      auth = TestBed.inject(TeacherAuthService);
    auth.requestPasswordReset({ email: 'tutor@example.com' }).subscribe();
    auth.resetPassword(resetRequest).subscribe();
    expect(post).not.toHaveBeenCalled();
    expect(auth.recoveryError()).toContain('unavailable');
  });
  it.each(['', '?token=', '?token=%20', '?token=one&token=two', '?token=%00bad'])(
    'rejects absent or unsafe token %s',
    async (query) => {
      const post = setup();
      const harness = await RouterTestingHarness.create('/teacher/reset-password' + query);
      const component = harness.routeDebugElement!.componentInstance as PasswordRecoveryComponent;
      expect(component.invalidLink()).toBe(true);
      expect(post).not.toHaveBeenCalled();
      expect(harness.routeNativeElement!.textContent).toContain('Request a new link');
    },
  );
  it('extracts opaque token, removes query from address, validates passwords and toggles both fields', async () => {
    setup();
    const harness = await RouterTestingHarness.create(
      '/teacher/reset-password?token=test-only-token&email=tutor%40example.com',
    );
    const component = harness.routeDebugElement!.componentInstance as PasswordRecoveryComponent;
    expect(component.invalidLink()).toBe(false);
    expect(TestBed.inject(Location).path()).toBe('/teacher/reset-password');
    expect(component.canSubmit()).toBe(false);
    component.password.set('short');
    component.confirmation.set('short');
    expect(component.canSubmit()).toBe(false);
    component.password.set(password);
    component.confirmation.set('mismatch');
    expect(component.canSubmit()).toBe(false);
    component.confirmation.set(password);
    harness.detectChanges();
    expect(component.canSubmit()).toBe(true);
    const fields = harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('input');
    const toggles =
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button.password-toggle');
    toggles[0].click();
    toggles[1].click();
    harness.detectChanges();
    expect(fields[1].type).toBe('text');
    expect(fields[2].type).toBe('text');
  });
  it.each([400, 401, 409, 410, 422, 0, 503])(
    'rejects invalid/expired/used token or failure HTTP %s',
    (status) => {
      setup(
        true,
        vi
          .fn()
          .mockReturnValue(
            throwError(
              () => new HttpErrorResponse({ status, error: { message: 'sensitive-token' } }),
            ),
          ),
      );
      const auth = TestBed.inject(TeacherAuthService);
      auth.resetPassword(resetRequest).subscribe({ error: () => {} });
      expect(auth.passwordResetComplete()).toBe(false);
      expect(auth.recoveryError()).not.toContain('sensitive-token');
    },
  );
  it.each([null, {}, { success: false }, { success: 'true' }])(
    'rejects unconfirmed reset response %j',
    (response) => {
      setup(true, vi.fn().mockReturnValue(of(response)));
      const auth = TestBed.inject(TeacherAuthService);
      auth.resetPassword(resetRequest).subscribe({ error: () => {} });
      expect(auth.passwordResetComplete()).toBe(false);
    },
  );
  it('resets only after explicit confirmation, clears secrets/session and returns to sign in without authenticating', async () => {
    const pending = new Subject<{ success: boolean }>(),
      post = setup(true, vi.fn().mockReturnValue(pending));
    const session = TestBed.inject(SessionService),
      clear = vi.spyOn(session, 'clear'),
      login = vi.spyOn(session, 'acceptBackendSession');
    const harness = await RouterTestingHarness.create(
      '/teacher/reset-password?token=test-only-opaque-token&email=tutor%40example.com',
    );
    const component = harness.routeDebugElement!.componentInstance as PasswordRecoveryComponent;
    component.password.set(password);
    component.confirmation.set(password);
    harness.detectChanges();
    const form = harness.routeNativeElement!.querySelector('form')!;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/auth/reset-password', { email: 'tutor@example.com', ...resetRequest });
    expect(TestBed.inject(Router).url).toContain('reset-password');
    pending.next({ success: true });
    pending.complete();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(component.password()).toBe('');
    expect(component.confirmation()).toBe('');
    expect(clear).toHaveBeenCalledTimes(1);
    expect(login).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toContain('step=sign-in');
    expect(harness.routeNativeElement!.textContent).toContain('Your password has been reset');
    expect(session.current()).toBeNull();
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain(
      'test-only-opaque-token',
    );
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain(password);
  });
  it('provides Tamil and Sinhala recovery messages', () => {
    for (const key of [
      'Forgot Password',
      'Reset Password',
      'Send Reset Link',
      recoveryConfirmation,
    ]) {
      expect(tutorTranslations[key][0]).toBeTruthy();
      expect(tutorTranslations[key][1]).toBeTruthy();
    }
  });
  it('keeps the signed-in teacher workspace protected', async () => {
    setup(false);
    await RouterTestingHarness.create('/teacher/dashboard');
    expect(TestBed.inject(Router).url).toBe('/teacher/portal?step=sign-in');
  });
  it.each(['', 'short', 'lowercase1!', 'UPPERCASE1!', 'NoSymbol123', 'NoNumber!!'])(
    'rejects invalid reset password %s without HTTP',
    (newPassword) => {
      const post = setup();
      TestBed.inject(TeacherAuthService)
        .resetPassword({ ...resetRequest, newPassword })
        .subscribe();
      expect(post).not.toHaveBeenCalled();
    },
  );
  it.each([{}, null, { success: false }])(
    'does not claim recovery request success for %j',
    (response) => {
      setup(true, vi.fn().mockReturnValue(of(response)));
      const auth = TestBed.inject(TeacherAuthService);
      auth.requestPasswordReset({ email: 'tutor@example.com' }).subscribe({ error: () => {} });
      expect(auth.recoveryMessage()).toBeNull();
      expect(auth.recoveryError()).toBeTruthy();
    },
  );
});
