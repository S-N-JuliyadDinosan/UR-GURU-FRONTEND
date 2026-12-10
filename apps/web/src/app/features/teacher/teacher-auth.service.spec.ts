import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import { expect, it, describe, vi, beforeEach } from 'vitest';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { TeacherAuthService } from './teacher-auth.service';

describe('TeacherAuthService', () => {
  const mockApiClient = {
    post: vi.fn(),
  };

  const mockSessionService = {
    acceptBackendSession: vi.fn(),
    enterPreview: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        TeacherAuthService,
        { provide: ApiClient, useValue: mockApiClient },
        { provide: SessionService, useValue: mockSessionService },
        {
          provide: APP_SETTINGS,
          useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
        },
      ],
    });
    return TestBed.inject(TeacherAuthService);
  };

  it('accepts login for valid teacher credentials and stores backend session', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(
      of({
        accessToken: 'valid-jwt-token',
        user: { id: 'u1', email: 'teacher@example.com', role: 'teacher' },
      }),
    );

    let result: unknown;
    service.login({ email: 'teacher@example.com', password: 'Password!123' }).subscribe((res) => {
      result = res;
    });

    expect(result).toBeTruthy();
    expect(mockSessionService.acceptBackendSession).toHaveBeenCalledWith({
      role: 'teacher',
      accessToken: 'valid-jwt-token',
      identity: { id: 'u1', email: 'teacher@example.com' },
    });
    expect(service.isAuthenticating()).toBe(false);
    expect(service.authError()).toBeNull();
  });

  it('rejects login when user role is not teacher', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(
      of({
        accessToken: 'token-student',
        user: { id: 's1', email: 'student@example.com', role: 'student' },
      }),
    );

    let error: Error | undefined;
    service.login({ email: 'student@example.com', password: 'Password!123' }).subscribe({
      error: (err) => {
        error = err;
      },
    });

    expect(error?.message).toContain('Unauthorized role: This portal is reserved for teachers');
    expect(service.authError()).toContain('Unauthorized role');
    expect(mockSessionService.acceptBackendSession).not.toHaveBeenCalled();
  });

  it('handles 401 invalid credentials error', () => {
    const service = setup();
    const error401 = new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' });
    mockApiClient.post.mockReturnValue(throwError(() => error401));

    let error: Error | undefined;
    service.login({ email: 'wrong@example.com', password: 'WrongPassword' }).subscribe({
      error: (err) => {
        error = err;
      },
    });

    expect(error).toBeTruthy();
    expect(service.authError()).toContain('Invalid email or password');
    expect(service.isAuthenticating()).toBe(false);
  });

  it('handles backend unavailable (status 0 and 500) gracefully without fake success', () => {
    const service = setup();
    const error0 = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });
    mockApiClient.post.mockReturnValue(throwError(() => error0));

    service.login({ email: 'teacher@example.com', password: 'Password!123' }).subscribe({
      error: () => {},
    });

    expect(service.authError()).toContain('unreachable');

    const error500 = new HttpErrorResponse({ status: 500, statusText: 'Internal Server Error' });
    mockApiClient.post.mockReturnValue(throwError(() => error500));

    service.login({ email: 'teacher@example.com', password: 'Password!123' }).subscribe({
      error: () => {},
    });

    expect(service.authError()).toContain('backend service is currently unavailable');
  });

  it('handles registration API failure with honest error state', () => {
    const service = setup();
    const error409 = new HttpErrorResponse({ status: 409, statusText: 'Conflict' });
    mockApiClient.post.mockReturnValue(throwError(() => error409));

    service
      .registerTeacher({
        email: 'existing@example.com',
        password: 'Password!123',
        fullName: 'Jane Doe',
        nicNumber: '199512304567',
        headline: 'A/L Physics Tutor',
        dateOfBirth: '1995-05-03',
        contactNumber: '0771234567',
        districtCity: 'Colombo',
      })
      .subscribe({
        error: () => {},
      });

    expect(service.registerError()).toContain('already exists');
    expect(service.isRegistering()).toBe(false);
  });
  const request = { email: 'teacher@example.com', code: '123456', type: 'email' as const };
  it.each(['', '12345', 'abcdef', '1234567'])('rejects invalid code %s without HTTP', (code) => {
    const service = setup();
    service.verifyContact({ ...request, code }).subscribe();
    expect(mockApiClient.post).not.toHaveBeenCalled();
    expect(service.isEmailVerified()).toBe(false);
  });
  it.each([
    {},
    false,
    { verified: false },
    { verified: 'true' },
    { verified: true, success: false },
    { verified: true, success: null },
    { verified: true, success: 'true' },
  ])('rejects unconfirmed response %j', (response) => {
    const service = setup();
    mockApiClient.post.mockReturnValue(of(response));
    service.verifyContact(request).subscribe({ error: () => {} });
    expect(service.isEmailVerified()).toBe(false);
    expect(service.otpError()).toBeTruthy();
    expect(service.isVerifyingOtp()).toBe(false);
  });
  it('requires explicit success, associates proof with email and resets on logout', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(of({ verified: true }));
    service.verifyContact(request).subscribe();
    expect(service.isVerifiedFor(request.email)).toBe(true);
    expect(service.isVerifiedFor('other@example.com')).toBe(false);
    TestBed.inject(SessionLifecycle).ended.next();
    expect(service.isEmailVerified()).toBe(false);
  });
  it('blocks duplicates and ignores an old response after email changes or a new registration starts', () => {
    const service = setup(),
      response = new Subject<unknown>();
    mockApiClient.post.mockReturnValue(response);
    service.verifyContact(request).subscribe();
    service.verifyContact(request).subscribe();
    expect(mockApiClient.post).toHaveBeenCalledTimes(1);
    expect(service.isEmailVerified()).toBe(false);
    service.setVerificationEmail('new@example.com');
    response.next({ verified: true });
    response.complete();
    expect(service.isEmailVerified()).toBe(false);
    service.setVerificationEmail(request.email);
    service.verifyContact(request).subscribe();
    service.resetVerificationState();
    response.next({ verified: true });
    expect(service.isEmailVerified()).toBe(false);
  });
  it.each([400, 401, 410, 429, 0, 503])('does not verify on HTTP %s', (status) => {
    const service = setup();
    mockApiClient.post.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    service.verifyContact(request).subscribe({ error: () => {} });
    expect(service.isEmailVerified()).toBe(false);
    expect(service.otpError()).toBeTruthy();
  });
  it('resends only on explicit success and prevents duplicate resend requests', () => {
    const service = setup(),
      response = new Subject<unknown>();
    mockApiClient.post.mockReturnValue(response);
    service.resendVerification(request).subscribe();
    service.resendVerification(request).subscribe();
    expect(mockApiClient.post).toHaveBeenCalledTimes(1);
    response.next({ success: true, cooldownSeconds: 12 });
    response.complete();
    expect(service.retryAfterSeconds()).toBe(12);
    expect(service.resendMessage()).toBeTruthy();
    expect(service.isEmailVerified()).toBe(false);
  });
  it.each([{}, { success: false }])('does not claim resend success for %j', (response) => {
    const service = setup();
    mockApiClient.post.mockReturnValue(of(response));
    service.resendVerification(request).subscribe({ error: () => {} });
    expect(service.resendMessage()).toBeNull();
    expect(service.otpError()).toBeTruthy();
  });
  it('uses backend retry-after on rate limit without inventing a cooldown', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429, error: { retryAfter: 17 } })),
    );
    service.resendVerification(request).subscribe({ error: () => {} });
    expect(service.retryAfterSeconds()).toBe(17);
    expect(service.resendMessage()).toBeNull();
  });
  it('clears established proof on email change and ignores a late response after reset', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(of({ verified: true }));
    service.verifyContact(request).subscribe();
    expect(service.isEmailVerified()).toBe(true);
    service.setVerificationEmail('another@example.com');
    expect(service.isEmailVerified()).toBe(false);
    const late = new Subject<unknown>();
    mockApiClient.post.mockReturnValue(late);
    service.verifyContact(request).subscribe();
    service.resetVerificationState();
    late.next({ verified: true });
    late.complete();
    expect(service.isEmailVerified()).toBe(false);
  });
  it('rejects a response identifying another email', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(
      of({ verified: true, user: { email: 'another@example.com' } }),
    );
    service.verifyContact(request).subscribe({ error: () => {} });
    expect(service.isEmailVerified()).toBe(false);
  });
  it('respects backend cooldown and expiry without adding default durations', () => {
    const service = setup();
    let now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
    try {
      mockApiClient.post.mockReturnValue(of({ success: true, cooldownSeconds: 10, expiresIn: 20 }));
      service.resendVerification(request).subscribe();
      service.resendVerification(request).subscribe();
      expect(mockApiClient.post).toHaveBeenCalledTimes(1);
      now += 21000;
      service.verifyContact(request).subscribe();
      expect(mockApiClient.post).toHaveBeenCalledTimes(1);
      expect(service.otpError()).toContain('expired');
      mockApiClient.post.mockReturnValue(of({ success: true }));
      service.resendVerification(request).subscribe();
      expect(service.retryAfterSeconds()).toBe(0);
      mockApiClient.post.mockReturnValue(of({ verified: true }));
      service.verifyContact(request).subscribe();
      expect(service.isEmailVerified()).toBe(true);
    } finally {
      clock.mockRestore();
    }
  });
});
