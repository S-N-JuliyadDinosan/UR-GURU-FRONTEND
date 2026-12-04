import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { EMPTY, Observable, catchError, defer, finalize, map, of, switchMap, tap, throwError } from 'rxjs';
import { APP_SETTINGS } from '../config/app-settings';
import { SessionService } from './session.service';
import { UserMe, PortalRole } from '@ur/models/session';

export interface RegisterStudentPayload {
  email: string;
  password: string;
  fullName: string;
  grade: number;
  medium: 'Tamil' | 'Sinhala' | 'English';
  streamId: string;
  school?: string;
  district?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc: string;
}

export interface VerifyContactPayload {
  email: string;
  code: string;
}

export interface UpdateStudentProfilePayload {
  grade?: number;
  medium?: 'Tamil' | 'Sinhala' | 'English' | string;
  school?: string;
  district?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly settings = inject(APP_SETTINGS);
  private readonly sessionService = inject(SessionService);
  private pendingRegistration: RegisterStudentPayload | null = null;
  private lastStudentSignInCredentials: LoginPayload | null = null;
  private registerInFlight = false;
  private verifyInFlight = false;
  private resendInFlight = false;

  getLastStudentSignInCredentials(): LoginPayload | null {
    return this.lastStudentSignInCredentials ? { ...this.lastStudentSignInCredentials } : null;
  }

