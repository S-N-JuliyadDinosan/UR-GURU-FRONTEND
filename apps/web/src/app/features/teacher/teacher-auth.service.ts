import { DestroyRef, Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, Observable, catchError, defer, filter, finalize, firstValueFrom, tap, throwError } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { TeacherSessionPort } from '@ur/core/auth/teacher-session-port';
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
  expiresAtUtc?: string;
  user?: UserDto;
}

export interface TeacherRegisterRequest {
  email: string;
  password: string;
  fullName: string;
  nicNumber: string;
  headline?: string;
  dateOfBirth: string;
  contactNumber: string;
  districtCity: string;
}

export interface TeacherRegisterResponse {
  nicCheckStatus?: string;
  warning?: string | null;
  emailConfirmed?: boolean;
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

/** Provisional DTOs: confirm against AUTH04 OpenAPI before providing this opt-in. */
export interface ForgotPasswordRequest {
  email: string;
}
export interface ResetPasswordRequest {
  email?: string;
  token: string;
  newPassword: string;
}
export interface PasswordRecoveryResponse {
  success: boolean;
}
export const TEACHER_RECOVERY_CONTRACT = new InjectionToken<{ confirmed: true } | null>(
  'Approved teacher recovery contract',
  { providedIn: 'root', factory: () => null },
);
export const recoveryUnavailable =
  'Password recovery is currently unavailable. Please try again later.';
export const recoveryConfirmation =
  'If an account exists for this email address, password reset instructions will be sent.';
/** Opaque provisional token input safety only; validity/expiry/single use belong to the server. */
export function isSafeRecoveryToken(value: string): boolean {
  return !!value && !/[\s\u0000-\u001f\u007f]/.test(value);
}
export const teacherPasswordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}$/;

