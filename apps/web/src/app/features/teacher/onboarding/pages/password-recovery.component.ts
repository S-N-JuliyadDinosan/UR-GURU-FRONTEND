import { Component, DestroyRef, inject, signal, OnDestroy } from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TutorTextPipe } from '../../tutor-text.pipe';
import {
  TeacherAuthService,
  isSafeRecoveryToken,
  teacherPasswordPattern,
  recoveryUnavailable,
} from '../../teacher-auth.service';
@Component({
  selector: 'ur-teacher-password-recovery',
  standalone: true,
  imports: [RouterLink, TutorTextPipe],
  templateUrl: './password-recovery.component.html',
  styleUrls: ['./tutor-portal.component.css', './password-recovery.component.css'],
})
export class PasswordRecoveryComponent implements OnDestroy {
  readonly auth = inject(TeacherAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);
  readonly resetting = this.route.snapshot.routeConfig?.path === 'teacher/reset-password';
  readonly email = signal('');
  readonly password = signal('');
  readonly confirmation = signal('');
  readonly showPassword = signal(false);
  readonly showConfirmation = signal(false);
  readonly attempted = signal(false);
  readonly invalidLink = signal(false);
  readonly unavailable = recoveryUnavailable;
  private token = '';
  constructor() {
    this.auth.clearRecoveryFeedback();
    if (this.resetting)
      this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
        // Provisional link format: ?token=...&email=... Never persist or echo the token.
        const tokens = params.getAll('token');
        const queryEmail = params.get('email')?.trim() ?? '';
        if (queryEmail) this.email.set(queryEmail);
        this.token = tokens.length === 1 && isSafeRecoveryToken(tokens[0]) ? tokens[0] : '';
        this.invalidLink.set(!this.token);
        this.password.set('');
        this.confirmation.set('');
        this.location.replaceState('/teacher/reset-password');
      });
  }
  validEmail(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim());
  }
  validPassword(): boolean {
    return teacherPasswordPattern.test(this.password());
  }
  canSubmit(): boolean {
    return (
      !this.auth.recoveryBusy() &&
      this.auth.recoveryAvailable &&
      (this.resetting
        ? !this.invalidLink() && this.validEmail() && this.validPassword() && this.password() === this.confirmation()
        : this.validEmail())
    );
  }
  submit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    if (!this.canSubmit()) return;
    const request = this.resetting
      ? this.auth.resetPassword({ email: this.email().trim(), token: this.token, newPassword: this.password() })
      : this.auth.requestPasswordReset({ email: this.email().trim() });
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        if (this.resetting) {
          this.clearSensitive();
          void this.router.navigate(['/teacher/portal'], {
            queryParams: { step: 'sign-in' },
            replaceUrl: true,
          });
        }
      },
      error: () => {
        /* Safe service feedback is rendered below. */
      },
    });
  }
  private clearSensitive(): void {
    this.token = '';
    this.password.set('');
    this.confirmation.set('');
  }
  ngOnDestroy(): void {
    this.clearSensitive();
  }
}
