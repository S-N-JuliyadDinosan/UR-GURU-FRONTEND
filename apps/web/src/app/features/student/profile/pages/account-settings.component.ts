import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-account-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, ProtoScreenRendererComponent],
  template: `
    <!-- Top Mode Switcher Bar matching Prototype Screen IDs -->
    <div class="proto-screen-selector">
      <div class="screen-tabs">
        <button [class.active]="activeSubScreen === 'AC-01'" (click)="setSubScreen('AC-01')">AC-01 Settings</button>
        <button [class.active]="activeSubScreen === 'AC-02'" (click)="setSubScreen('AC-02')">AC-02 Language & Accessibility</button>
        <button [class.active]="activeSubScreen === 'AC-03'" (click)="setSubScreen('AC-03')">AC-03 Security & Privacy</button>
        <button [class.active]="activeSubScreen === 'AC-04'" (click)="setSubScreen('AC-04')">AC-04 Account Closure</button>
      </div>
    </div>

    @if (activeSubScreen === 'AC-03') {
      <section class="security-actions-card" aria-label="Security actions">
        <div class="sec-head">
          <h3>Password &amp; Active Sessions</h3>
          @if (isPreviewMode()) {
            <span class="sec-badge">Preview mode (sign in to update)</span>
          }
        </div>
        <form class="sec-form" (ngSubmit)="submitChangePassword()">
          <label>
            <span>Current password</span>
            <input type="password" [(ngModel)]="currentPassword" name="currentPassword" required autocomplete="current-password" />
          </label>
          <label>
            <span>New password</span>
            <input type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="8" autocomplete="new-password" />
          </label>
          <div class="sec-buttons">
            <button type="submit" class="btn-primary" [disabled]="savingPassword() || isPreviewMode()">
              {{ savingPassword() ? 'Updating...' : 'Update password' }}
            </button>
            <button type="button" class="btn-danger" [disabled]="loggingOutAll() || isPreviewMode()" (click)="signOutAllDevices()">
              {{ loggingOutAll() ? 'Signing out...' : 'Sign out all devices' }}
            </button>
          </div>
          @if (statusMessage()) {
            <p class="sec-msg" [class.error]="statusError()">{{ statusMessage() }}</p>
          }
        </form>
      </section>
    }

    <!-- Render Prototype-Exact Screen -->
    <ur-proto-screen-renderer [screenId]="activeSubScreen"></ur-proto-screen-renderer>
  `,
  styles: [`
    .proto-screen-selector {
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      padding: 8px 16px;
      display: flex;
      justify-content: center;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .screen-tabs {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      max-width: 100%;
    }
    .screen-tabs button {
      padding: 8px 12px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 999px;
      font-size: .8rem;
      font-weight: 600;
      color: #475569;
      cursor: pointer;
      max-inline-size: 100%;
      transition: all 0.15s;
    }
    .screen-tabs button.active {
      background: #0d47ff;
      color: #ffffff;
      border-color: #0d47ff;
    }
    .security-actions-card {
      max-width: 720px;
      margin: 16px auto 0;
      padding: 16px 20px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }
    .sec-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }
    .sec-head h3 {
      margin: 0;
      font-size: 15px;
      color: #0f172a;
    }
    .sec-badge {
      font-size: 11px;
      font-weight: 600;
      color: #92400e;
      background: #fef3c7;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .sec-form {
      display: grid;
      gap: 10px;
    }
    .sec-form label {
      display: grid;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      color: #334155;
    }
    .sec-form input {
      padding: 8px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 13px;
    }
    .sec-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 4px;
    }
    .btn-primary {
      padding: 8px 14px;
      border: none;
      border-radius: 8px;
      background: #0d47ff;
      color: #fff;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-danger {
      padding: 8px 14px;
      border: 1px solid #fecaca;
      border-radius: 8px;
      background: #fef2f2;
      color: #b91c1c;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-primary:disabled, .btn-danger:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    .sec-msg {
      margin: 4px 0 0;
      font-size: 12px;
      color: #166534;
    }
    .sec-msg.error {
      color: #b91c1c;
    }
  `]
})
export class AccountSettingsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);

  activeSubScreen: 'AC-01' | 'AC-02' | 'AC-03' | 'AC-04' = 'AC-01';
  currentPassword = '';
  newPassword = '';
  readonly savingPassword = signal(false);
  readonly loggingOutAll = signal(false);
  readonly statusMessage = signal('');
  readonly statusError = signal(false);

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['screen']) {
        this.activeSubScreen = params['screen'] as any;
      }
    });
  }

  setSubScreen(screen: any): void {
    this.activeSubScreen = screen;
  }

  submitChangePassword(): void {
    if (this.isPreviewMode() || this.savingPassword() || !this.currentPassword || !this.newPassword) return;
    this.savingPassword.set(true);
    this.statusMessage.set('');
    this.statusError.set(false);
    this.auth.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.currentPassword = '';
        this.newPassword = '';
        this.statusMessage.set('Password updated successfully.');
      },
      error: (err) => {
        this.savingPassword.set(false);
        this.statusError.set(true);
        this.statusMessage.set(err?.error?.error || err?.error?.detail || err?.error?.message || 'Unable to update password.');
      },
    });
  }

  signOutAllDevices(): void {
    if (this.isPreviewMode() || this.loggingOutAll()) return;
    this.loggingOutAll.set(true);
    this.statusMessage.set('');
    this.statusError.set(false);
    this.auth.logoutAll().subscribe({
      next: () => {
        this.loggingOutAll.set(false);
        void this.router.navigateByUrl('/student/login');
      },
      error: (err) => {
        this.loggingOutAll.set(false);
        this.statusError.set(true);
        this.statusMessage.set(err?.error?.message || 'Unable to sign out all devices.');
      },
    });
  }
}
