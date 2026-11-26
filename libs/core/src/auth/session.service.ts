import { Injectable, inject, signal } from '@angular/core';
import { APP_SETTINGS } from '../config/app-settings';
import { PortalRole, Session } from '@ur/models/session';
import { SessionLifecycle } from './session-lifecycle';
@Injectable({providedIn:'root'})
export class SessionService {
  readonly ended = inject(SessionLifecycle).ended;
  private readonly settings = inject(APP_SETTINGS);
  private readonly session = signal<Session | null>(null);
  private readonly preview = signal<PortalRole | null>(null);
  readonly current = this.session.asReadonly();
  readonly previewRole = this.preview.asReadonly();
  constructor() {
    if (!this.settings.production && this.settings.previewEnabled) {
      try { if (sessionStorage.getItem('ur-guru.teacher-preview-session') === 'teacher') this.preview.set('teacher'); } catch { /* Storage is optional. */ }
    }
  }
  enterPreview(role: PortalRole): void { if (!this.settings.production && this.settings.previewEnabled) {
    this.session.set(null); this.preview.set(role);
    try { if (role === 'teacher') sessionStorage.setItem('ur-guru.teacher-preview-session', role); else sessionStorage.removeItem('ur-guru.teacher-preview-session'); } catch { /* Storage is optional. */ }
  } }
  // Call ONLY after mapping the actual authenticated backend response.
  acceptBackendSession(session: Session): void { if (!session.accessToken.trim()) throw new Error('Missing access token'); this.preview.set(null); this.session.set(session); }
  clear(): void {
    this.session.set(null); this.preview.set(null);
    try { sessionStorage.removeItem('ur-guru.teacher-preview-session'); sessionStorage.removeItem('ur-guru.tutor-session.v1'); } catch { /* Clear memory regardless. */ }
    this.ended.next();
  }
  hasRole(roles: readonly PortalRole[]): boolean {
    const role = this.session()?.role ?? (!this.settings.production && this.settings.previewEnabled ? this.preview() : null);
    return role !== null && roles.includes(role);
  }
}
