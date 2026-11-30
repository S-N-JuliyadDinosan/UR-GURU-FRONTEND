import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { APP_SETTINGS } from '../config/app-settings';
import { SessionService } from './session.service';
import { UserMe } from '@ur/models/session';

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

  private get baseUrl(): string {
    return this.settings.apiBaseUrl.replace(/\/$/, '');
  }

  registerStudent(payload: RegisterStudentPayload): Observable<unknown> {
    this.sessionService.clear();
    return this.http.post(`${this.baseUrl}/auth/register/student`, payload).pipe(
      tap(() => {
        this.pendingRegistration = {
          ...payload,
          email: payload.email.trim(),
          fullName: payload.fullName.trim()
        };
      })
    );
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

  resendVerification(email: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/resend-verification`, { email });
  }

  login(payload: LoginPayload): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.baseUrl}/auth/login`, payload).pipe(
      tap((res) => {
        this.sessionService.acceptBackendSession({
          role: 'student',
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
          expiresAtUtc: res.expiresAtUtc,
          user: {
            email: payload.email
          }
        });
      })
    );
  }

  refresh(refreshToken: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.baseUrl}/auth/refresh`, { refreshToken }).pipe(
      tap((res) => {
        this.sessionService.updateTokens(res.accessToken, res.refreshToken);
      })
    );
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

  forgotPassword(email: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/forgot-password`, { email });
  }

  resetPassword(payload: { email: string; token: string; newPassword: string }): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/reset-password`, payload);
  }
}
