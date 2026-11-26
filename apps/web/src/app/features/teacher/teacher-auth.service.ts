import { Injectable, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, Observable, catchError, defer, filter, finalize, tap, throwError } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole, Session } from '@ur/models/session';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserDto {
  id: string;
  email: string;
  role: PortalRole;
  firstName?: string;
  lastName?: string;
  status?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  user: UserDto;
}

export interface TeacherRegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export interface TeacherRegisterResponse {
  success?: boolean;
  message?: string;
  userId?: string;
  requireVerification?: boolean;
}

export interface VerifyContactRequest {
  email: string;
  code: string;
  type?: 'email' | 'phone';
}

export interface VerifyContactResponse {
  success?: boolean;
  message?: string;
  verified?: boolean;
  user?: UserDto;
  accessToken?: string;
}

export interface ResendVerificationRequest {
  email: string;
  type?: 'email' | 'phone';
}

export interface ResendVerificationResponse {
  success?: boolean;
  message?: string;
  cooldownSeconds?: number;
  retryAfter?: number;
  expiresIn?: number;
}

@Injectable({ providedIn: 'root' })
export class TeacherAuthService {
  private readonly apiClient = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly isAuthenticating = signal(false);
  readonly isRegistering = signal(false);
  readonly isVerifyingOtp = signal(false);
  readonly isResendingOtp = signal(false);
  readonly isEmailVerified = signal(false);
  readonly authError = signal<string | null>(null);
  readonly registerError = signal<string | null>(null);
  readonly otpError = signal<string | null>(null);
  readonly resendMessage = signal<string | null>(null);

