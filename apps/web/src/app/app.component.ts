import { Component, inject } from '@angular/core';
import { SessionService } from '@ur/core/auth/session.service';
import { SessionNoticeComponent } from './features/teacher/session-notice.component';
import { RouterOutlet } from '@angular/router';
@Component({
  selector: 'ur-root',
  imports: [RouterOutlet, SessionNoticeComponent],
  template: `@if (session.state() === 'initializing') {
      @defer (on immediate) {
        <ur-teacher-session-notice />
      }
    }
    <router-outlet />`,
})
export class AppComponent {
  readonly session = inject(SessionService);
  constructor() {
    void this.session.initialize();
  }
}
