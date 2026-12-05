import { Injectable, inject } from '@angular/core';
import { Location } from '@angular/common';
import { Router, NavigationStart, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
/** In-memory Teacher history only. Never uses a URL return parameter or bypasses route guards. */
@Injectable({ providedIn: 'root' })
export class TeacherBackNavigation {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private entries: { ids: number[]; url: string }[] = [];
  private index = -1;
  private restored: number | null = null;
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.entries = [];
        this.index = -1;
      });
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart)
        this.restored =
          event.navigationTrigger === 'popstate' ? (event.restoredState?.navigationId ?? -1) : null;
      if (!(event instanceof NavigationEnd)) return;
      const url = event.urlAfterRedirects;
      if (
        !url.startsWith('/teacher/') ||
        url.startsWith('/teacher/portal') ||
        url.startsWith('/teacher/forgot-password') ||
        url.startsWith('/teacher/reset-password')
      ) {
        this.entries = [];
        this.index = -1;
        return;
      }
      if (this.restored !== null) {
        const i = this.entries.findIndex((e) => e.ids.includes(this.restored!));
        if (i >= 0) {
          this.index = i;
          this.entries[i] = { ids: [...this.entries[i].ids, event.id], url };
          return;
        }
        this.entries = [];
        this.index = -1;
      }
      this.entries = this.entries.slice(0, this.index + 1);
      this.entries.push({ ids: [event.id], url });
      this.index = this.entries.length - 1;
    });
  }
  back(fallback = '/teacher/dashboard') {
    if (this.index > 0) {
      this.location.back();
      return;
    }
    void this.router.navigateByUrl(
      fallback.startsWith('/teacher/') && !fallback.startsWith('//')
        ? fallback
        : '/teacher/dashboard',
    );
  }
}
