import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole } from '@ur/models/session';
export interface NavItem {
  path: string;
  label: string;
  roles: PortalRole[];
}
@Component({
  selector: 'ur-portal-shell',
  styles: ['.portal-page-scroll { display: contents; }'],
  imports: [RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe],
  template: ` <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        @if (brandLogo(); as logo) {
          <img class="portal-brand-logo" [src]="logo" alt="" width="40" height="40" />
        }
        <span>UR GURU</span>
      </div>
      <p>{{ basePath() === '/teacher' ? ('tutor.Tutor Workspace' | transloco) : title() }}</p>
      <nav class="nav" aria-label="Portal navigation">
        @for (item of visible(); track item.path) {
          <a
            [routerLink]="basePath() + '/' + item.path"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            >{{ basePath() === '/teacher' ? ('tutor.' + item.label | transloco) : item.label }}</a
          >
        }
      </nav>
    </aside>
    <main class="content" [attr.id]="mainContentId()" [attr.tabindex]="mainContentId() ? -1 : null">
      @if (showHeader()) {
      <header class="topbar">
        <span class="eyebrow">{{
          basePath() === '/teacher' ? ('tutor.Tutor Workspace' | transloco) : title()
        }}</span>
        <div class="actions">
          <ng-content select="[portal-actions]" />
          <label
            >{{ basePath() === '/teacher' ? ('tutor.Language' | transloco) : 'Language' }}
            <select #lang [value]="preference.current()" (change)="setLanguage(lang.value)">
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
              <option value="si">සිංහල</option>
            </select></label
          ><button class="btn secondary" (click)="leave()">
            {{ basePath() === '/teacher' ? ('tutor.Exit session' | transloco) : 'Exit session' }}
          </button>
        </div>
      </header>
      }
      <div class="portal-page-scroll" [class.teacher-page-scroll]="basePath() === '/teacher'">
      @if (session.previewRole()) {
        <div class="notice">
          {{
            basePath() === '/teacher'
              ? ('tutor.Demo workspace · Sample data' | transloco)
              : 'Demo workspace · Sample data'
          }}
        </div>
      }
      @if (statusMessage()) {
        <div class="notice" role="alert">{{ statusMessage() }}</div>
      }
      <router-outlet />
      </div>
    </main>
  </div>`,
})
export class PortalShellComponent {
  title = input.required<string>();
  basePath = input.required<string>();
  items = input.required<NavItem[]>();
  brandLogo = input<string>();
  /** Presentation opt-out; existing consumers retain their header and action slot. */
  showHeader = input(true);
  statusMessage = input('');
  /** Optional accessible skip destination; omitted callers retain their current markup. */
  mainContentId = input<string | null>(null);
  readonly session = inject(SessionService);
  private router = inject(Router);
  protected readonly i18n = inject(TranslocoService);
  protected readonly preference = inject(LanguagePreference);
  constructor() {
    this.i18n.setActiveLang(this.preference.current());
    document.documentElement.lang = this.preference.current();
  }
  readonly visible = computed(() => this.items().filter((i) => this.session.hasRole(i.roles)));
  setLanguage(lang: string) {
    if (['en', 'ta', 'si'].includes(lang)) {
      this.preference.set(lang);
      this.i18n.setActiveLang(lang);
    }
  }
  leave() {
    if (this.basePath() === '/teacher') {
      void this.session.logout();
      void this.router.navigate(['/teacher/portal'], {
        queryParams: { step: 'sign-in' },
        replaceUrl: true,
      });
      return;
    }
    this.session.clear();
    void this.router.navigate(['/login']);
  }
}
