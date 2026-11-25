import { Injectable, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, tap, throwError } from 'rxjs';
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
      })
    );
  }

  registerTeacher(data: TeacherRegisterRequest): Observable<TeacherRegisterResponse> {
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
      })
    );
  }

  verifyContact(req: VerifyContactRequest): Observable<VerifyContactResponse> {
    this.isVerifyingOtp.set(true);
    this.otpError.set(null);

    return this.apiClient.post<VerifyContactResponse>('/auth/verify-contact', req).pipe(
      tap((response) => {
        this.isVerifyingOtp.set(false);
        if (response?.verified !== false) {
          this.isEmailVerified.set(true);
        }
      }),
      catchError((error: unknown) => {
        this.isVerifyingOtp.set(false);
        const mapped = this.mapError(error, 'verification');
        this.otpError.set(mapped);
        return throwError(() => new Error(mapped));
      })
    );
  }

  resendVerification(req: ResendVerificationRequest): Observable<ResendVerificationResponse> {
    this.isResendingOtp.set(true);
    this.otpError.set(null);
    this.resendMessage.set(null);

    return this.apiClient.post<ResendVerificationResponse>('/auth/resend-verification', req).pipe(
      tap((response) => {
        this.isResendingOtp.set(false);
        this.resendMessage.set(response?.message || 'Verification code resent successfully.');
      }),
      catchError((error: unknown) => {
        this.isResendingOtp.set(false);
        const mapped = this.mapError(error, 'resend');
        this.otpError.set(mapped);
        return throwError(() => new Error(mapped));
      })
    );
  }

  resetVerificationState(): void {
    this.isVerifyingOtp.set(false);
    this.isResendingOtp.set(false);
    this.otpError.set(null);
    this.resendMessage.set(null);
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
        return error.error?.message || 'Invalid registration details. Please check the form fields.';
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
    return `An unexpected ${context} error occurred. Please try again.`;
  }
}
