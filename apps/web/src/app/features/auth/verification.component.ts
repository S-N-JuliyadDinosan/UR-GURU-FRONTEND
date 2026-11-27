import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-verification',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <h2 class="a-title">Verify your account</h2>
      <p class="a-sub">Enter the six-digit verification code.</p>

      <div class="demo-disclosure" style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; border-radius: 8px; padding: 10px 14px; font-size: 12px; margin: 16px 0;">
        Prototype only: no SMS is sent. 
        <button *ngIf="!demoRevealed" type="button" (click)="demoRevealed = true" style="background:none; border:none; color:#2563eb; text-decoration:underline; font-size:12px; cursor:pointer; padding:0; margin-left:4px;">
          Reveal demo code
        </button>
        <span *ngIf="demoRevealed" style="margin-left: 6px;">Demo code: <b>123456</b></span>
      </div>

      <div class="field otp-field" style="margin: 28px 0;">
        <input 
          type="text" 
          inputmode="numeric" 
          maxlength="6" 
          [(ngModel)]="otpCode" 
          placeholder="Enter 6-digit code"
          style="width: 100%; box-sizing: border-box; text-align: center; letter-spacing: 8px; font-size: 24px; font-weight: 700; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px;">
      </div>

      <p class="hint centered" style="text-align: center; font-size: 13px; color: #64748b; margin-bottom: 24px;">
        Didn’t get a code? <span style="color: #2563eb; cursor: pointer; text-decoration: underline;" (click)="resendCode()">Resend securely</span>
      </p>

      <button type="button" class="btn" (click)="verifyAndContinue()">Verify and continue →</button>

      <p class="hint centered" style="text-align: center; font-size: 12px; color: #94a3b8; margin-top: 16px;">
        This is a UI demonstration, not real account verification.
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
export class VerificationComponent {
  otpCode = '';
  demoRevealed = false;

  constructor(private router: Router) {}

  resendCode(): void {
    alert('Code resent! Demo code is 123456');
  }

  verifyAndContinue(): void {
    this.router.navigate(['/auth/guardian']);
  }
}
