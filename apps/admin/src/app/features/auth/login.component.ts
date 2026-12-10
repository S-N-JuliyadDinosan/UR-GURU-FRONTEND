import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="login-scene">
      <div class="hero-photo" aria-hidden="true"></div>
      <div class="hero-shade" aria-hidden="true"></div>

      <div class="scene-inner">
        <div class="editorial-col">
          <header class="brand">
            <span class="logo-mark" aria-hidden="true">UR</span>
            <span class="brand-text">UR GURU / ADMIN</span>
          </header>

          <section class="pitch" aria-label="Operations portal overview">
            <span class="kicker">OPERATIONS PORTAL</span>
            <h1>Work that keeps learning moving.</h1>
            <p class="pitch-copy">
              Teacher verification, support, and platform oversight in one secure workspace.
            </p>
          </section>
        </div>

        <section class="login-card" aria-labelledby="login-heading">
          <h2 id="login-heading" class="form-title">Welcome back</h2>
          <p class="form-sub">Sign in with your staff credentials.</p>

          <form class="auth-form" (ngSubmit)="signIn()" novalidate>
            <div class="field">
              <label for="staff-email">Work email</label>
              <input
                id="staff-email"
                class="field-input"
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                autocomplete="email"
                placeholder="name&#64;urguru.lk"
              />
            </div>

            <div class="field">
              <label for="staff-password">Password</label>
              <input
                id="staff-password"
                class="field-input"
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                autocomplete="current-password"
                placeholder="Enter password"
              />
            </div>

            <div class="form-link">
              <a routerLink="/forgot-password">Forgot password?</a>
            </div>

            @if (errorMessage()) {
              <div class="err-box" role="alert" aria-live="polite">{{ errorMessage() }}</div>
            }

            <button
              type="submit"
              class="submit-btn"
              [disabled]="loading()"
              [attr.aria-busy]="loading()"
            >
              {{ loading() ? 'Signing in...' : 'Sign in to workspace →' }}
            </button>
          </form>
        </section>
      </div>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
    }

    .login-scene {
      position: relative;
      min-height: 100vh;
      width: 100%;
      overflow-x: hidden;
      background: #09234b;
      display: flex;
      align-items: stretch;
    }

    .hero-photo {
      position: absolute;
      inset: 0;
      background-image: url('/assets/admin-login-hero.jpg');
      background-size: cover;
      background-position: 35% center;
      background-repeat: no-repeat;
    }

    .hero-shade {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        90deg,
        rgba(8, 29, 66, 0.88) 0%,
        rgba(11, 37, 84, 0.62) 48%,
        rgba(6, 28, 61, 0.28) 100%
      );
    }

    .scene-inner {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 1440px;
      margin: 0 auto;
      padding: 36px 56px 48px 44px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(340px, 430px);
      align-items: center;
      gap: 40px;
      box-sizing: border-box;
    }

    .editorial-col {
      align-self: stretch;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 520px;
      color: #ffffff;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      color: #ffffff;
    }

    .logo-mark {
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      background: #1553db;
      border-radius: 12px;
      color: #ffffff;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.06em;
      box-shadow: 0 4px 12px rgba(7, 26, 59, 0.28);
      flex-shrink: 0;
    }

    .brand-text {
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.11em;
      text-transform: uppercase;
      color: #ffffff;
    }

    .pitch {
      max-width: 500px;
      padding-bottom: 8px;
    }

    .kicker {
      display: block;
      color: #85dff0;
      font-size: 12.5px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
    }

    .pitch h1 {
      margin: 12px 0;
      font-size: clamp(32px, 3.8vw, 44px);
      font-weight: 800;
      letter-spacing: -0.035em;
      line-height: 1.1;
      color: #ffffff;
    }

    .pitch-copy {
      margin: 0;
      color: #e2ecf8;
      font-size: 16px;
      line-height: 1.55;
      max-width: 440px;
    }

    .login-card {
      width: 100%;
      padding: 38px 34px 32px;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(4, 19, 42, 0.34);
      color: #162745;
      box-sizing: border-box;
    }

    .form-title {
      margin: 0;
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -0.035em;
      line-height: 1.15;
      color: #0f2140;
    }

    .form-sub {
      margin: 8px 0 0;
      font-size: 14px;
      line-height: 1.5;
      color: #5b6e87;
    }

    .auth-form {
      margin-top: 26px;
      display: grid;
      gap: 18px;
    }

    .field {
      display: grid;
      gap: 7px;
    }

    .field label {
      font-size: 13px;
      font-weight: 700;
      color: #162745;
    }

    .field-input {
      width: 100%;
      height: 48px;
      border: 1px solid #cbd6e5;
      border-radius: 8px;
      background: #ffffff;
      color: #14233d;
      padding: 0 14px;
      font-family: inherit;
      font-size: 14px;
      box-sizing: border-box;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .field-input::placeholder {
      color: #8c9bb0;
    }

    .field-input:focus-visible {
      outline: 2px solid #06b6d4;
      outline-offset: 1px;
      border-color: #1553db;
    }

    .form-link {
      display: flex;
      justify-content: flex-end;
      margin-top: -4px;
    }

    .form-link a {
      color: #1553db;
      text-decoration: none;
      font-size: 12.5px;
      font-weight: 700;
    }

    .form-link a:hover {
      text-decoration: underline;
    }

    .err-box {
      padding: 10px 12px;
      border-radius: 8px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      font-size: 13px;
      line-height: 1.4;
    }

    .submit-btn {
      border: 0;
      width: 100%;
      height: 48px;
      margin-top: 4px;
      background: #1553db;
      color: #ffffff;
      border-radius: 8px;
      font-family: inherit;
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 0.15s ease;
    }

    .submit-btn:hover:not(:disabled) {
      background: #0e42ba;
    }

    .submit-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    @media (max-width: 960px) {
      .hero-photo {
        height: 440px;
        bottom: auto;
        background-position: 22% 18%;
      }

      .hero-shade {
        background: linear-gradient(
          180deg,
          rgba(8, 29, 66, 0.72) 0%,
          rgba(8, 29, 66, 0.88) 320px,
          #09234b 440px
        );
      }

      .scene-inner {
        grid-template-columns: 1fr;
        padding: 24px 20px 36px;
        gap: 24px;
        align-content: start;
      }

      .editorial-col {
        min-height: 0;
        gap: 32px;
      }

      .pitch {
        max-width: 100%;
        padding-bottom: 0;
      }

      .login-card {
        max-width: 440px;
        margin: 0 auto;
        padding: 26px 22px 22px;
      }
    }

    @media (max-width: 420px) {
      .scene-inner {
        padding: 18px 14px 28px;
        gap: 18px;
      }

      .login-card {
        padding: 22px 16px 18px;
        border-radius: 12px;
      }

      .form-title {
        font-size: 24px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .field-input,
      .submit-btn {
        transition: none;
      }
    }
  `],
})
export class LoginComponent {
  readonly settings = inject(APP_SETTINGS);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  signIn(): void {
    if (!this.email.trim() || !this.password) {
      this.errorMessage.set('Enter your work email and password to sign in.');
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    this.auth.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: () => {
        const role = this.session.current()?.role;
        this.loading.set(false);
        if (role !== 'admin' && role !== 'hr' && role !== 'operations' && role !== 'academic-reviewer' && role !== 'finance-reviewer') {
          this.session.clear();
          this.errorMessage.set('This account does not have Admin or HR staff portal permissions.');
          return;
        }
        void this.router.navigate([role === 'hr' ? '/admin/teacher-approvals' : '/admin/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 401) {
          this.errorMessage.set('Invalid credentials, or account is suspended/unverified.');
        } else if (err?.status === 403) {
          this.errorMessage.set('Access denied for this staff portal.');
        } else {
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to sign in right now.');
        }
      },
    });
  }
}