  private generation = 0;
  private email = '';
  private resendAvailableAt = 0;
  private expiresAt = 0;
  private readonly verifiedFor = signal('');
  readonly retryAfterSeconds = signal(0);
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.resetVerificationState());
  }
  setVerificationEmail(email: string): void {
    const value = email.trim().toLowerCase();
    if (value !== this.email) {
      this.resetVerificationState();
      this.email = value;
    }
  }
  isVerifiedFor(email: string): boolean {
    return (
      !!email.trim() && this.isEmailVerified() && this.verifiedFor() === email.trim().toLowerCase()
    );
  }
  login(credentials: LoginRequest): Observable<LoginResponse> {
    this.isAuthenticating.set(true);
    this.authError.set(null);

    return this.apiClient.post<LoginResponse>('/auth/login', credentials).pipe(
      tap((response) => {
        this.isAuthenticating.set(false);
        if (!response?.accessToken) {
          throw new Error('Authentication response is missing an access token');
        }
        if (response.user?.role !== 'teacher') {
          throw new Error('Unauthorized role: This portal is reserved for teachers');
        }
        const session: Session = {
          role: 'teacher',
          accessToken: response.accessToken,
        };
        this.session.acceptBackendSession(session);
      }),
      catchError((error: unknown) => {
        this.isAuthenticating.set(false);
        const mapped = this.mapError(error, 'login');
        this.authError.set(mapped);
        return throwError(() => new Error(mapped));
      }),
    );
  }

  registerTeacher(data: TeacherRegisterRequest): Observable<TeacherRegisterResponse> {
    this.resetVerificationState();
    this.setVerificationEmail(data.email);
    this.isRegistering.set(true);
    this.registerError.set(null);

    return this.apiClient.post<TeacherRegisterResponse>('/auth/register/teacher', data).pipe(
      tap(() => {
        this.isRegistering.set(false);
      }),
      catchError((error: unknown) => {
        this.isRegistering.set(false);
        const mapped = this.mapError(error, 'registration');
        this.registerError.set(mapped);
        return throwError(() => new Error(mapped));
      }),
    );
  }

  verifyContact(req: VerifyContactRequest): Observable<VerifyContactResponse> {
    return defer(() => {
      this.setVerificationEmail(req.email);
      if (this.isVerifyingOtp() || this.isResendingOtp()) return EMPTY;
      if (!this.email || !/^[0-9]{6}$/.test(req.code)) {
        this.otpError.set('Enter a six-digit verification code.');
        return EMPTY;
      }
      if (this.expiresAt && Date.now() >= this.expiresAt) {
        this.otpError.set('Verification code has expired. Please request a new code.');
        return EMPTY;
      }
      const generation = this.generation;
      this.isVerifyingOtp.set(true);
      this.isEmailVerified.set(false);
      this.verifiedFor.set('');
      this.otpError.set(null);
      return this.apiClient.post<VerifyContactResponse>('/auth/verify-contact', req).pipe(
        filter(() => generation === this.generation),
        tap((response) => {
          // Existing frontend DTO: HTTP success alone is not verification proof.
          if (
            response?.verified !== true ||
            (response.success !== undefined && response.success !== true) ||
            (response.user && response.user.email?.trim().toLowerCase() !== this.email)
          ) {
            throw new Error('Verification was not confirmed. Please try again.');
          }
          this.verifiedFor.set(this.email);
          this.isEmailVerified.set(true);
        }),
        catchError((error) => {
          if (generation !== this.generation) return EMPTY;
          this.otpError.set(this.mapError(error, 'verification'));
          return throwError(() => error);
        }),
        finalize(() => {
          if (generation === this.generation) this.isVerifyingOtp.set(false);
        }),
      );
    });
  }
  resendVerification(req: ResendVerificationRequest): Observable<ResendVerificationResponse> {
    return defer(() => {
      this.setVerificationEmail(req.email);
      if (
        !this.email ||
        this.isResendingOtp() ||
        this.isVerifyingOtp() ||
        Date.now() < this.resendAvailableAt
      )
        return EMPTY;
      this.resetVerificationState();
      const generation = this.generation;
      this.isResendingOtp.set(true);
      return this.apiClient.post<ResendVerificationResponse>('/auth/resend-verification', req).pipe(
        filter(() => generation === this.generation),
        tap((response) => {
          if (response?.success !== true)
            throw new Error('Verification request was not confirmed. Please try again.');
          this.retryAfterSeconds.set(
            this.validDelay(response.cooldownSeconds ?? response.retryAfter),
          );
          this.resendAvailableAt = Date.now() + this.retryAfterSeconds() * 1000;
          this.expiresAt = this.validDelay(response.expiresIn)
            ? Date.now() + this.validDelay(response.expiresIn) * 1000
            : 0;
          this.resendMessage.set('Verification code resent successfully.');
        }),
        catchError((error) => {
          if (generation !== this.generation) return EMPTY;
          if (error instanceof HttpErrorResponse && error.status === 429) {
            const header = error.headers.get('Retry-After');
            const seconds =
              header && /^\d+$/.test(header)
                ? Number(header)
                : header
                  ? Math.max(0, (Date.parse(header) - Date.now()) / 1000)
                  : error.error?.retryAfter;
            this.retryAfterSeconds.set(this.validDelay(seconds));
            this.resendAvailableAt = Date.now() + this.retryAfterSeconds() * 1000;
          }
          this.otpError.set(this.mapError(error, 'resend'));
          return throwError(() => error);
        }),
        finalize(() => {
          if (generation === this.generation) this.isResendingOtp.set(false);
        }),
      );
    });
  }
  private validDelay(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.ceil(value) : 0;
  }
  resetVerificationState(): void {
    this.generation++;
    this.resendAvailableAt = 0;
    this.expiresAt = 0;
    this.isEmailVerified.set(false);
    this.verifiedFor.set('');
    this.isVerifyingOtp.set(false);
    this.isResendingOtp.set(false);
    this.otpError.set(null);
    this.resendMessage.set(null);
    this.retryAfterSeconds.set(0);
  }

  mapError(error: unknown, context: 'login' | 'registration' | 'verification' | 'resend'): string {
    if (error instanceof Error && error.message.startsWith('Unauthorized role')) {
      return error.message;
    }
    if (error instanceof HttpErrorResponse) {
      if (context === 'verification' || context === 'resend') {
        if (error.status === 400) {
          return 'Invalid verification code. Please check and try again.';
        }
        if (error.status === 401) {
          return 'Incorrect verification code. Please check the digits and try again.';
        }
        if (error.status === 410) {
          return 'Verification code has expired. Please request a new code.';
        }
        if (error.status === 429) {
          return 'Too many verification attempts. Please wait before requesting another code.';
        }
        if (error.status === 0) {
          return 'Verification service is unreachable. Please check your network connection.';
        }
        if (error.status >= 500 || error.status === 404) {
          return 'Verification backend service is currently unavailable. Please try again later.';
        }
        if (error.error?.message && typeof error.error.message === 'string') {
          return error.error.message;
        }
      }

      if (error.status === 401) {
        return 'Invalid email or password. Please verify your credentials.';
      }
      if (error.status === 403) {
        return 'Your teacher account is suspended or pending approval.';
      }
      if (error.status === 409) {
        return 'An account with this email address already exists.';
      }
      if (error.status === 422) {
        return (
          error.error?.message || 'Invalid registration details. Please check the form fields.'
        );
      }
      if (error.status === 0) {
        return 'Authentication service is unreachable. Please check your network connection.';
      }
      if (error.status >= 500 || error.status === 404) {
        return 'Authentication backend service is currently unavailable. Please try again later.';
      }
      if (error.error?.message && typeof error.error.message === 'string') {
        return error.error.message;
      }
    }
    if (context === 'verification') return 'Verification was not confirmed. Please try again.';
    if (context === 'resend') return 'Verification request was not confirmed. Please try again.';
    return `An unexpected ${context} error occurred. Please try again.`;
  }
}