@Injectable({ providedIn: 'root' })
export class TeacherAuthService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly apiClient = inject(ApiClient);
  private readonly session = inject(SessionService);
  readonly recoveryAvailable = inject(TEACHER_RECOVERY_CONTRACT)?.confirmed === true;
  readonly recoveryBusy = signal(false);
  readonly recoveryError = signal<string | null>(null);
  readonly recoveryMessage = signal<string | null>(null);
  readonly passwordResetComplete = signal(false);
  private recoveryRetryAt = 0;

  requestPasswordReset(request: ForgotPasswordRequest): Observable<PasswordRecoveryResponse> {
    return this.recover('/auth/forgot-password', { email: request.email.trim() });
  }
  resetPassword(request: ResetPasswordRequest): Observable<PasswordRecoveryResponse> {
    return this.recover('/auth/reset-password', request);
  }
  private recover(
    endpoint: '/auth/forgot-password' | '/auth/reset-password',
    body: ForgotPasswordRequest | ResetPasswordRequest,
  ): Observable<PasswordRecoveryResponse> {
    return defer(() => {
      if (this.recoveryBusy()) return EMPTY;
      this.recoveryError.set(null);
      this.recoveryMessage.set(null);
      if (!this.recoveryAvailable) {
        this.recoveryError.set(recoveryUnavailable);
        return EMPTY;
      }
      if (Date.now() < this.recoveryRetryAt) {
        this.recoveryError.set('Too many recovery requests. Please try again later.');
        return EMPTY;
      }
      const resetting = endpoint === '/auth/reset-password';
      if ('email' in body && body.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
        this.recoveryError.set('Enter a valid email address.');
        return EMPTY;
      }
      if (
        'token' in body &&
        (!isSafeRecoveryToken(body.token) || !teacherPasswordPattern.test(body.newPassword))
      ) {
        this.recoveryError.set('Check the recovery link and password requirements.');
        return EMPTY;
      }
      this.recoveryBusy.set(true);
      const epoch = this.loginEpoch;
      return this.apiClient.post<PasswordRecoveryResponse>(endpoint, body).pipe(
        takeUntilDestroyed(this.destroyRef),
        filter(() => epoch === this.loginEpoch),
        tap((response) => {
          if (response?.success !== true) throw new Error('Unconfirmed recovery response');
          if (resetting) {
            this.session.clear();
            this.passwordResetComplete.set(true);
          } else this.recoveryMessage.set(recoveryConfirmation);
        }),
        catchError((error) => {
          if (epoch !== this.loginEpoch) return EMPTY;
          // Never forward backend account-existence messages or token/password details.
          let message = 'The recovery request could not be confirmed. Please try again.';
          if (error instanceof HttpErrorResponse) {
            if (error.status === 429) {
              const retry = error.headers.get('Retry-After');
              const seconds =
                retry && /^\d+$/.test(retry)
                  ? Number(retry)
                  : retry
                    ? (Date.parse(retry) - Date.now()) / 1000
                    : 0;
              if (Number.isFinite(seconds) && seconds > 0)
                this.recoveryRetryAt = Date.now() + seconds * 1000;
              message = 'Too many recovery requests. Please try again later.';
            } else if (error.status === 0)
              message = 'Recovery service is unreachable. Check your connection.';
            else if (error.status >= 500 || error.status === 404) message = recoveryUnavailable;
            else if (resetting && [400, 401, 403, 409, 410, 422].includes(error.status))
              message =
                'This recovery link is invalid or expired, or the password was not accepted. Request a new link or check the password requirements.';
          }
          this.recoveryError.set(message);
          return throwError(() => new Error(message));
        }),
        finalize(() => {
          if (epoch === this.loginEpoch) this.recoveryBusy.set(false);
        }),
      );
    });
  }
  clearRecoveryFeedback(): void {
    this.passwordResetComplete.set(false);
    this.recoveryError.set(null);
    this.recoveryMessage.set(null);
  }

  readonly isAuthenticating = signal(false);
  readonly isRegistering = signal(false);
  readonly isVerifyingOtp = signal(false);
  readonly isResendingOtp = signal(false);
  readonly isEmailVerified = signal(false);
  readonly authError = signal<string | null>(null);
  readonly registerError = signal<string | null>(null);
  readonly otpError = signal<string | null>(null);
  readonly resendMessage = signal<string | null>(null);

  private readonly teacherIdentity = signal<Pick<UserDto, 'id' | 'email'> | null>(null);
  private identitySession: Session | null = null;
  readonly verificationRevision = signal(0);
  readonly authenticatedTeacher = computed(() =>
    this.session.current?.()?.role === 'teacher' && this.session.current()?.identity
      ? this.session.current()!.identity!
      : this.session.current?.() === this.identitySession
        ? this.teacherIdentity()
        : null,
  );
  private loginEpoch = 0;
  private generation = 0;
  private email = '';
  private resendAvailableAt = 0;
  private expiresAt = 0;
  private pendingCredentials: LoginRequest | null = null;
  private readonly verifiedFor = signal('');
  readonly retryAfterSeconds = signal(0);
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.loginEpoch++;
        this.isAuthenticating.set(false);
        this.isRegistering.set(false);
        this.authError.set(null);
        this.registerError.set(null);
        this.recoveryBusy.set(false);
        this.teacherIdentity.set(null);
        this.identitySession = null;
        this.resetVerificationState();
      });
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
    return defer(() => {
      if (this.isAuthenticating()) return EMPTY;
      const verifiedBeforeLogin = this.isVerifiedFor(credentials.email);
      this.session.clear?.();
      const epoch = ++this.loginEpoch;
      const previousSession = this.session.current?.() ?? null;
      this.teacherIdentity.set(null);
      this.identitySession = null;
      this.resetVerificationState();
      this.isAuthenticating.set(true);
      this.authError.set(null);

      return this.apiClient.post<LoginResponse>('/auth/login', credentials).pipe(
        takeUntilDestroyed(this.destroyRef),
        filter(
          () => epoch === this.loginEpoch && (this.session.current?.() ?? null) === previousSession,
        ),
        tap((response) => {
          this.isAuthenticating.set(false);
          if (
            typeof response?.accessToken !== 'string' ||
            !response.accessToken.trim() ||
            /[\s\u0000-\u001f\u007f]/.test(response.accessToken)
          ) {
            throw new Error('Authentication response is missing an access token');
          }
          const jwtClaims = this.decodeJwtClaims(response.accessToken);
          const resolvedRole = (
            response.user?.role ??
            jwtClaims.role ??
            ''
          ).toLowerCase();
          if (resolvedRole !== 'teacher') {
            throw new Error('Unauthorized role: This portal is reserved for teachers');
          }
          const resolvedId = response.user?.id ?? jwtClaims.id ?? '';
          const resolvedEmail = (
            response.user?.email ??
            jwtClaims.email ??
            credentials.email
          )
            .trim()
            .toLowerCase();
          if (
            !resolvedId.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail) ||
            resolvedEmail !== credentials.email.trim().toLowerCase()
          )
            throw new Error('Invalid authentication identity');
          const session: Session = {
            role: 'teacher',
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            identity: { id: resolvedId, email: resolvedEmail },
          };
          this.session.acceptBackendSession(session);
          this.identitySession = session;
          this.teacherIdentity.set({
            id: resolvedId,
            email: resolvedEmail,
          });
          if (verifiedBeforeLogin) {
            this.setVerificationEmail(resolvedEmail);
            this.verifiedFor.set(resolvedEmail);
            this.isEmailVerified.set(true);
          }
        }),
        catchError((error: unknown) => {
          if (epoch !== this.loginEpoch || (this.session.current?.() ?? null) !== previousSession)
            return EMPTY;
          this.isAuthenticating.set(false);
          const mapped = this.mapError(error, 'login');
          this.authError.set(mapped);
          return throwError(() => new Error(mapped));
        }),
        finalize(() => {
          if (epoch === this.loginEpoch) this.isAuthenticating.set(false);
        }),
      );
    });
  }

  registerTeacher(data: TeacherRegisterRequest): Observable<TeacherRegisterResponse> {
    this.resetVerificationState();
    this.setVerificationEmail(data.email);
    this.pendingCredentials = { email: data.email.trim(), password: data.password };
    this.isRegistering.set(true);
    this.registerError.set(null);
    const generation = this.generation;

    return this.apiClient.post<TeacherRegisterResponse>('/auth/register/teacher', data).pipe(
      takeUntilDestroyed(this.destroyRef),
      filter(() => generation === this.generation),
      tap((response) => {
        this.isRegistering.set(false);
        if (response?.emailConfirmed === true) {
          this.verifiedFor.set(this.email);
          this.isEmailVerified.set(true);
        }
      }),
      catchError((error: unknown) => {
        if (generation !== this.generation) return EMPTY;
        this.pendingCredentials = null;
        this.isRegistering.set(false);
        const mapped = this.mapError(error, 'registration');
        this.registerError.set(mapped);
        return throwError(() => new Error(mapped));
      }),
    );
  }

  getPendingRegistrationCredentials(): LoginRequest | null {
    return this.pendingCredentials ? { ...this.pendingCredentials } : null;
  }

  clearPendingRegistrationCredentials(): void {
    this.pendingCredentials = null;
  }

  verifyContact(req: VerifyContactRequest): Observable<VerifyContactResponse | null> {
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
      this.resendMessage.set(null);
      return this.apiClient.post<VerifyContactResponse | null>('/auth/verify-contact', req).pipe(
        filter(() => generation === this.generation),
        tap((response) => {
          const confirmed = response === null || response === undefined || response?.verified === true;
          if (
            !confirmed ||
            (response?.success !== undefined && response.success !== true) ||
            (response?.user && response.user.email?.trim().toLowerCase() !== this.email)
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
  resendVerification(req: ResendVerificationRequest): Observable<ResendVerificationResponse | null> {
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
      return this.apiClient.post<ResendVerificationResponse | null>('/auth/resend-verification', req).pipe(
        filter(() => generation === this.generation),
        tap((response) => {
          if (response !== null && response !== undefined && response?.success !== true)
            throw new Error('Verification request was not confirmed. Please try again.');
          this.retryAfterSeconds.set(
            this.validDelay(response?.cooldownSeconds ?? response?.retryAfter),
          );
          this.resendAvailableAt = Date.now() + this.retryAfterSeconds() * 1000;
          this.expiresAt = this.validDelay(response?.expiresIn)
            ? Date.now() + this.validDelay(response?.expiresIn) * 1000
            : 0;
          this.resendMessage.set('If this email is registered and still needs verification, a new code will be sent.');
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
    this.verificationRevision.update((value) => value + 1);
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

  markEmailVerified(email: string): void {
    this.setVerificationEmail(email);
    this.verifiedFor.set(this.email);
    this.isEmailVerified.set(true);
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
      if (context === 'registration' && error.status === 400 && typeof error.error?.error === 'string') {
        return error.error.error;
      }
      if (error.error?.message && typeof error.error.message === 'string') {
        return error.error.message;
      }
    }
    if (context === 'verification') return 'Verification was not confirmed. Please try again.';
    if (context === 'resend') return 'Verification request was not confirmed. Please try again.';
    return `An unexpected ${context} error occurred. Please try again.`;
  }

  private decodeJwtClaims(token: string): { id?: string; email?: string; role?: string } {
    return decodeTeacherJwtClaims(token);
  }
}

function decodeTeacherJwtClaims(token: string): { id?: string; email?: string; role?: string } {
    try {
      const part = token.split('.')[1];
      if (!part) return {};
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as Record<string, unknown>;
      const roleClaim =
        payload['role'] ??
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      const idClaim =
        payload['sub'] ??
        payload['nameid'] ??
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
      const emailClaim =
        payload['email'] ??
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'];
      return {
        id: typeof idClaim === 'string' ? idClaim : undefined,
        email: typeof emailClaim === 'string' ? emailClaim : undefined,
        role: typeof roleClaim === 'string' ? roleClaim : undefined,
      };
    } catch {
      return {};
    }
}

@Injectable({ providedIn: 'root' })
export class TeacherSessionHttpPort implements TeacherSessionPort {
  private readonly apiClient = inject(ApiClient);

  async restore(): Promise<Session | null> {
    try {
      const response = await firstValueFrom(this.apiClient.post<LoginResponse>('/auth/refresh', {}));
      const session = this.toTeacherSession(response);
      if (session) return session;

      // The refresh response can carry a teacher JWT with a subject but no email claim.
      const claims = decodeTeacherJwtClaims(response?.accessToken ?? '');
      if (!claims.id || claims.role?.toLowerCase() !== 'teacher') return null;
      const account = await firstValueFrom(this.apiClient.get<{ userId: string; email: string }>(
        '/users/me', { headers: { Authorization: `Bearer ${response.accessToken}` } },
      ));
      if (account.userId !== claims.id || typeof account.email !== 'string') return null;
      return this.toTeacherSession(response, account.email);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) return null;
      throw error;
    }
  }

  async refresh(current: Session): Promise<Session> {
    const response = await firstValueFrom(
      this.apiClient.post<LoginResponse>('/auth/refresh', {
        refreshToken: current.refreshToken ?? '',
      }),
    );
    const session = this.toTeacherSession(response, current.identity?.email);
    if (!session) throw new Error('Invalid refresh response');
    return session;
  }

  async revoke(current: Session): Promise<void> {
    try {
      await firstValueFrom(
        this.apiClient.post('/auth/logout', { refreshToken: current.refreshToken ?? '' }),
      );
    } catch {
      /* Logout revocation is best-effort when token is already expired. */
    }
  }

  private toTeacherSession(
    response: LoginResponse | null | undefined,
    expectedEmail?: string,
  ): Session | null {
    if (!response || typeof response.accessToken !== 'string' || !response.accessToken.trim()) {
      return null;
    }
    const jwtClaims = decodeTeacherJwtClaims(response.accessToken);
    const resolvedRole = (response.user?.role ?? jwtClaims.role ?? '').toLowerCase();
    if (resolvedRole !== 'teacher') return null;
    const resolvedId = response.user?.id ?? jwtClaims.id ?? '';
    const resolvedEmail = (
      response.user?.email ??
      jwtClaims.email ??
      expectedEmail ??
      ''
    )
      .trim()
      .toLowerCase();
    if (!resolvedId.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
      return null;
    }
    return {
      role: 'teacher',
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
      identity: { id: resolvedId, email: resolvedEmail },
    };
  }
}
