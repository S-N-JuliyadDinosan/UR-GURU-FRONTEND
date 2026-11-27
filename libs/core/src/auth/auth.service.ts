import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, tap } from 'rxjs';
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

  private get baseUrl(): string {
    return this.settings.apiBaseUrl.replace(/\/$/, '');
  }

  registerStudent(payload: RegisterStudentPayload): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/auth/register/student`, payload);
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

  getMe(): Observable<UserMe> {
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
    return this.http.patch(`${this.baseUrl}/students/me/profile`, payload).pipe(
      tap(() => {
        this.sessionService.updateUserProfile(payload);
      })
    );
  }

  logout(): Observable<unknown> {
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
