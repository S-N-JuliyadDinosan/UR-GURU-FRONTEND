import { Component, computed, inject } from '@angular/core';
import { SessionService } from '@ur/core/auth/session.service';
import { TutorTextPipe } from './tutor-text.pipe';
@Component({
  selector: 'ur-teacher-session-notice',
  imports: [TutorTextPipe],
  template: `@if (message()) {
    <p class="session-notice" role="status" aria-live="polite">{{ message() | tutorText }}</p>
  }`,
  styles: [
    `
      .session-notice {
        box-sizing: border-box;
        width: min(calc(100% - clamp(40px, 8vw, 128px)), 1312px);
        background: #edf5ff;
        color: #163c79;
        border: 1px solid #c7dcfa;
        border-radius: 12px;
        padding: 12px 16px;
        margin: 12px auto;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class SessionNoticeComponent {
  private readonly session = inject(SessionService);
  readonly message = computed(() =>
    this.session.previewRole()
      ? ''
      : {
          initializing: 'Restoring your session. Please wait.',
          refreshing: 'Renewing your session. Please wait.',
          expired: 'Your session has expired. Please sign in again.',
          unavailable: 'Session restoration is unavailable. Please sign in again.',
          'logging-out': 'Signing out...',
          unauthenticated:
            this.session.revocation() === 'unconfirmed'
              ? 'Sign in to continue. Server session revocation has not been confirmed.'
              : '',
          authenticated: '',
        }[this.session.state()],
  );
}
