import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-role-selection',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="card-box">
        <div class="logo-area">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU logo" class="brand-logo">
          <h1 class="title">Join UR GURU</h1>
          <p class="subtitle">Choose how you want to learn or teach on Sri Lanka's leading A/L educational platform.</p>
        </div>

        <div class="role-grid">
          <div class="role-card" (click)="chooseStudent()" role="button" tabindex="0">
            <div class="icon-wrap student-icon">
              <span>🎓</span>
            </div>
            <div class="role-info">
              <h3>I am a Student</h3>
              <p>Find top verified teachers, enroll in A/L batches, attend live classes and access past papers.</p>
            </div>
            <button type="button" class="btn btn-primary">Join as Student →</button>
          </div>

          <div class="role-card" (click)="chooseTeacher()" role="button" tabindex="0">
            <div class="icon-wrap teacher-icon">
              <span>👨‍🏫</span>
            </div>
            <div class="role-info">
              <h3>I am a Teacher / Tutor</h3>
              <p>Publish course batches, conduct interactive live sessions, upload resources and track student results.</p>
            </div>
            <button type="button" class="btn btn-secondary">Join as Teacher →</button>
          </div>
        </div>

        <div class="footer-login">
          <span>Already have an account?</span>
          <button type="button" class="login-link" (click)="goToLogin()">Sign in</button>
        </div>
      </div>
    </main>
  `,
  styles: [`
    .page-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      box-sizing: border-box;
      font-family: inherit;
    }
    .card-box {
      max-width: 600px;
      width: 100%;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.05);
      border: 1px solid #e2e8f0;
      padding: 36px 28px;
      box-sizing: border-box;
    }
    .logo-area {
      text-align: center;
      margin-bottom: 32px;
    }
    .brand-logo {
      width: 90px;
      height: 90px;
      object-fit: contain;
      margin-bottom: 12px;
    }
    .title {
      font-size: 24px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 8px;
    }
    .subtitle {
      font-size: 14px;
      color: #64748b;
      margin: 0;
      line-height: 1.5;
    }
    .role-grid {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 28px;
    }
    .role-card {
      border: 2px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px;
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .role-card:hover {
      border-color: #4F46E5;
      background: #f8faff;
      transform: translateY(-2px);
    }
    .icon-wrap {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
    }
    .student-icon { background: #e0e7ff; }
    .teacher-icon { background: #f3e8ff; }
    .role-info h3 {
      font-size: 16px;
      font-weight: 700;
      margin: 0 0 4px;
      color: #0f172a;
    }
    .role-info p {
      font-size: 13px;
      color: #64748b;
      margin: 0;
      line-height: 1.4;
    }
    .btn {
      width: 100%;
      padding: 12px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: background 0.15s ease;
    }
    .btn-primary {
      background: #4F46E5;
      color: #ffffff;
    }
    .btn-primary:hover {
      background: #4338CA;
    }
    .btn-secondary {
      background: #7C3AED;
      color: #ffffff;
    }
    .btn-secondary:hover {
      background: #6D28D9;
    }
    .footer-login {
      text-align: center;
      font-size: 14px;
      color: #64748b;
    }
    .login-link {
      background: none;
      border: none;
      color: #4F46E5;
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
      margin-left: 6px;
    }
    @media (min-width: 640px) {
      .role-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
    }
  `]
})
export class RoleSelectionComponent {
  constructor(private router: Router) {}

  chooseStudent(): void {
    this.router.navigate(['/student/register']);
  }

  chooseTeacher(): void {
    this.router.navigate(['/teacher/register']);
  }

  goToLogin(): void {
    this.router.navigate(['/student/login']);
  }
}
