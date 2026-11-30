import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';

/**
 * Landing page for the links in "Welcome – set your password" and "Reset your password" emails:
 * /set-password?email=…&token=… → POST /auth/reset-password. Works for students, tutors and staff.
 */
@Component({
  selector: 'ur-set-password',
  standalone: true,
  template: `
  <main class="page">
    <section class="card">
      <img class="logo" src="assets/ur-guru-logo-clean.png" alt="UR GURU">
      @if (done()) {
        <div class="eyebrow">ALL SET</div>
        <h1>Your password is saved</h1>
        <p>You can now sign in to UR GURU with <strong>{{ email }}</strong> and your new password.</p>
        @if (isTutorHint()) { <p class="hint">Tutors: after signing in, complete your application (NIC front, NIC back and a face photo) and submit it for verification.</p> }
        <a class="btn" href="/">Go to sign in</a>
      } @else if (!email || !token) {
        <div class="eyebrow">LINK INCOMPLETE</div>
        <h1>This link is not valid</h1>
        <p>Open the link from your UR GURU email again, or ask the admin to send a new one.</p>
      } @else {
        <div class="eyebrow">WELCOME TO UR GURU</div>
        <h1>Set your password</h1>
        <p>For <strong>{{ email }}</strong></p>
        <form (submit)="submit($event)" novalidate>
          <label for="pw">New password</label>
          <input id="pw" type="password" autocomplete="new-password" [value]="password()" (input)="password.set(value($event))">
          <label for="pw2">Confirm password</label>
          <input id="pw2" type="password" autocomplete="new-password" [value]="confirm()" (input)="confirm.set(value($event))">
          <ul class="rules">
            @for (rule of rules(); track rule.label) { <li [class.ok]="rule.ok">{{ rule.ok ? '✓' : '•' }} {{ rule.label }}</li> }
          </ul>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button class="btn" type="submit" [disabled]="busy() || !valid()">{{ busy() ? 'Saving…' : 'Save password' }}</button>
        </form>
      }
    </section>
  </main>`,
  styles: [`
    :host{display:block;min-height:100vh;background:linear-gradient(160deg,#eef3ff,#f8fbff);font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#0f1c3f}
    .page{display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px 16px}
    .card{width:100%;max-width:420px;background:#fff;border-radius:20px;box-shadow:0 20px 60px rgba(15,40,110,.12);padding:32px}
    .logo{width:56px;height:56px;border-radius:14px;margin-bottom:18px}
    .eyebrow{font-size:11px;letter-spacing:.14em;font-weight:800;color:#1d4ed8}
    h1{font-size:26px;margin:8px 0 6px}
    p{color:#4b5778;margin:6px 0 14px;line-height:1.5}
    .hint{background:#f2f6ff;border-radius:10px;padding:10px 12px;font-size:14px}
    form{display:flex;flex-direction:column;gap:6px;margin-top:10px}
    label{font-size:13px;font-weight:700;margin-top:8px}
    input{border:1px solid #d6deef;border-radius:12px;padding:12px 14px;font-size:15px;outline:none}
    input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.15)}
    .rules{list-style:none;padding:0;margin:10px 0;font-size:13px;color:#6b7593;display:grid;gap:3px}
    .rules .ok{color:#0f7a4b}
    .error{color:#b42318;background:#fff1f0;border-radius:10px;padding:10px 12px;font-size:14px}
    .btn{display:inline-block;text-align:center;text-decoration:none;margin-top:12px;border:0;border-radius:12px;padding:13px 16px;
      font-weight:700;font-size:15px;color:#fff;background:linear-gradient(90deg,#0ea5e9,#1d4ed8);cursor:pointer}
    .btn[disabled]{opacity:.55;cursor:not-allowed}
  `],
})
export class SetPasswordComponent {
  private readonly api = inject(ApiClient);
  private readonly params = new URLSearchParams(location.search);
  readonly email = this.params.get('email') ?? '';
  readonly token = this.params.get('token') ?? '';
  readonly password = signal('');
  readonly confirm = signal('');
  readonly busy = signal(false);
  readonly done = signal(false);
  readonly error = signal('');
  readonly isTutorHint = signal(false);

  /** Mirrors the backend Identity password policy. */
  readonly rules = computed(() => {
    const p = this.password();
    return [
      { label: 'At least 8 characters', ok: p.length >= 8 },
      { label: 'An uppercase and a lowercase letter', ok: /[A-Z]/.test(p) && /[a-z]/.test(p) },
      { label: 'A number', ok: /\d/.test(p) },
      { label: 'A symbol (e.g. ! @ # $)', ok: /[^A-Za-z0-9]/.test(p) },
      { label: 'Both passwords match', ok: p.length > 0 && p === this.confirm() },
    ];
  });
  readonly valid = computed(() => this.rules().every(r => r.ok));

  value(event: Event) { return (event.target as HTMLInputElement).value; }

  async submit(event: Event) {
    event.preventDefault();
    if (!this.valid() || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.api.post('/auth/reset-password', { email: this.email, token: this.token, newPassword: this.password() }));
      this.done.set(true);
      this.isTutorHint.set(true);
    } catch (error) {
      this.error.set(error instanceof HttpErrorResponse && error.status === 400
        ? 'This link has expired or was already used, or the password was not accepted. Ask the admin to send a new link.'
        : 'Could not reach UR GURU. Please try again in a moment.');
    } finally {
      this.busy.set(false);
    }
  }
}
