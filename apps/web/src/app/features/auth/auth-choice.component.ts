import { TranslocoPipe } from '@jsverse/transloco';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-choice',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="content-wrap">
        <a class="back-link" routerLink="/auth/welcome">{{ 'back' | transloco }}</a>

        <div style="text-align: center; padding: 18px 0 24px;">
          <img class="big-logo" src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" style="width: 118px; height: 118px; object-fit: contain; margin: 0 auto 14px; border-radius: 24px; background: #ffffff; padding: 6px; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);">
          <h2 class="a-title">{{ 'choiceTitle' | transloco }}</h2>
          <p class="a-sub">{{ 'choiceHint' | transloco }}</p>
        </div>

        <button type="button" class="btn" (click)="goToRegister()">{{ 'createAccount' | transloco }}</button>
        <div style="height: 12px;"></div>
        <button type="button" class="btn secondary" (click)="goToLogin()">{{ 'alreadyAccount' | transloco }}</button>

        <p class="hint centered" style="margin-top: 24px; text-align: center; color: #64748b; font-size: 13px;">
          By continuing you can review our terms and privacy information.
        </p>
      </div>
    </main>
  `,
  styles: [`
    .page-container {
      display: block;
    }
    .content-wrap {
      width: min(100%, 480px);
      margin: 0 auto;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      margin-bottom: 6px;
      color: #173de0;
      font-size: .875rem;
      font-weight: 700;
      text-decoration: none;
    }
  `]
})
export class AuthChoiceComponent {
  constructor(private router: Router) {}

  goToRegister(): void {
    this.router.navigate(['/student/register']);
  }

  goToLogin(): void {
    this.router.navigate(['/student/login']);
  }
}
