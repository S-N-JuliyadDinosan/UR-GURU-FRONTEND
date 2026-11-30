import { Injectable, NgZone, OnDestroy, inject, signal } from '@angular/core';
/** Display clock only; never polls APIs, invents expiry or authorizes a session. */
@Injectable({ providedIn: 'root' })
export class TeacherClock implements OnDestroy {
  readonly now = signal(Date.now());
  private readonly timer = inject(NgZone).runOutsideAngular(() =>
    setInterval(() => this.now.set(Date.now()), 60_000),
  );
  ngOnDestroy(): void {
    clearInterval(this.timer);
  }
}
