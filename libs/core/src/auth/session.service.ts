import { Injectable, inject, signal } from '@angular/core';
import { APP_SETTINGS } from '../config/app-settings';
import { PortalRole, Session, UserMe } from '@ur/models/session';

const ACCESS_TOKEN_KEY = 'ur_guru_access_token';
const REFRESH_TOKEN_KEY = 'ur_guru_refresh_token';
const ROLE_KEY = 'ur_guru_user_role';
const USER_KEY = 'ur_guru_user_profile';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly settings = inject(APP_SETTINGS);
  private readonly session = signal<Session | null>(this.loadInitialSession());
  private readonly preview = signal<PortalRole | null>(null);

  readonly current = this.session.asReadonly();
  readonly previewRole = this.preview.asReadonly();

  private loadInitialSession(): Session | null {
    try {
      const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      const role = localStorage.getItem(ROLE_KEY) as PortalRole;
      const userJson = localStorage.getItem(USER_KEY);
      const user = userJson ? JSON.parse(userJson) : undefined;

      if (role && (accessToken || user)) {
        return {
          role,
          accessToken: accessToken || '',
          refreshToken: refreshToken || undefined,
          user
        };
      }
    } catch (_) {}
    return null;
  }

  enterPreview(role: PortalRole): void {
    if (!this.settings.production && this.settings.previewEnabled) {
      this.session.set(null);
      this.preview.set(role);
    }
  }

  acceptRegisteredStudent(user: UserMe): void {
    this.preview.set(null);
    this.session.set({
      role: 'student',
      accessToken: '',
      user
    });

    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.setItem(ROLE_KEY, 'student');
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (_) {}
  }

  acceptBackendSession(session: Session): void {
    if (!session.accessToken?.trim()) {
      throw new Error('Missing access token');
    }
    this.preview.set(null);
    this.session.set(session);

    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
      localStorage.setItem(ROLE_KEY, session.role);
      if (session.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
      }
      if (session.user) {
        localStorage.setItem(USER_KEY, JSON.stringify(session.user));
      }
    } catch (_) {}
  }

  updateTokens(accessToken: string, refreshToken?: string): void {
    const cur = this.session();
    if (!cur) return;
    const updated: Session = {
      ...cur,
      accessToken,
      refreshToken: refreshToken ?? cur.refreshToken
    };
    this.session.set(updated);
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
    } catch (_) {}
  }

  updateUserProfile(user: Partial<UserMe>): void {
    const cur = this.session();
    if (!cur) return;
    const updatedUser: UserMe = { ...(cur.user || {}), ...user };
    const updatedSession: Session = { ...cur, user: updatedUser };
    this.session.set(updatedSession);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    } catch (_) {}
  }

  getRefreshToken(): string | null {
    return this.session()?.refreshToken ?? localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  clear(): void {
    this.session.set(null);
    this.preview.set(null);
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(ROLE_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (_) {}
  }

  hasRole(roles: readonly PortalRole[]): boolean {
    const role = this.session()?.role ?? (!this.settings.production && this.settings.previewEnabled ? this.preview() : null);
    return role !== null && roles.includes(role);
  }
}
