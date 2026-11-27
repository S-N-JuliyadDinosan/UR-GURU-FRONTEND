import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { navigation } from './navigation';

@Component({
  selector: 'ur-student-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe],
  template: `
    <header class="student-header">
      <a routerLink="/student/dashboard" class="brand">
        <img src="/assets/ur-guru-logo-clean.png" alt="" width="38" height="38"> UR GURU
      </a>
      <div class="header-actions">
        <a class="desktop-search" routerLink="/student/subjects" [queryParams]="{screen: 'HO-02'}">
          <span aria-hidden="true">⌕</span> {{ 'searchPortal' | transloco }}
        </a>
        <a routerLink="/student/notifications" [attr.aria-label]="'notifications' | transloco">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
               stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 17h14c-2-2-2-4-2-7a5 5 0 0 0-10 0c0 3 0 5-2 7Zm5 3h4"/>
          </svg>
        </a>
        <a routerLink="/student/profile" class="avatar" [attr.aria-label]="'profile' | transloco">{{ initials() }}</a>
        <details class="mobile-menu" #menu>
          <summary [attr.aria-label]="'moreStudentPages' | transloco">☰</summary>
          <nav [attr.aria-label]="'moreStudentPages' | transloco">
            @for (item of items; track item.path) {
              <a [routerLink]="['/student', item.path]" (click)="menu.open = false">{{ item.label | transloco }}</a>
            }
            <button type="button" (click)="leave()">{{ 'exitSession' | transloco }}</button>
          </nav>
        </details>
      </div>
    </header>

    <div class="student-workspace">
      <aside>
        <nav [attr.aria-label]="'studentWorkspace' | transloco">
          @for (item of items; track item.path) {
            <a [routerLink]="['/student', item.path]" routerLinkActive="active"
               ariaCurrentWhenActive="page">{{ item.label | transloco }}</a>
          }
        </nav>
        <button type="button" (click)="leave()">{{ 'exitSession' | transloco }}</button>
      </aside>
      <main class="dev3-wave-background">
        @if (session.previewRole()) {
          <p class="preview-note">{{ 'previewSample' | transloco }}</p>
        }
        <router-outlet />
      </main>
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
    .student-header { display:flex; align-items:center; justify-content:space-between; min-height:68px;
      padding:0 24px; border-bottom:1px solid #d6e4f8; background:#fff; }
    .brand,.header-actions { display:flex; align-items:center; gap:12px; }
    .brand { font-weight:800; }
    .student-header a, nav a { color:inherit; text-decoration:none; }
    .header-actions a { display:grid; place-items:center; min-width:44px; min-height:44px; }
    .header-actions .desktop-search { display:flex; gap:10px; padding:0 14px; border:1px solid #d6e4f8;
      border-radius:12px; background:#f5f9ff; color:#465b83; font-size:.85rem; }
    .avatar { background:#c4dcff; border-radius:12px; color:#302a85 !important; font-weight:800; }
    .student-workspace { display:grid; grid-template-columns:220px minmax(0,1fr); min-height:calc(100dvh - 68px); }
    aside { background:#111d42; color:#fff; padding:18px 12px; }
    aside nav { display:grid; gap:2px; }
    aside a, aside button { display:block; padding:10px 12px; border-radius:8px; }
    aside a.active, aside a:hover { background:#33437e; }
    aside button { margin-top:12px; color:inherit; background:transparent; border:1px solid #8795bd; cursor:pointer; }
    main { min-width:0; }
    .preview-note { margin:12px 16px 0; color:#526487; font-size:.8rem; }
    .tab-bar, .mobile-menu { display:none; }
    @media (max-width:760px) {
      .student-header { min-height:64px; padding:0 16px; }
      .header-actions .desktop-search { display:none; }
      .student-workspace { display:block; padding-bottom:calc(62px + env(safe-area-inset-bottom)); }
      main { min-height:calc(100dvh - 126px - env(safe-area-inset-bottom)); }
      aside { display:none; }
      .mobile-menu { display:block; position:relative; }
      .mobile-menu summary { display:grid; place-items:center; width:44px; height:44px;
        list-style:none; cursor:pointer; }
      .mobile-menu nav { position:absolute; z-index:20; top:100%; right:0; width:200px;
        max-height:68dvh; overflow:auto; background:#fff; border:1px solid #d6e4f8;
        border-radius:12px; box-shadow:0 8px 24px #0e1d4426; }
      .mobile-menu nav a, .mobile-menu nav button { display:block; min-height:44px; padding:10px 14px; }
      .mobile-menu nav button { width:100%; text-align:left; border:0; background:transparent; cursor:pointer; }
      .tab-bar { display:flex; position:fixed; inset:auto 0 0; z-index:10; padding:4px 6px env(safe-area-inset-bottom);
        background:#fff; border-top:1px solid #d6e4f8; }
      .tab-bar a { flex:1; min-width:0; min-height:52px; display:grid; justify-items:center; align-content:center;
        gap:2px; font-size:.72rem; color:#526487; }
      .tab-bar span { font-size:1.1rem; }
      .tab-bar .active { background:#e5efff; color:#4f46e5; }
    }
  `],
})
export class LayoutComponent {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  readonly items = navigation;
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
