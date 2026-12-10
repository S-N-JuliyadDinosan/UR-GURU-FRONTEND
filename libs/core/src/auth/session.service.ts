import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { APP_SETTINGS } from '../config/app-settings';
import { PortalRole, Session, UserMe } from '@ur/models/session';
import { SessionLifecycle } from './session-lifecycle';
import { TEACHER_SESSION_PORT } from './teacher-session-port';

const ACCESS_TOKEN_KEY = 'ur_guru_access_token';
const REFRESH_TOKEN_KEY = 'ur_guru_refresh_token';
const ROLE_KEY = 'ur_guru_user_role';
const USER_KEY = 'ur_guru_user_profile';
const EXPIRES_AT_UTC_KEY = 'ur_guru_expires_at_utc';
const PERSISTED_STAFF_ROLES: readonly PortalRole[] = [
  'admin',
  'hr',
  'academic-reviewer',
  'finance-reviewer',
  'operations',
];

export type SessionState =
  | 'initializing'
  | 'unauthenticated'
  | 'authenticated'
  | 'refreshing'
  | 'expired'
  | 'unavailable'
  | 'logging-out';
export function validTeacherSession(value: Session | null): value is Session {
  return (
    !!value &&
    value.role === 'teacher' &&
    typeof value.accessToken === 'string' &&
    !!value.accessToken.trim() &&
    !/[\s\u0000-\u001f\u007f]/.test(value.accessToken) &&
    typeof value.identity?.id === 'string' &&
    !!value.identity.id.trim() &&
    typeof value.identity.email === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.identity.email) &&
    (value.expiresAt === undefined ||
      (Number.isFinite(value.expiresAt) && value.expiresAt > Date.now()))
  );
}
@Injectable({ providedIn: 'root' })
export class SessionService implements OnDestroy {
  readonly ended = inject(SessionLifecycle).ended;
  private readonly settings = inject(APP_SETTINGS);
  private readonly port = inject(TEACHER_SESSION_PORT);
  private readonly session = signal<Session | null>(this.restoreStoredSession());
  private readonly preview = signal<PortalRole | null>(null);
  readonly current = this.session.asReadonly();
  readonly previewRole = this.preview.asReadonly();
  readonly state = signal<SessionState>(this.current() ? 'authenticated' : 'unauthenticated');
  readonly revocation = signal<'not-requested' | 'unconfirmed' | 'confirmed'>('not-requested');
  readonly renewalAvailable = !!this.port;
  private epoch = 0;
  private initialization?: Promise<void>;
  private renewal?: Promise<boolean>;
  private logoutRequest?: Promise<void>;
  private expiryTimer?: ReturnType<typeof setTimeout>;
  constructor() {
    if (!this.settings.production && this.settings.previewEnabled) {
      try {
        if (!this.current() && sessionStorage.getItem('ur-guru.teacher-preview-session') === 'teacher')
          this.preview.set('teacher');
      } catch {
        /* Optional storage. */
      }
    }
  }
  private restoreStoredSession(): Session | null {
    try {
      const rawRole = localStorage.getItem(ROLE_KEY) as PortalRole | null;
      const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY) ?? '';
      const userRaw = localStorage.getItem(USER_KEY);
      const user = userRaw ? JSON.parse(userRaw) : undefined;
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY) ?? undefined;
      const expiresAtUtc = localStorage.getItem(EXPIRES_AT_UTC_KEY) ?? undefined;

      if (rawRole === 'student') {
        if (!accessToken.trim() && !user) return null;
        return {
          role: 'student',
          accessToken,
          refreshToken,
          expiresAtUtc,
          user,
        };
      }

      if (rawRole && PERSISTED_STAFF_ROLES.includes(rawRole)) {
        if (!accessToken.trim()) return null;
        return {
          role: rawRole,
          accessToken,
          refreshToken,
          expiresAtUtc,
          user,
        };
      }

