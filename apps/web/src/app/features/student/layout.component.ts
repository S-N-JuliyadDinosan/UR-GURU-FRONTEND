import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { StudentSidebarComponent } from './student-sidebar.component';

@Component({
  selector: 'ur-student-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe, StudentSidebarComponent],
  template: `
    <div class="student-shell">
      <ur-student-sidebar
        [mobileOpen]="mobileMenuOpen()"
        (closeMobile)="mobileMenuOpen.set(false)"
      />

      <div class="student-main-region">
        <header class="student-header">
          <div class="header-left">
            <button
              type="button"
              class="mobile-menu-toggle"
              aria-label="Open navigation menu"
              [attr.aria-expanded]="mobileMenuOpen()"
              (click)="mobileMenuOpen.set(!mobileMenuOpen())"
            >
              ☰
            </button>
            <a class="desktop-search" routerLink="/student/subjects" [queryParams]="{screen: 'HO-02'}">
              <span aria-hidden="true">⌕</span> {{ 'searchPortal' | transloco }}
            </a>
          </div>

          <div class="header-actions">
            <a routerLink="/student/notifications" [attr.aria-label]="'notifications' | transloco">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
                   stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 17h14c-2-2-2-4-2-7a5 5 0 0 0-10 0c0 3 0 5-2 7Zm5 3h4"/>
              </svg>
            </a>
            <a routerLink="/student/profile" class="avatar" [attr.aria-label]="'profile' | transloco">{{ initials() }}</a>
          </div>
        </header>

        <main class="dev3-wave-background">
          @if (session.previewRole()) {
            <p class="preview-note">{{ 'previewSample' | transloco }}</p>
          }
          <router-outlet />
        </main>
      </div>
    </div>

    <nav class="tab-bar" [attr.aria-label]="'studentNavigation' | transloco">
      @for (tab of tabs; track tab.path) {
        <a [routerLink]="['/student', tab.path]" routerLinkActive="active" ariaCurrentWhenActive="page">
          <span aria-hidden="true">{{ tab.icon }}</span>{{ tab.label | transloco }}
        </a>
      }
    </nav>
  `,
  styles: [`
    :host { display:block; min-height:100dvh; color:#0e1d44; background:#f2f8fc; }
    .student-shell { display:flex; min-height:100dvh; }
    .student-main-region { flex:1; min-width:0; display:flex; flex-direction:column; min-height:100dvh; }
    .student-header { display:flex; align-items:center; justify-content:space-between; min-height:68px;
      padding:0 24px; border-bottom:1px solid #d6e4f8; background:#fff; }
    .header-left, .header-actions { display:flex; align-items:center; gap:12px; }
    .student-header a { color:inherit; text-decoration:none; }
    .header-actions a { display:grid; place-items:center; min-width:44px; min-height:44px; }
    .desktop-search { display:flex; align-items:center; gap:10px; min-height:40px; padding:0 14px;
      border:1px solid #d6e4f8; border-radius:12px; background:#f5f9ff; color:#465b83; font-size:.85rem; }
    .avatar { background:#c4dcff; border-radius:12px; color:#302a85 !important; font-weight:800; }
    .mobile-menu-toggle { display:none; place-items:center; width:44px; height:44px; border:1px solid #d6e4f8;
      border-radius:10px; background:#f5f9ff; color:#0e1d44; font-size:1.1rem; cursor:pointer; }
    main { flex:1; min-width:0; }
    .preview-note { margin:12px 16px 0; color:#526487; font-size:.8rem; }
    .tab-bar { display:none; }
    @media (max-width:760px) {
      .student-header { min-height:64px; padding:0 16px; }
      .desktop-search { display:none; }
      .mobile-menu-toggle { display:grid; }
      .student-main-region { padding-bottom:calc(62px + env(safe-area-inset-bottom)); }
      main { min-height:calc(100dvh - 126px - env(safe-area-inset-bottom)); }
      .tab-bar { display:flex; position:fixed; inset:auto 0 0; z-index:10; padding:4px 6px env(safe-area-inset-bottom);
        background:#fff; border-top:1px solid #d6e4f8; }
      .tab-bar a { flex:1; min-width:0; min-height:52px; display:grid; justify-items:center; align-content:center;
        gap:2px; font-size:.72rem; color:#526487; text-decoration:none; }
      .tab-bar span { font-size:1.1rem; }
      .tab-bar .active { background:#e5efff; color:#4f46e5; }
    }
  `],
})
export class LayoutComponent {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  readonly mobileMenuOpen = signal(false);
  readonly tabs = [
    { path: 'dashboard', label: 'home', icon: '⌂' },
    { path: 'subjects', label: 'explore', icon: '⌕' },
    { path: 'classes', label: 'myClasses', icon: '▤' },
    { path: 'support', label: 'support', icon: '♡' },
    { path: 'profile', label: 'profile', icon: '◎' },
  ];

  initials(): string {
    const name = this.session.current()?.user?.fullName?.trim();
    return name ? name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() : 'S';
  }

  leave(): void {
    this.session.clear();
    void this.router.navigate(['/student/login']);
  }
}
