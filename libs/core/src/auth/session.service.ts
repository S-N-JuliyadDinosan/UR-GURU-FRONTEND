import { Injectable, inject, signal } from '@angular/core';
import { APP_SETTINGS } from '../config/app-settings';
import { PortalRole, Session } from '@ur/models/session';
@Injectable({providedIn:'root'})
export class SessionService {
  private readonly settings = inject(APP_SETTINGS);
  private readonly session = signal<Session | null>(null);
  private readonly preview = signal<PortalRole | null>(null);
  readonly current = this.session.asReadonly();
  readonly previewRole = this.preview.asReadonly();
  enterPreview(role: PortalRole): void { if (!this.settings.production && this.settings.previewEnabled) { this.session.set(null); this.preview.set(role); } }
  // Call ONLY after mapping the actual authenticated backend response.
  acceptBackendSession(session: Session): void { if (!session.accessToken.trim()) throw new Error('Missing access token'); this.preview.set(null); this.session.set(session); }
  clear(): void { this.session.set(null); this.preview.set(null); }
  hasRole(roles: readonly PortalRole[]): boolean {
    const role = this.session()?.role ?? (!this.settings.production && this.settings.previewEnabled ? this.preview() : null);
    return role !== null && roles.includes(role);
  }
}
