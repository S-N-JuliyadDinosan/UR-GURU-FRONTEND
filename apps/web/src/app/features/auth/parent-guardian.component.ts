import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'app-parent-guardian',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <h2 class="a-title">{{ 'guardianTitle' | transloco }}</h2>
      <p class="a-sub">{{ 'guardianHint' | transloco }}</p>

      <section class="card soft" style="margin: 16px 0 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px;">
        <p class="hint" style="margin: 0; font-size: 13px; color: #64748b;">
          Both fields are optional. A contact number must be a valid Sri Lankan mobile number when provided.
        </p>
      </section>

      <div class="form-group" style="margin-bottom: 14px;">
        <label class="label" for="guardianName" style="display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px;">{{ 'guardianName' | transloco }}</label>
        <div class="field">
          <input id="guardianName" [(ngModel)]="guardianName" type="text" [placeholder]="'fullName' | transloco" autocomplete="off" style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px;">
        </div>
      </div>

      <div class="form-group" style="margin-bottom: 24px;">
        <label class="label" for="guardianMobile" style="display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px;">{{ 'guardianPhone' | transloco }}</label>
        <div class="field">
          <input id="guardianMobile" [(ngModel)]="guardianMobile" type="text" placeholder="+94 7X XXX XXXX" autocomplete="off" style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px;">
        </div>
      </div>

      <button type="button" class="btn" (click)="continueToAcademicSetup()">{{ 'guardianContinue' | transloco }}</button>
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
export class ParentGuardianComponent {
  private readonly session = inject(SessionService);
  guardianName = '';
  guardianMobile = '';

  constructor(private router: Router) {}

  continueToAcademicSetup(): void {
    const target = this.session.hasRole(['student']) ? '/student/onboarding' : '/student/login';
    void this.router.navigate([target]);
  }
}
