import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole } from '@ur/models/session';

@Component({
  selector: 'ur-login',
  imports: [TranslocoPipe],
  styleUrl: './login.styles.scss',
  template: `
    <main class="welcome-page">
      <svg class="welcome-top-wave" viewBox="0 0 390 154" preserveAspectRatio="none" aria-hidden="true">
        <path d="M187 0H390V142C328 115 290 48 187 0Z" fill="#86D6FF" opacity=".48"></path>
        <path d="M261 0H390V121C351 102 330 43 261 0Z" fill="#18A9F5" opacity=".4"></path>
      </svg>

      <div class="welcome-intro">
        <div class="welcome-kicker">{{ 'login.kicker' | transloco }}</div>
        <img class="welcome-logo" src="/assets/ur-guru-logo-clean.png" alt="UR GURU logo" />
        <h1 class="welcome-title">
          {{ 'login.titleLine1' | transloco }}
          <span>{{ 'login.titleLine2' | transloco }}</span>
        </h1>
        <p class="welcome-description">{{ 'login.description' | transloco }}</p>
      </div>

      <div class="welcome-art">
        <img src="/assets/ur-guru-welcome-books.png" alt="Graduation cap on books with a lightbulb" />
      </div>

      <div class="welcome-actions">
        @if (settings.previewEnabled && !settings.production) {
          <div class="btn-row">
            <button type="button" class="welcome-button" (click)="preview('student')">
              {{ 'login.studentPreview' | transloco }}
            </button>
            <button type="button" class="welcome-button secondary" (click)="preview('teacher')">
              {{ 'login.teacherPreview' | transloco }}
            </button>
          </div>
          <div class="preview-note">{{ 'login.previewNote' | transloco }}</div>
        } @else {
          <div class="preview-note">{{ 'login.notConfigured' | transloco }}</div>
        }

        <div class="welcome-curriculum">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path d="m2 11 14-6 14 6-14 6-14-6Z" stroke="#1263E9" stroke-width="2.4" stroke-linejoin="round"></path>
            <path d="M7 14v9c5 4 13 4 18 0v-9" stroke="#1263E9" stroke-width="2.4" stroke-linejoin="round"></path>
            <path d="M29 12v11" stroke="#E9A800" stroke-width="2" stroke-linecap="round"></path>
            <circle cx="29" cy="25" r="2" fill="#F4B600"></circle>
          </svg>
          <span>{{ 'login.curriculum' | transloco }}</span>
        </div>
      </div>

      <svg class="welcome-bottom-wave" viewBox="0 0 390 92" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 31C96 12 154 105 265 69c50-16 76-52 125-51v74H0Z" fill="#8DD3FF"></path>
        <path d="M0 52c90-20 162 88 270 46 47-18 77-47 120-43v37H0Z" fill="#2099F5"></path>
        <path d="M0 69c95-20 151 65 253 39 67-17 85-48 137-51v35H0Z" fill="#0756DF"></path>
      </svg>
    </main>
  `,
})
export class LoginComponent {
  readonly settings = inject(APP_SETTINGS);
  private session = inject(SessionService);
  private router = inject(Router);

  preview(role: PortalRole): void {
    if (this.settings.production || !this.settings.previewEnabled) return;
    this.session.enterPreview(role);
    void this.router.navigate(['/', role]);
  }
}
