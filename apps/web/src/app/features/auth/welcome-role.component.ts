import { TranslocoPipe } from '@jsverse/transloco';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-welcome-role',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="content-wrap">
        <a class="back-link" routerLink="/auth/language">{{ 'back' | transloco }}</a>

        <div style="text-align: center; padding: 12px 0 20px;">
          <img class="big-logo" src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" style="width: 118px; height: 118px; object-fit: contain; margin: 0 auto 14px; border-radius: 24px; background: #ffffff; padding: 6px; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);">
          <h2 class="a-title">{{ 'welcomeTitle' | transloco }}</h2>
          <p class="a-sub">{{ 'welcomeHint' | transloco }}</p>
        </div>

        <section class="card soft" style="margin-bottom: 16px;">
          <div class="row-start" style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
            <span class="icon-round" aria-hidden="true" style="width: 40px; height: 40px; border-radius: 50%; background: #e0f2fe; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0;">&#x1F393;</span>
            <div>
              <b style="font-size: 15px;">{{ 'student' | transloco }}</b>
              <div class="hint" style="font-size: 13px; color: #64748b;">{{ 'studentHint' | transloco }}</div>
            </div>
          </div>
          <div>
            <button type="button" class="btn" (click)="continueAsStudent()">{{ 'continueStudent' | transloco }}</button>
          </div>
        </section>

        <section class="card soft">
          <div class="row-start" style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
            <span class="icon-round" aria-hidden="true" style="width: 40px; height: 40px; border-radius: 50%; background: #e0f2fe; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0;">&#x1F469;&#x200D;&#x1F3EB;</span>
            <div>
              <b style="font-size: 15px;">{{ 'teacher' | transloco }}</b>
              <div class="hint" style="font-size: 13px; color: #64748b;">{{ 'teacherHint' | transloco }}</div>
            </div>
          </div>
          <div>
            <button type="button" class="btn teacher-join secondary" (click)="continueAsTeacher()">{{ 'continueTeacher' | transloco }}</button>
          </div>
        </section>
      </div>
    </main>
  `,
  styles: [`
    .icon-round {font-family:'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif;line-height:1;}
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
export class WelcomeRoleComponent {
  constructor(private router: Router) {}

  continueAsStudent(): void {
    this.router.navigate(['/auth/choice']);
  }

  continueAsTeacher(): void {
    this.router.navigate(['/teacher/portal'], { queryParams: { step: 'welcome' } });
  }
}
