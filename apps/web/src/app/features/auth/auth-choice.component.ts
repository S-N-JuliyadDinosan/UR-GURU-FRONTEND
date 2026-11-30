import { TranslocoPipe } from '@jsverse/transloco';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-auth-choice',
  standalone: true,
  imports: [CommonModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div style="text-align: center; padding: 25px 0 24px;">
        <img class="big-logo" src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" style="width: 110px; height: 110px; object-fit: contain; margin: 0 auto 16px;">
        <h2 class="a-title">{{ 'choiceTitle' | transloco }}</h2>
        <p class="a-sub">{{ 'choiceHint' | transloco }}</p>
      </div>

      <button type="button" class="btn" (click)="goToRegister()">{{ 'createAccount' | transloco }}</button>
      <div style="height: 12px;"></div>
      <button type="button" class="btn secondary" (click)="goToLogin()">{{ 'alreadyAccount' | transloco }}</button>

      <p class="hint centered" style="margin-top: 24px; text-align: center; color: #64748b; font-size: 13px;">
        By continuing you can review our terms and privacy information.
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
export class AuthChoiceComponent {
  constructor(private router: Router) {}

  goToRegister(): void {
    this.router.navigate(['/student/register']);
  }

  goToLogin(): void {
    this.router.navigate(['/student/login']);
  }
}
