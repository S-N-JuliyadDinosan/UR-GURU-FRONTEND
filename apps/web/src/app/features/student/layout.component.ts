import { TranslocoPipe } from '@jsverse/transloco';
import { Component, ElementRef, HostListener, OnInit, ViewChild, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, EMPTY, filter, map } from 'rxjs';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import {
  NotificationsPanelCloseReason,
  StudentNotificationsPanelComponent,
} from './notifications/student-notifications-panel.component';
import { StudentNotificationsService } from './notifications/student-notifications.service';
import { StudentSidebarComponent } from './student-sidebar.component';

@Component({
  selector: 'ur-student-layout',
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslocoPipe,
    StudentSidebarComponent,
    StudentNotificationsPanelComponent,
  ],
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
            <form class="desktop-search" (ngSubmit)="submitHeaderSearch()">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                name="headerQuery"
                [attr.aria-label]="'searchPortal' | transloco"
                [placeholder]="'searchPortal' | transloco"
                [(ngModel)]="searchQuery"
              />
            </form>
          </div>

          <div class="header-actions">
            <div class="notifications-menu-wrap" (click)="$event.stopPropagation()">
              <button
                #bellTrigger
                type="button"
                class="icon-action bell-trigger"
                [class.active]="notificationsOpen()"
                [attr.aria-label]="'notifications.title' | transloco"
                aria-haspopup="dialog"
                [attr.aria-expanded]="notificationsOpen()"
                aria-controls="student-notifications-panel"
                (click)="toggleNotifications($event)"
              >
                <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
                     stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 17h14c-2-2-2-4-2-7a5 5 0 0 0-10 0c0 3 0 5-2 7Zm5 3h4"/>
                </svg>
                @if (notificationsService.unreadCount() > 0) {
                  <span class="bell-unread-badge" aria-hidden="true"></span>
                }
              </button>

              @if (notificationsOpen()) {
                <ur-student-notifications-panel
                  id="student-notifications-panel"
                  (closePanel)="closeNotifications($event)"
                />
              }
            </div>

            <div class="profile-menu-wrap">
              <button
                type="button"
                class="profile-trigger"
                [attr.aria-label]="'profile' | transloco"
                [attr.aria-expanded]="profileMenuOpen()"
                (click)="toggleProfileMenu($event)"
              >
                <span class="avatar" aria-hidden="true">{{ initials() }}</span>
                <span class="profile-meta">
                  <strong>{{ displayName() }}</strong>
                  @if (session.current()?.user?.grade; as gr) {
                    <small>Grade {{ gr }} · {{ session.current()?.user?.medium || 'A/L' }}</small>
                  } @else {
                    <small>G.C.E. A/L</small>
                  }
                </span>
              </button>

              @if (profileMenuOpen()) {
                <div class="profile-dropdown" role="menu">
                  <a routerLink="/student/profile" role="menuitem" (click)="profileMenuOpen.set(false)">
                    My profile
                  </a>
                  <a routerLink="/student/account-settings" role="menuitem" (click)="profileMenuOpen.set(false)">
                    Settings
                  </a>
                  <button type="button" role="menuitem" class="danger-item" (click)="openLogoutConfirm()">
                    Log out
                  </button>
                </div>
              }
            </div>
          </div>
        </header>

        <main class="dev3-wave-background">
          @if (session.previewRole()) {
            <p class="preview-note">{{ 'previewSample' | transloco }}</p>
          }
          @if (showPageBack()) {
            <div class="student-page-navigation">
              <a class="student-page-back" routerLink="/student/dashboard">{{ 'back' | transloco }}</a>
            </div>
          }
          <router-outlet />
        </main>
      </div>
    </div>

    @if (logoutConfirmOpen()) {
      <div class="logout-backdrop" (click)="logoutConfirmOpen.set(false)">
        <div
          class="logout-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="urguru-logout-title"
          aria-describedby="urguru-logout-desc"
          (click)="$event.stopPropagation()"
        >
          <h2 id="urguru-logout-title">Log out?</h2>
          <p id="urguru-logout-desc">
            You will return to the sign in screen. Your saved preferences and demo content will stay here.
          </p>
          <div class="logout-actions">
            <button type="button" class="cancel-btn" (click)="logoutConfirmOpen.set(false)">
              Cancel
            </button>
            <button type="button" class="confirm-btn" (click)="confirmLogout()">
              Log out
            </button>
          </div>
        </div>
      </div>
    }

    <nav class="tab-bar" [attr.aria-label]="'studentNavigation' | transloco">
      @for (tab of tabs; track tab.path) {
        <a [routerLink]="['/student', tab.path]" routerLinkActive="active" ariaCurrentWhenActive="page">
          <span aria-hidden="true">{{ tab.icon }}</span>{{ tab.label | transloco }}
        </a>
      }
    </nav>
  `,
  styles: [`
    :host {
      display:block;
      min-height:100dvh;
      color:#0e1d44;
      background-color:#f1f8ff;
    }
    .student-shell {
      display:flex;
      min-height:100dvh;
      background-color:#f1f8ff;
      overflow-x:clip;
    }
    ur-student-sidebar {
      background-color:#081638;
    }
    .student-main-region {
      flex:1;
      min-width:0;
      display:flex;
      flex-direction:column;
      min-height:100dvh;
      background-color:#f1f8ff;
    }
    .student-header {
      --header-surface: #172e59;
      --header-surface-hover: #214074;
      --header-border: #57739e;
      --header-text: #f8fbff;
      --header-muted: #c7d8f2;
      display:flex; align-items:center; justify-content:space-between; min-height:68px;
      padding:0 24px; border-bottom:1px solid #243c69; background:var(--dev3-ink, #0b1b45);
      color:var(--header-text); gap:12px;
    }
    .header-left, .header-actions { display:flex; align-items:center; gap:12px; }
    .header-left { flex:1; min-width:0; }
    .header-actions { margin-inline-start:auto; flex-shrink:0; }
    .student-header a { color:inherit; text-decoration:none; }
    .notifications-menu-wrap { position:relative; }
    .icon-action { position:relative; display:grid; place-items:center; min-width:42px; min-height:42px; border-radius:11px;
      border:1px solid var(--header-border); background:var(--header-surface); color:var(--header-text);
      padding:0; cursor:pointer; font:inherit; }
    .bell-unread-badge { position:absolute; top:9px; right:9px; width:8px; height:8px; border-radius:50%;
      background:#80baff; box-shadow:0 0 0 2px var(--header-surface); pointer-events:none; }
    .desktop-search { display:flex; align-items:center; gap:10px; min-height:40px; padding:0 14px;
      width:min(100%, 360px); border:1px solid var(--header-border); border-radius:12px;
      background:var(--header-surface); color:var(--header-muted); }
    .desktop-search input { border:0; outline:0; width:100%; min-width:0; background:transparent; font:inherit;
      font-size:.9rem; color:var(--header-text); color-scheme:dark; }
    .desktop-search input::placeholder { color:var(--header-muted); opacity:1; }
    .profile-menu-wrap { position:relative; }
    .profile-trigger { display:flex; align-items:center; gap:9px; padding:4px 10px 4px 5px;
      border:1px solid var(--header-border); border-radius:13px; background:var(--header-surface);
      color:var(--header-text); cursor:pointer; font:inherit; }
    .avatar { display:grid; place-items:center; width:36px; height:36px; background:#c4dcff;
      border-radius:10px; color:#302a85; font-weight:800; font-size:.85rem; flex-shrink:0; }
    .profile-meta { display:grid; text-align:left; line-height:1.2; }
    .profile-meta strong { font-size:.875rem; max-width:130px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .profile-meta small { font-size:.75rem; color:var(--header-muted); }
    .profile-dropdown { position:absolute; right:0; top:calc(100% + 6px); min-width:176px; padding:6px;
      background:#fff; border:1px solid #d6e4f8; border-radius:14px; box-shadow:0 14px 36px rgba(9,30,80,.14);
      display:grid; gap:2px; z-index:45; }
    .profile-dropdown a, .profile-dropdown button { display:flex; align-items:center; width:100%;
      padding:9px 12px; border:0; border-radius:9px; background:transparent; color:#0e1d44;
      font:inherit; font-size:.86rem; font-weight:600; text-align:left; cursor:pointer; text-decoration:none; box-sizing:border-box; }
    .profile-dropdown a:hover, .profile-dropdown button:hover { background:#eef5ff; }
    .profile-dropdown .danger-item { color:#b91c1c; }
    .mobile-menu-toggle { display:none; place-items:center; width:44px; height:44px;
      border:1px solid var(--header-border); border-radius:10px; background:var(--header-surface);
      color:var(--header-text); font-size:1.1rem; cursor:pointer; }
    .icon-action:hover, .icon-action.active, .profile-trigger:hover, .profile-trigger[aria-expanded="true"],
    .mobile-menu-toggle:hover, .mobile-menu-toggle[aria-expanded="true"] {
      background:var(--header-surface-hover);
    }
    .desktop-search:focus-within, .icon-action:focus-visible, .profile-trigger:focus-visible,
    .mobile-menu-toggle:focus-visible {
      outline:2px solid #a4ccff;
      outline-offset:2px;
    }
    main {
      display:flow-root;
      flex:1;
      min-width:0;
    }
    .student-page-navigation {
      box-sizing:border-box;
      width:min(100%, 1480px);
      margin-inline:auto;
      padding:24px clamp(16px, 4vw, 36px) 0;
    }
    .student-page-back {
      display:inline-flex;
      align-items:center;
      min-height:24px;
      color:#1d4ed8;
      font-size:13px;
      font-weight:700;
      text-decoration:none;
    }
    .student-page-back:hover { text-decoration:underline; }
    .student-page-back:focus-visible { outline:2px solid #1d4ed8; outline-offset:4px; }
    .preview-note { margin:12px 16px 0; color:#526487; font-size:.8rem; }
    .logout-backdrop { position:fixed; inset:0; z-index:80; background:rgba(8,23,58,.52);
      display:grid; place-items:center; padding:16px; }
    .logout-dialog { width:min(390px, 100%); background:#fff; border:1px solid #d5e4ff;
      border-radius:18px; padding:24px; box-shadow:0 24px 70px rgba(9,30,80,.22); color:#101b43; }
    .logout-dialog h2 { margin:0 0 8px; font-size:1.35rem; }
    .logout-dialog p { margin:0; color:#51627d; font-size:.9rem; line-height:1.55; }
    .logout-actions { display:flex; justify-content:flex-end; gap:10px; margin-top:22px; }
    .logout-actions button { min-height:42px; padding:9px 18px; border-radius:11px; font:inherit;
      font-size:.88rem; font-weight:700; cursor:pointer; }
    .logout-actions .cancel-btn { background:#fff; border:1px solid #b9d1fa; color:#0d47ff; }
    .logout-actions .confirm-btn { background:#0d47ff; border:1px solid #0d47ff; color:#fff; }
    .tab-bar { display:none; }
    @media (min-width:761px) {
      .student-shell:has(ur-student-classes) {
        height:100dvh;
        overflow:hidden;
      }
      .student-main-region:has(ur-student-classes) {
        min-height:0;
      }
      .student-main-region:has(ur-student-classes) .student-header {
        flex-shrink:0;
      }
      main:has(> ur-student-classes) {
        min-height:0;
        overflow-y:auto;
        overscroll-behavior-y:contain;
      }
    }
    @media (max-width:760px) {
      ur-student-sidebar { background-color:transparent; }
      .student-header { min-height:64px; padding:0 14px; }
      .desktop-search, .profile-meta { display:none; }
      .profile-trigger { padding:3px; border:0; background:transparent; }
      .mobile-menu-toggle { display:grid; }
      main {
        min-height:calc(100dvh - 64px);
        padding-bottom:calc(68px + env(safe-area-inset-bottom));
      }
      .tab-bar { display:flex; position:fixed; inset:auto 0 0; z-index:10; padding:4px 6px env(safe-area-inset-bottom);
        background:#fff; border-top:1px solid #d6e4f8; }
      .tab-bar a { flex:1; min-width:0; min-height:52px; display:grid; justify-items:center; align-content:center;
        gap:2px; font-size:.72rem; color:#526487; text-decoration:none; }
      .tab-bar span { font-size:1.1rem; }
      .tab-bar .active { background:#e5efff; color:#4f46e5; }
    }
  `],
})
export class LayoutComponent implements OnInit {
  readonly session = inject(SessionService);
  readonly notificationsService = inject(StudentNotificationsService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly showPageBack = toSignal(this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    map((event) => this.hasPageBack(event.urlAfterRedirects)),
  ), { initialValue: this.hasPageBack(this.router.url) });

  private hasPageBack(url: string): boolean {
    const [section, page, child] = this.router.parseUrl(url).root.children['primary']?.segments ?? [];
    if (section?.path !== 'student' || !page || page.path === 'dashboard') return false;
    if (page.path === 'classes' && !!child) return false;
    return true;
  }

  @ViewChild('bellTrigger') private readonly bellTrigger?: ElementRef<HTMLButtonElement>;

  readonly mobileMenuOpen = signal(false);
  readonly notificationsOpen = signal(false);
  readonly profileMenuOpen = signal(false);
  readonly logoutConfirmOpen = signal(false);
  searchQuery = '';

  ngOnInit(): void {
    const current = this.session.current();
    if (current?.role === 'student' && current.accessToken?.trim() && !current.user?.fullName) {
      this.auth.getMe().pipe(catchError(() => EMPTY)).subscribe();
    }
  }

  readonly tabs = [
    { path: 'dashboard', label: 'home', icon: '⌂' },
    { path: 'subjects', label: 'explore', icon: '⌕' },
    { path: 'classes', label: 'myClasses', icon: '▤' },
    { path: 'support', label: 'support', icon: '♡' },
    { path: 'profile', label: 'profile', icon: '◎' },
  ];

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.notificationsOpen()) {
      this.notificationsOpen.set(false);
    }
    if (this.profileMenuOpen()) {
      this.profileMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    const wasNotificationsOpen = this.notificationsOpen();
    this.notificationsOpen.set(false);
    this.profileMenuOpen.set(false);
    this.logoutConfirmOpen.set(false);
    if (wasNotificationsOpen) {
      this.focusBellTrigger();
    }
  }

  initials(): string {
    const name = this.session.current()?.user?.fullName?.trim();
    return name ? name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() : 'S';
  }

  displayName(): string {
    return this.session.current()?.user?.fullName?.trim() || 'Student Profile';
  }

  submitHeaderSearch(): void {
    const q = this.searchQuery.trim();
    void this.router.navigate(['/student/subjects'], {
      queryParams: { screen: 'HO-02', q: q || null },
    });
  }

  toggleNotifications(event: MouseEvent): void {
    event.stopPropagation();
    this.profileMenuOpen.set(false);
    const nextOpen = !this.notificationsOpen();
    this.notificationsOpen.set(nextOpen);
    if (!nextOpen) {
      this.focusBellTrigger();
    }
  }

  closeNotifications(reason: NotificationsPanelCloseReason = 'button'): void {
    if (!this.notificationsOpen()) return;
    this.notificationsOpen.set(false);
    if (reason === 'button' || reason === 'escape') {
      this.focusBellTrigger();
    }
  }

  toggleProfileMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.notificationsOpen.set(false);
    this.profileMenuOpen.update((v) => !v);
  }

  private focusBellTrigger(): void {
    this.bellTrigger?.nativeElement.focus({ preventScroll: true });
  }

  openLogoutConfirm(): void {
    this.profileMenuOpen.set(false);
    this.logoutConfirmOpen.set(true);
  }

  confirmLogout(): void {
    this.logoutConfirmOpen.set(false);
    this.auth.logout().subscribe({
      next: () => void this.router.navigate(['/student/login'], { replaceUrl: true }),
      error: () => {
        this.session.clear();
        void this.router.navigate(['/student/login'], { replaceUrl: true });
      },
    });
  }

  leave(): void {
    this.session.clear();
    void this.router.navigate(['/student/login']);
  }
}
