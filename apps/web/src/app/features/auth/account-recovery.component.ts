import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@ur/core/auth/auth.service';

@Component({
  selector: 'app-account-recovery',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <h2 class="a-title">{{ 'recoverTitle' | transloco }}</h2>
      <p class="a-sub">{{ 'recoverHint' | transloco }}</p>

      @if (step === 'request') {
        <div class="form-group" style="margin-bottom: 16px;">
          <label class="label" for="contact">{{ 'registeredEmail' | transloco }}</label>
          <div class="field">
            <input id="contact" [(ngModel)]="contact" type="email" [placeholder]="'enterEmail' | transloco" autocomplete="email">
          </div>
        </div>

        <section class="card soft" style="margin-bottom: 18px;">
          <b style="font-size: 13px;">{{ 'securityFirst' | transloco }}</b>
          <p class="hint" style="margin: 4px 0 0;">
            {{ 'recoverySecurity' | transloco }}
          </p>
        </section>

        @if (errorMsg) {
          <div class="card danger" style="margin-bottom: 12px; padding: 10px 12px; font-size: 12px; color: #b91c1c;">
            {{ errorMsg }}
          </div>
        }

        <button type="button" class="btn" [disabled]="isSubmitting" (click)="sendInstructions()">
          {{ (isSubmitting ? 'sending' : 'sendRecovery') | transloco }}
        </button>
      } @else if (step === 'reset') {
        <div class="card soft" style="margin-bottom: 14px; font-size: 12px;">
          {{ 'recoverySent' | transloco: { email: contact } }}
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label class="label" for="token">{{ 'resetCode' | transloco }}</label>
          <div class="field">
            <input id="token" [(ngModel)]="token" type="text" [placeholder]="'enterResetCode' | transloco">
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label class="label" for="newPassword">{{ 'newPassword' | transloco }}</label>
          <div class="field">
            <input id="newPassword" [(ngModel)]="newPassword" type="password" [placeholder]="'eightCharacters' | transloco">
          </div>
        </div>

        @if (errorMsg) {
          <div class="card danger" style="margin-bottom: 12px; padding: 10px 12px; font-size: 12px; color: #b91c1c;">
            {{ errorMsg }}
          </div>
        }

        <button type="button" class="btn" [disabled]="isSubmitting" (click)="submitReset()">
          {{ (isSubmitting ? 'resetting' : 'resetPassword') | transloco }}
        </button>
      } @else {
        <div class="card green" style="margin-bottom: 16px;">
          <b>{{ 'passwordUpdated' | transloco }}</b>
          <p class="hint" style="margin: 4px 0 0;">{{ 'passwordReset' | transloco }}</p>
        </div>
        <button type="button" class="btn" (click)="goToLogin()">{{ 'signInContinue' | transloco }}</button>
      }

      <p class="hint centered" style="text-align: center; font-size: 13px; color: #64748b; margin-top: 20px;">
        {{ 'remembered' | transloco }} <span class="linklike" (click)="goToLogin()">{{ 'signIn' | transloco }}</span>
      </p>
    </main>
  `,
  styles: [`
    .page-container {
      max-width: 480px;
      margin: 0 auto;
      min-height: 100vh;
      padding: 32px 20px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
  `]
})
export class AccountRecoveryComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  contact = '';
  token = '';
  newPassword = '';
  step: 'request' | 'reset' | 'done' = 'request';
  isSubmitting = false;
  errorMsg: string | null = null;

  sendInstructions(): void {
    const email = this.contact.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.errorMsg = 'Please enter a valid registered email address.';
      return;
    }
    this.isSubmitting = true;
    this.errorMsg = null;
    this.authService.forgotPassword(email).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.step = 'reset';
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMsg = err?.error?.error || err?.error?.message || 'Could not send recovery instructions. Please try again.';
      }
    });
  }

  submitReset(): void {
    if (!this.token.trim() || this.newPassword.length < 8) {
      this.errorMsg = 'Enter the reset code and a password of at least 8 characters.';
      return;
    }
    this.isSubmitting = true;
    this.errorMsg = null;
    this.authService.resetPassword({
      email: this.contact.trim(),
      token: this.token.trim(),
      newPassword: this.newPassword
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.step = 'done';
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMsg = err?.error?.error || err?.error?.message || 'Password reset failed. Check your code and try again.';
      }
    });
  }

  goToLogin(): void {
    void this.router.navigate(['/auth/login']);
  }
}