  private rememberStudentSignInCredentials(email: string, password: string): void {
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) return;
    this.lastStudentSignInCredentials = {
      email: normalizedEmail,
      password
    };
  }

  private get baseUrl(): string {
    return this.settings.apiBaseUrl.replace(/\/$/, '');
  }

  registerStudent(payload: RegisterStudentPayload): Observable<unknown> {
    return defer(() => {
      if (this.registerInFlight) return EMPTY;
      this.registerInFlight = true;
      this.sessionService.clear();
      const normalizedPayload: RegisterStudentPayload = {
        ...payload,
        email: payload.email.trim(),
        fullName: payload.fullName.trim(),
        school: payload.school?.trim()
      };
      return this.http.post(`${this.baseUrl}/auth/register/student`, normalizedPayload).pipe(
        tap(() => {
          this.pendingRegistration = normalizedPayload;
          this.rememberStudentSignInCredentials(normalizedPayload.email, normalizedPayload.password);
        }),
        finalize(() => {
          this.registerInFlight = false;
        })
      );
    });
  }

  consumePendingRegistration(email: string): RegisterStudentPayload | null {
    const pending = this.pendingRegistration;
    if (pending && pending.email.toLowerCase() === email.trim().toLowerCase()) {
      this.pendingRegistration = null;
      return pending;
    }
    return null;
  }

  getPendingRegistration(email?: string): RegisterStudentPayload | null {
    const pending = this.pendingRegistration;
    if (!pending) return null;
    if (!email || pending.email.toLowerCase() === email.trim().toLowerCase()) {
      return pending;
    }
    return null;
  }

  getPendingRegistrationEmail(): string | null {
    return this.pendingRegistration?.email ?? null;
  }

  verifyContact(payload: VerifyContactPayload): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/verify-contact`, payload);
  }

  verifyStudentEmail(payload: VerifyContactPayload): Observable<UserMe> {
    return defer(() => {
      if (this.verifyInFlight) return EMPTY;
      this.verifyInFlight = true;
      const email = payload.email.trim();
      const code = payload.code.trim();

      return this.http.post<TokenResponse | null>(`${this.baseUrl}/auth/verify-student`, { email, code }).pipe(
        catchError((err: unknown) => {
          if (err instanceof HttpErrorResponse && (err.status === 404 || err.status === 405)) {
            return this.http.post<TokenResponse | null>(`${this.baseUrl}/auth/verify-contact`, { email, code });
          }
          return throwError(() => err);
        }),
        switchMap((tokenRes) => {
          const pending = this.consumePendingRegistration(email);
          const fallbackUser: UserMe = pending
            ? {
                email: pending.email,
                fullName: pending.fullName,
                roles: ['Student'],
                grade: pending.grade,
                medium: pending.medium,
                streamId: pending.streamId,
                school: pending.school,
                district: pending.district
              }
            : {
                email,
                roles: ['Student'],
                grade: 12
              };

          if (tokenRes?.accessToken?.trim()) {
            this.sessionService.acceptBackendSession({
              role: 'student',
              accessToken: tokenRes.accessToken,
              refreshToken: tokenRes.refreshToken,
              expiresAtUtc: tokenRes.expiresAtUtc,
              user: fallbackUser
            });
            return this.getMe().pipe(
              catchError(() => {
                if (!this.sessionService.hasRole(['student'])) {
                  this.sessionService.acceptRegisteredStudent(fallbackUser);
                } else {
                  this.sessionService.updateUserProfile(fallbackUser);
                }
                return of(fallbackUser);
              })
            );
          }

          if (pending) {
            return this.completeStudentRegistrationSession(pending).pipe(
              map(() => this.sessionService.current()?.user ?? fallbackUser)
            );
          }

          this.establishVerifiedEmailSession(email);
          return of(fallbackUser);
        }),
        finalize(() => {
          this.verifyInFlight = false;
        })
      );
    });
  }

  resendVerification(email: string): Observable<unknown> {
    return defer(() => {
      if (this.resendInFlight) return EMPTY;
      this.resendInFlight = true;
      return this.http.post(`${this.baseUrl}/auth/resend-verification`, { email: email.trim() }).pipe(
        finalize(() => {
          this.resendInFlight = false;
        })
      );
    });
  }

  private extractRolesFromJwt(token: string): string[] {
    try {
      const parts = token.split('.');
      if (parts.length < 2) return [];
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = JSON.parse(atob(base64));
      const raw = json['role'] ?? json['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
      return list.map((r) => String(r).trim()).filter(Boolean);
    } catch {
      return [];
    }
  }

  private mapBackendRoleToPortalRole(rawRole: string): PortalRole {
    switch (rawRole.trim().toLowerCase()) {
      case 'teacher': return 'teacher';
      case 'admin': return 'admin';
      case 'hr': return 'hr';
      case 'operations': return 'operations';
      case 'academicreviewer':
      case 'academic-reviewer': return 'academic-reviewer';
      case 'financereviewer':
      case 'finance-reviewer': return 'finance-reviewer';
      default: return 'student';
    }
  }

  private extractRoleFromJwt(token: string): PortalRole {
    const roles = this.extractRolesFromJwt(token).map((r) => this.mapBackendRoleToPortalRole(r));
    if (roles.includes('admin')) return 'admin';
    if (roles.includes('hr')) return 'hr';
    return roles[0] ?? 'student';
  }

  login(payload: LoginPayload): Observable<TokenResponse> {
    const normalizedEmail = payload.email.trim();
    return this.http.post<TokenResponse>(`${this.baseUrl}/auth/login`, {
      email: normalizedEmail,
      password: payload.password
    }).pipe(
      tap((res) => {
        this.rememberStudentSignInCredentials(normalizedEmail, payload.password);
        const jwtRoles = this.extractRolesFromJwt(res.accessToken);
        this.sessionService.acceptBackendSession({
          role: this.extractRoleFromJwt(res.accessToken),
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
          expiresAtUtc: res.expiresAtUtc,
          user: {
            email: normalizedEmail,
            ...(jwtRoles.length > 0 ? { roles: jwtRoles } : {})
          }
        });
      })
    );
  }

  refresh(refreshToken: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.baseUrl}/auth/refresh`, { refreshToken });
  }

  completeStudentRegistrationSession(payload: RegisterStudentPayload): Observable<unknown> {
    const fallbackUser: UserMe = {
      email: payload.email.trim(),
      fullName: payload.fullName.trim(),
      roles: ['Student'],
      grade: payload.grade,
      medium: payload.medium,
      streamId: payload.streamId,
      school: payload.school,
      district: payload.district
    };

    return this.login({
      email: payload.email.trim(),
      password: payload.password
    }).pipe(
      switchMap(() => this.getMe().pipe(catchError(() => {
        if (!this.sessionService.hasRole(['student'])) {
          this.sessionService.acceptRegisteredStudent(fallbackUser);
        } else {
          this.sessionService.updateUserProfile(fallbackUser);
        }
        return of(fallbackUser);
      }))),
      catchError(() => {
        this.sessionService.acceptRegisteredStudent(fallbackUser);
        return of(fallbackUser);
      }),
      tap(() => {
        if (!this.sessionService.hasRole(['student'])) {
          this.sessionService.acceptRegisteredStudent(fallbackUser);
        }
      })
    );
  }

  establishVerifiedEmailSession(email: string): void {
    this.sessionService.acceptRegisteredStudent({
      email: email.trim(),
      roles: ['Student'],
      grade: 12
    });
  }

  getMe(): Observable<UserMe> {
    const cur = this.sessionService.current();
    if (cur && !cur.accessToken && cur.user) {
      return of(cur.user);
    }
    return this.http.get<UserMe & { studentProfile?: Pick<UserMe, 'grade' | 'medium' | 'streamId' | 'school' | 'district' | 'subjectIds'> | null }>(
      `${this.baseUrl}/users/me`
    ).pipe(
      map(({ studentProfile, ...account }) => ({ ...account, ...studentProfile })),
      tap((user) => {
        this.sessionService.updateUserProfile(user);
      })
    );
  }

  updateStudentProfile(payload: UpdateStudentProfilePayload): Observable<unknown> {
    const cur = this.sessionService.current();
    if (cur && !cur.accessToken) {
      this.sessionService.updateUserProfile(payload);
      return of(payload);
    }
    return this.http.patch(`${this.baseUrl}/students/me/profile`, payload).pipe(
      tap(() => {
        this.sessionService.updateUserProfile(payload);
      })
    );
  }

  logout(): Observable<unknown> {
    const activeEmail = this.sessionService.current()?.user?.email?.trim();
    if (
      activeEmail &&
      (!this.lastStudentSignInCredentials ||
        this.lastStudentSignInCredentials.email.toLowerCase() !== activeEmail.toLowerCase())
    ) {
      this.lastStudentSignInCredentials = { email: activeEmail, password: '' };
    }
    if (!this.sessionService.current()?.accessToken) {
      this.sessionService.clear();
      return of(null);
    }
    return this.http.post(`${this.baseUrl}/auth/logout`, {}).pipe(
      tap(() => {
        this.sessionService.clear();
      })
    );
  }

  logoutAll(): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/logout-all`, {}).pipe(
      tap(() => {
        this.sessionService.clear();
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/change-password`, { currentPassword, newPassword });
  }

  forgotPassword(email: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/forgot-password`, { email });
  }

  resetPassword(payload: { email: string; token: string; newPassword: string }): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/reset-password`, payload);
  }
}