      return null;
    } catch {
      return null;
    }
  }

  private persistStoredSession(session: Session): void {
    try {
      localStorage.setItem(ROLE_KEY, session.role);
      if (session.accessToken?.trim()) localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
      else localStorage.removeItem(ACCESS_TOKEN_KEY);
      if (session.refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
      else localStorage.removeItem(REFRESH_TOKEN_KEY);
      if (session.expiresAtUtc) localStorage.setItem(EXPIRES_AT_UTC_KEY, session.expiresAtUtc);
      else localStorage.removeItem(EXPIRES_AT_UTC_KEY);
      if (session.user) localStorage.setItem(USER_KEY, JSON.stringify(session.user));
      else localStorage.removeItem(USER_KEY);
    } catch {
      /* Browser storage is optional. */
    }
  }

  acceptRegisteredStudent(user: UserMe): void {
    if (this.current()?.role === 'teacher' || this.previewRole() === 'teacher') {
      this.clear();
    } else {
      this.epoch++;
      clearTimeout(this.expiryTimer);
    }
    const next: Session = {
      role: 'student',
      accessToken: '',
      user,
    };
    this.preview.set(null);
    this.session.set(next);
    this.state.set('authenticated');
    this.persistStoredSession(next);
  }

  updateStudentTokens(owner: Session, accessToken: string, refreshToken: string, expiresAtUtc: string): Session | undefined {
    const current = this.current();
    if (
      current?.role !== 'student' ||
      current.accessToken !== owner.accessToken ||
      current.refreshToken !== owner.refreshToken ||
      !accessToken?.trim()
    ) return;
    const next = { ...current, accessToken, refreshToken: refreshToken || current.refreshToken, expiresAtUtc };
    this.session.set(next);
    this.persistStoredSession(next);
    return next;
  }

  updateUserProfile(user: Partial<UserMe>): void {
    const current = this.current();
    if (!current) return;
    const next = { ...current, user: { ...current.user, ...user } };
    this.session.set(next);
    if (current.role !== 'teacher') {
      this.persistStoredSession(next);
    }
  }

  initialize(): Promise<void> {
    if (this.current()) return Promise.resolve();
    if (this.initialization) return this.initialization;
    const epoch = this.epoch;
    this.state.set('initializing');
    const operation = (async () => {
      if (!this.port) {
        this.state.set('unavailable');
        return;
      }
      try {
        const restored = await this.port.restore();
        if (epoch !== this.epoch) return;
        if (!restored) {
          this.state.set('unauthenticated');
          return;
        }
        if (!validTeacherSession(restored)) throw new Error('Invalid session');
        if (!this.previewRole() && this.hasMatchingTutorDraft(restored)) {
          this.setBackendSession(restored);
        } else {
          this.acceptBackendSession(restored);
        }
      } catch {
        if (epoch === this.epoch) {
          this.state.set('unavailable');
        }
      }
    })();
    this.initialization = operation;
    void operation.finally(() => {
      if (this.initialization === operation) this.initialization = undefined;
    });
    return operation;
  }
  private hasMatchingTutorDraft(session: Session): boolean {
    try {
      const email = JSON.parse(sessionStorage.getItem('ur-guru.tutor-session.v1') ?? 'null')?.registration?.email;
      return typeof email === 'string' && email.trim().toLowerCase() === session.identity?.email.toLowerCase();
    } catch {
      return false;
    }
  }
  enterPreview(role: PortalRole): void {
    if (this.settings.production || !this.settings.previewEnabled) return;
    this.clear();
    this.preview.set(role);
    try {
      if (role === 'teacher') sessionStorage.setItem('ur-guru.teacher-preview-session', role);
    } catch {
      /* Optional storage. */
    }
  }
  // Only confirmed backend mappings may call this; role/storage flags are never proof.
  acceptBackendSession(session: Session): void {
    if (
      typeof session?.accessToken !== 'string' ||
      !session.accessToken.trim() ||
      (session.role === 'teacher' && !validTeacherSession(session))
    )
      throw new Error('Invalid session');
    if (
      session.role === 'teacher' ||
      this.current()?.role === 'teacher' ||
      this.previewRole() === 'teacher'
    )
      this.clear();
    else {
      this.epoch++;
      clearTimeout(this.expiryTimer);
    }
    this.setBackendSession(session);
  }
  private setBackendSession(session: Session): void {
    this.preview.set(null);
    this.session.set(session);
    this.state.set('authenticated');
    if (session.role !== 'teacher') this.persistStoredSession(session);
    this.armExpiry(session);
  }
  private armExpiry(session: Session): void {
    if (session.expiresAt === undefined) return;
    const remaining = session.expiresAt - Date.now();
    if (remaining <= 0) {
      this.expire(session);
      return;
    }
    // Browser timer maximum only, not an invented session lifetime.
    this.expiryTimer = setTimeout(
      () => {
        if (this.current() !== session) return;
        if (session.expiresAt! > Date.now()) this.armExpiry(session);
        else this.expire(session);
      },
      Math.min(remaining, 2147483647),
    );
  }
  refresh(): Promise<boolean> {
    if (this.renewal) return this.renewal;
    const previous = this.current(),
      epoch = this.epoch;
    if (!this.port || !previous || previous.role !== 'teacher') return Promise.resolve(false);
    this.state.set('refreshing');
    const operation = (async () => {
      try {
        const next = await this.port!.refresh(previous);
        if (epoch !== this.epoch || this.current() !== previous) return false;
        if (
          !validTeacherSession(next) ||
          next.identity!.id !== previous.identity?.id ||
          next.identity!.email.toLowerCase() !== previous.identity?.email.toLowerCase()
        )
          throw new Error('Invalid renewal');
        clearTimeout(this.expiryTimer);
        this.session.set(next);
        this.state.set('authenticated');
        this.armExpiry(next);
        return true;
      } catch {
        if (epoch === this.epoch) this.expire(previous);
        return false;
      }
    })();
    this.renewal = operation;
    void operation.finally(() => {
      if (this.renewal === operation) this.renewal = undefined;
    });
    return operation;
  }
  expire(expected: Session): void {
    if (this.current() !== expected) return;
    this.clear();
    this.state.set('expired');
  }
  logout(): Promise<void> {
    if (this.logoutRequest) return this.logoutRequest;
    const previous = this.current();
    this.clear();
    const epoch = this.epoch;
    this.revocation.set('unconfirmed');
    this.state.set('logging-out');
    const operation = (async () => {
      let confirmed = false;
      try {
        if (previous?.role === 'teacher' && this.port) {
          await this.port.revoke(previous);
          confirmed = true;
        }
      } catch {
        /* Local sign-out complete; server revocation unconfirmed. */
      }
      if (epoch === this.epoch) {
        this.revocation.set(confirmed ? 'confirmed' : 'unconfirmed');
        this.state.set('unauthenticated');
      }
    })();
    this.logoutRequest = operation;
    void operation.finally(() => {
      if (this.logoutRequest === operation) this.logoutRequest = undefined;
    });
    return operation;
  }
  clear(): void {
    this.epoch++;
    clearTimeout(this.expiryTimer);
    this.initialization = undefined;
    this.renewal = undefined;
    this.logoutRequest = undefined;
    this.session.set(null);
    this.preview.set(null);
    this.state.set('unauthenticated');
    this.revocation.set('not-requested');
    try {
      sessionStorage.removeItem('ur-guru.teacher-preview-session');
      sessionStorage.removeItem('ur-guru.tutor-session.v1');
      sessionStorage.removeItem('ur-guru.tutor-assets-session');
      for (const key of Object.keys(sessionStorage).filter((key) =>
        key.startsWith('ur-guru.tutor-state.'),
      ))
        sessionStorage.removeItem(key);
      for (const key of Object.keys(localStorage).filter((key) =>
        key.startsWith('ur-guru.teacher-preview.'),
      ))
        localStorage.removeItem(key);
    } catch {
      /* Clear memory regardless. */
    }
    try {
      for (const key of [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, ROLE_KEY, USER_KEY, EXPIRES_AT_UTC_KEY])
        localStorage.removeItem(key);
    } catch {
      /* Clear memory regardless. */
    }
    this.ended.next();
  }
  hasRole(roles: readonly PortalRole[]): boolean {
    const session = this.current();
    if (session?.role === 'teacher' && !validTeacherSession(session)) {
      return false;
    }
    if (session) {
      if (roles.includes(session.role)) return true;
      const normalizedUserRoles = (session.user?.roles ?? []).map((r) => r.trim().toLowerCase());
      return roles.some((r) => normalizedUserRoles.includes(r));
    }
    const preview =
      !this.settings.production && this.settings.previewEnabled ? this.preview() : null;
    return preview !== null && roles.includes(preview);
  }
  ngOnDestroy(): void {
    clearTimeout(this.expiryTimer);
    this.epoch++;
  }
}
