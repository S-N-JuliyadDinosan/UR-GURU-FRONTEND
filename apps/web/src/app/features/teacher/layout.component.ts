import { TeacherBackNavigation } from './teacher-back-navigation.service';
import { TeacherWorkspace } from './workspace';
import { Component, DestroyRef, ElementRef, effect, inject } from '@angular/core';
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
  template: `<a class="teacher-skip-link" href="#teacher-main" (click)="skipToMain($event)">{{
      'Skip to main content' | tutorText
    }}</a
    ><ur-teacher-session-notice /><ur-portal-shell
      mainContentId="teacher-main"
      [showHeader]="false"
      class="tutor-workspace"
      title="Tutor Workspace"
      basePath="/teacher"
      brandLogo="branding/ur-guru-logo-clean.png"
      [items]="items"
      [statusMessage]="state.error() | tutorText"
      ><ur-teacher-notification-bell portal-actions
    /></ur-portal-shell>`,
})
export class LayoutComponent {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  skipToMain(event: Event): void {
    event.preventDefault();
    this.element.nativeElement.querySelector<HTMLElement>('#teacher-main')?.focus();
  }
  private readonly navigation = inject(TeacherBackNavigation);
  handleBack(event: MouseEvent): void {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a.tutor-back-icon')
        : null;
    if (!anchor) return;
    event.preventDefault();
    event.stopPropagation();
    this.navigation.back(anchor.getAttribute('href') ?? '/teacher/dashboard');
  }
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const handle = (event: MouseEvent) => this.handleBack(event);
    host.addEventListener('click', handle, true);
    inject(DestroyRef).onDestroy(() => host.removeEventListener('click', handle, true));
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
