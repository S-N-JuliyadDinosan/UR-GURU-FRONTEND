import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { expect, it, describe, vi, beforeEach } from 'vitest';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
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
        { provide: APP_SETTINGS, useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' } },
      ],
    });
    return TestBed.inject(TeacherAuthService);
  };

  it('accepts login for valid teacher credentials and stores backend session', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(of({
      accessToken: 'valid-jwt-token',
      user: { id: 'u1', email: 'teacher@example.com', role: 'teacher' },
    }));

    let result: unknown;
    service.login({ email: 'teacher@example.com', password: 'Password!123' }).subscribe(res => {
      result = res;
    });

    expect(result).toBeTruthy();
    expect(mockSessionService.acceptBackendSession).toHaveBeenCalledWith({
      role: 'teacher',
      accessToken: 'valid-jwt-token',
    });
    expect(service.isAuthenticating()).toBe(false);
    expect(service.authError()).toBeNull();
  });

  it('rejects login when user role is not teacher', () => {
    const service = setup();
    mockApiClient.post.mockReturnValue(of({
      accessToken: 'token-student',
      user: { id: 's1', email: 'student@example.com', role: 'student' },
    }));

    let error: Error | undefined;
    service.login({ email: 'student@example.com', password: 'Password!123' }).subscribe({
      error: (err) => { error = err; },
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
      error: (err) => { error = err; },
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

    service.registerTeacher({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'existing@example.com',
      phone: '0771234567',
      password: 'Password!123',
    }).subscribe({
      error: () => {},
    });

    expect(service.registerError()).toContain('already exists');
    expect(service.isRegistering()).toBe(false);
  });
});
