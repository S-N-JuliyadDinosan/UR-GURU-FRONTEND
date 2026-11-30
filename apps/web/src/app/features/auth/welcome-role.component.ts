import { TranslocoPipe } from '@jsverse/transloco';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-welcome-role',
  standalone: true,
  imports: [CommonModule, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div style="text-align: center; padding: 17px 0;">
        <img class="big-logo" src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" style="width: 110px; height: 110px; object-fit: contain; margin: 0 auto 16px;">
        <h2 class="a-title">{{ 'welcomeTitle' | transloco }}</h2>
        <p class="a-sub">{{ 'welcomeHint' | transloco }}</p>
      </div>

      <section class="card soft" style="margin-bottom: 16px;">
        <div class="row-start" style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <span class="icon-round" style="width: 40px; height: 40px; border-radius: 50%; background: #e0f2fe; display: flex; align-items: center; justify-content: center; font-size: 20px;">🎓</span>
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
          <span class="icon-round" style="width: 40px; height: 40px; border-radius: 50%; background: #fef3c7; display: flex; align-items: center; justify-content: center; font-size: 20px;">👩‍🏫</span>
          <div>
            <b style="font-size: 15px;">{{ 'tutorRole' | transloco }}</b>
            <div class="hint" style="font-size: 13px; color: #64748b;">{{ 'teacherHint' | transloco }}</div>
          </div>
        </div>
        <div>
          <button type="button" class="btn teacher-join secondary" (click)="continueAsTeacher()">{{ 'continueTutor' | transloco }}</button>
        </div>
      </section>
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
export class WelcomeRoleComponent {
  constructor(private router: Router) {}

  continueAsStudent(): void {
    this.router.navigate(['/auth/choice']);
  }

  continueAsTeacher(): void {
    this.router.navigate(['/teacher/portal'], { queryParams: { step: 'welcome' } });
  }
}
