import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { UserMe } from '@ur/models/session';
import { AdminApiService } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-staff-account',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageHeaderComponent, AdminStatusBadgeComponent],
  template: `
    <ur-admin-page-header
      title="My Staff Account"
      subtitle="Signed-in identity, password update, and session controls."
    />

    <div class="adm-grid-2">
      <section class="adm-card stack">
        <h2>Account Identity</h2>
        @if (me(); as m) {
          <dl class="kv-list">
            <dt>Full Name</dt><dd>{{ m.fullName || '—' }}</dd>
            <dt>Email</dt><dd>{{ m.email || '—' }}</dd>
            <dt>User ID</dt><dd><code>{{ m.userId || '—' }}</code></dd>
            <dt>Roles</dt><dd>{{ m.roles?.join(', ') || session.current()?.role }}</dd>
            <dt>Session</dt><dd><ur-admin-status-badge label="Authenticated" tone="success" /></dd>
          </dl>
        } @else {
          <p class="muted">{{ session.previewRole() ? 'Preview mode active (no live backend identity).' : 'Loading account details...' }}</p>
        }

        <div class="session-actions">
          <button type="button" class="adm-btn danger" [disabled]="!!session.previewRole() || busy()" (click)="revokeAllSessions()">
            Sign out all sessions
          </button>
        </div>
      </section>

      <section class="adm-card stack">
        <h2>Change Password</h2>
        <form class="stack" (ngSubmit)="changePassword()">
          <label>
            <span>Current Password</span>
            <input class="adm-input" type="password" [(ngModel)]="currentPassword" name="currentPassword" required autocomplete="current-password" />
          </label>
          <label>
            <span>New Password</span>
            <input class="adm-input" type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="8" autocomplete="new-password" />
          </label>
          @if (pwErr()) {
            <p class="err" role="alert">{{ pwErr() }}</p>
          }
          @if (pwOk()) {
            <p class="ok" role="status">{{ pwOk() }}</p>
          }
          <button type="submit" class="adm-btn primary" [disabled]="!!session.previewRole() || busy() || !currentPassword || newPassword.length < 8">
            Update Password
          </button>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .stack { display: grid; gap: 12px; align-content: start; }
    .stack h2 { margin: 0; font-size: 18px; }
    .stack label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .kv-list { display: grid; grid-template-columns: 120px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; }
    .muted { margin: 0; font-size: 13px; color: #64748b; }
    .err { margin: 0; color: #b91c1c; font-size: 13px; }
    .ok { margin: 0; color: #065f46; font-size: 13px; font-weight: 600; }
  `],
})
export class StaffAccountComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(AdminApiService);
  readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly me = signal<UserMe | null>(null);
  readonly busy = signal(false);
  readonly pwErr = signal('');
  readonly pwOk = signal('');

  currentPassword = '';
  newPassword = '';

  ngOnInit(): void {
    if (!this.session.previewRole()) {
      this.auth.getMe().subscribe({
        next: (u) => this.me.set(u),
      });
    }
  }

  changePassword(): void {
    this.busy.set(true);
    this.pwErr.set('');
    this.pwOk.set('');
    this.api.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.busy.set(false);
        this.currentPassword = '';
        this.newPassword = '';
        this.pwOk.set('Password updated successfully.');
      },
      error: (err) => {
        this.busy.set(false);
        this.pwErr.set(err?.error?.detail || err?.error?.error || 'Failed to update password.');
      },
    });
  }

  revokeAllSessions(): void {
    this.busy.set(true);
    this.api.logoutAll().subscribe({
      next: () => {
        this.busy.set(false);
        this.session.clear();
        void this.router.navigate(['/login'], { replaceUrl: true });
      },
      error: () => {
        this.busy.set(false);
      },
    });
  }
}
