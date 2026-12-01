import { TeacherWorkspace } from './workspace';
import { Component, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { SessionNoticeComponent } from './session-notice.component';
import { TutorSessionState } from './session-state.service';
import { TutorTextPipe } from './tutor-text.pipe';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { navigation } from './navigation';
import { NotificationBellComponent } from './notification-bell.component';
@Component({
  selector: 'ur-teacher-layout',
  providers: [TeacherWorkspace],
  imports: [PortalShellComponent, TutorTextPipe, SessionNoticeComponent, NotificationBellComponent],
  template: `<ur-teacher-session-notice /><ur-portal-shell
      class="tutor-workspace"
      title="Tutor Workspace"
      basePath="/teacher"
      brandLogo="branding/ur-guru-logo-clean.png"
      [items]="items"
      [statusMessage]="state.error() | tutorText"
    ><ur-teacher-notification-bell portal-actions /></ur-portal-shell>`,
})
export class LayoutComponent {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  constructor() {
    effect(() => {
      if (!this.session.current() && !this.session.previewRole())
        void this.router.navigate(['/teacher/portal'], {
          queryParams: { step: 'sign-in' },
          replaceUrl: true,
        });
    });
  }
  readonly items = navigation;
  protected readonly state = inject(TutorSessionState);
}
