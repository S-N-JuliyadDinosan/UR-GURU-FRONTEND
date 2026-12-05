import {
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subscription, defer, take, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService, validTeacherSession } from '@ur/core/auth/session.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { TutorTextPipe } from './tutor-text.pipe';
import { teacherPasswordPattern } from './teacher-auth.service';
/** Approved authenticated credential adapter, not a guessed deployed endpoint. */
export interface TeacherPasswordChangePort {
  change(
    input: Readonly<{ currentPassword: string; newPassword: string }>,
    operationId: string,
  ): Observable<unknown>;
}
export const TEACHER_PASSWORD_CHANGE_PORT = new InjectionToken<TeacherPasswordChangePort | null>(
  'Approved authenticated Teacher password change',
  { providedIn: 'root', factory: () => null },
);
@Component({
  selector: 'ur-teacher-password-change',
  imports: [TutorTextPipe, RouterLink],
  template: ` <form #form class="security-card" (submit)="submit($event, form)">
    <p>
      {{
        (available
          ? 'Changing your password signs you out. Use the new password to sign in again.'
          : 'Password changes require an approved account service. No password has been changed.'
        ) | tutorText
      }}
    </p>
    @for (item of fields; track item.name) {
      <label [for]="'security-' + item.name">{{ item.label | tutorText }}</label>
      <div class="password-control">
        <input
          #field
          [id]="'security-' + item.name"
          [name]="item.name"
          type="password"
          [autocomplete]="item.name === 'current' ? 'current-password' : 'new-password'"
          [disabled]="!enabled() || locked()"
          required
        /><button
          type="button"
          class="secondary"
          [attr.aria-label]="
            (field.type === 'password' ? 'Show password' : 'Hide password') | tutorText
          "
          (click)="field.type = field.type === 'password' ? 'text' : 'password'"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            @if (field.type !== 'password') {
              <path d="M3 3l18 18" />
            }
          </svg>
        </button>
      </div>
    }
    <small>{{
      'Use at least 8 characters, including uppercase, lowercase, a number and a symbol.'
        | tutorText
    }}</small>
    @if (message()) {
      <p role="status">{{ message() | tutorText }}</p>
    }
    <div class="security-actions">
      <button type="submit" [disabled]="!enabled() || locked()">
        {{ (busy() ? 'Updating password…' : 'Update Password') | tutorText }}</button
      ><a routerLink="/teacher/settings">{{ 'Cancel' | tutorText }}</a>
    </div>
    @if (uncertain()) {
      <a routerLink="/teacher/portal" [queryParams]="{ step: 'sign-in' }">{{
        'Sign In' | tutorText
      }}</a><a routerLink="/teacher/forgot-password">{{ 'Forgot Password?' | tutorText }}</a>
    }
  </form>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .security-card {
        box-sizing: border-box;
        display: grid;
        gap: 12px;
        padding: clamp(18px, 3vw, 28px);
        border: 1px solid #cbdcf3;
        border-radius: 18px;
        background: #f8fbff;
        color: #14294c;
        max-width: 720px;
      }
      .password-control {
        position: relative;
        min-width: 0;
      }
      .password-control input {
        box-sizing: border-box;
        width: 100%;
        min-height: 48px;
        border: 1px solid #b9cdec;
        border-radius: 11px;
        padding: 12px 52px 12px 12px;
        color: #14294c;
        background: #f4f8ff;
        font: inherit;
      }
      .password-control button {
        position: absolute;
        inset-inline-end: 3px;
        top: 3px;
        width: 42px;
        height: 42px;
        padding: 0;
        display: grid;
        place-items: center;
        background: transparent;
        color: #355782;
        border: 0;
      }
      .security-actions {
        display: flex;
        gap: 16px;
        align-items: center;
        flex-wrap: wrap;
      }
      button {
        min-height: 44px;
        border-radius: 10px;
        background: #1754db;
        color: #fff;
        padding: 10px 16px;
        border: 1px solid #2354bc;
        font: inherit;
        font-weight: 650;
      }
      button:disabled {
        opacity: 0.55;
      }
      label {
        font-weight: 650;
      }
      p,
      small {
        line-height: 1.65;
        overflow-wrap: anywhere;
      }
      a {
        color: #194dab;
      }
      :focus-visible {
        outline: 3px solid #17a9eb;
        outline-offset: 3px;
      }
    `,
  ],
})
export class PasswordChangeComponent {
  private readonly port = inject(TEACHER_PASSWORD_CHANGE_PORT);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  readonly available = !!this.port;
  readonly enabled = computed(
    () => this.available && validTeacherSession(this.session.current?.() ?? null),
  );
  readonly busy = signal(false);
  readonly uncertain = signal(false);
  readonly locked = computed(() => this.busy() || this.uncertain());
  readonly message = signal('');
  readonly fields = [
    { name: 'current', label: 'Current Password' },
    { name: 'new', label: 'New Password' },
    { name: 'confirmation', label: 'Confirm New Password' },
  ];
  @ViewChild('form', { static: true }) private form!: ElementRef<HTMLFormElement>;
  private request?: Subscription;
  private epoch = 0;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.clear());
    effect(() => {
      this.session.current?.();
      this.clear();
    });
    this.destroy.onDestroy(() => this.clear());
  }
  private clear() {
    this.epoch++;
    this.request?.unsubscribe();
    this.form?.nativeElement.reset();
    this.busy.set(false);
    this.uncertain.set(false);
    this.message.set('');
  }
  submit(event: Event, form: HTMLFormElement) {
    event.preventDefault();
    const owner = this.session.current?.() ?? null;
    if (!this.port || !validTeacherSession(owner) || this.locked()) return;
    const value = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;
    const input = { currentPassword: value('current'), newPassword: value('new') };
    if (
      !input.currentPassword ||
      !teacherPasswordPattern.test(input.newPassword) ||
      input.newPassword !== value('confirmation') ||
      input.newPassword === input.currentPassword
    ) {
      this.message.set('Check the current password, new password requirements and confirmation.');
      return;
    }
    const operationId = crypto.randomUUID(),
      epoch = ++this.epoch;
    this.busy.set(true);
    this.message.set('');
    let emitted = false;
    const current = () =>
      !this.destroy.destroyed && this.session.current?.() === owner && epoch === this.epoch;
    const unknown = () => {
      this.busy.set(false);
      this.uncertain.set(true);
      this.message.set(
        'Password change outcome unknown. Do not submit again. Sign in or use password recovery.',
      );
    };
    this.request = defer(() => this.port!.change(Object.freeze(input), operationId))
      .pipe(take(1), timeout(15000))
      .subscribe({
        next: (raw) => {
          if (!current()) return;
          emitted = true;
          const r = raw as {
            ownerId?: unknown;
            operationId?: unknown;
            outcome?: unknown;
            reauthenticationRequired?: unknown;
          };
          if (!r || r.ownerId !== owner.identity!.id || r.operationId !== operationId) {
            unknown();
            return;
          }
          if (r.outcome === 'not-applied') {
            this.busy.set(false);
            this.message.set('The account service confirmed the password was not changed.');
            return;
          }
          if (r.outcome !== 'changed' || r.reauthenticationRequired !== true) {
            unknown();
            return;
          }
          this.message.set('Password changed. Sign in again with your new password.');
          void this.session
            .logout()
            .then(() =>
              this.router.navigate(['/teacher/portal'], {
                queryParams: { step: 'sign-in' },
                replaceUrl: true,
              }),
            );
        },
        error: () => {
          if (current()) unknown();
        },
        complete: () => {
          if (current() && !emitted) unknown();
        },
      });
    form.reset();
  }
}
