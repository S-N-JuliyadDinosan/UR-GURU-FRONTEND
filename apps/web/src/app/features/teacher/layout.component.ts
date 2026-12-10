import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TUTOR_NAV_GROUPS, TutorNavItem, navigation } from './navigation';
import { SessionNoticeComponent } from './session-notice.component';
import { TutorSessionState } from './session-state.service';
import { pendingTeacherPaths, teacherWorkspaceApproved } from './teacher-session.guard';
import { TutorTextPipe } from './tutor-text.pipe';
import { TeacherWorkspace } from './workspace';

@Component({
  selector: 'ur-teacher-layout',
  providers: [TeacherWorkspace],
  imports: [RouterLink, RouterLinkActive, RouterOutlet, TutorTextPipe, SessionNoticeComponent],
  template: `
    <ur-teacher-session-notice />
    <div class="tutor-workspace ink-shell">
      <aside class="ink-rail desktop-rail" aria-label="Tutor sidebar">
        <div class="rail-header">
          <p class="rail-brand">UR GURU</p>
          <p class="rail-eyebrow">{{ 'Tutor Workspace' | tutorText }}</p>
        </div>

        <nav class="rail-nav" aria-label="Tutor">
          @for (group of groupedItems(); track group.id) {
            <div class="rail-group">
              <p class="rail-group-label">{{ group.id | tutorText }}</p>
              <ul class="rail-list">
                @for (item of group.items; track item.path) {
                  <li>
                    <a
                      class="rail-link"
                      [routerLink]="'/teacher/' + item.path"
                      routerLinkActive="active"
                      ariaCurrentWhenActive="page"
                    >
                      <span class="rail-icon" aria-hidden="true">
                        @switch (item.icon) {
                          @case ('dashboard') {
                            <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                          }
                          @case ('inbox') {
                            <svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                          }
                          @case ('forum') {
                            <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                          }
                          @case ('students') {
                            <svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                          }
                          @case ('attendance') {
                            <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>
                          }
                          @case ('classes') {
                            <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                          }
                          @case ('batches') {
                            <svg viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>
                          }
                          @case ('demo-videos') {
                            <svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3Z"/></svg>
                          }
                          @case ('live-sessions') {
                            <svg viewBox="0 0 24 24"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>
                          }
                          @case ('xact') {
                            <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
                          }
                          @case ('assignments') {
                            <svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                          }
                          @case ('xact-reports') {
                            <svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
                          }
                          @case ('explanation-videos') {
                            <svg viewBox="0 0 24 24"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
                          }
                          @case ('verification') {
                            <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>
                          }
                          @case ('profile') {
                            <svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                          }
                          @case ('resources') {
                            <svg viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>
                          }
                          @case ('earnings') {
                            <svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>
                          }
                          @case ('notifications') {
                            <svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                          }
                          @default {
                            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>
                          }
                        }
                      </span>
                      <span class="rail-label">{{ item.label | tutorText }}</span>
                    </a>
                  </li>
                }
              </ul>
            </div>
          }
        </nav>

        <button type="button" class="rail-exit" (click)="leave()">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>{{ 'Exit session' | tutorText }}</span>
        </button>
      </aside>

      <div class="ink-main-col">
        <header class="ink-topbar">
          <div class="topbar-left">
            <button
              #menuToggleBtn
              type="button"
              class="mobile-menu-btn"
              aria-label="Open menu"
              [attr.aria-expanded]="mobileMenuOpen()"
              (click)="openMobileMenu()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7"/>
                <line x1="4" y1="12" x2="20" y2="12"/>
                <line x1="4" y1="17" x2="20" y2="17"/>
              </svg>
            </button>
            <span class="topbar-eyebrow">{{ 'Tutor Workspace' | tutorText }}</span>
          </div>

          <div class="topbar-actions">
            <label class="lang-picker">
              <span class="sr-only">{{ 'Language' | tutorText }}</span>
              <select
                #lang
                [attr.aria-label]="'Language' | tutorText"
                [value]="preference.current()"
                (change)="setLanguage(lang.value)"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ்</option>
                <option value="si">සිංහල</option>
              </select>
            </label>

            <a
              class="topbar-bell"
              routerLink="/teacher/notifications"
              [attr.aria-label]="'Notifications' | tutorText"
              [title]="'Notifications' | tutorText"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
              </svg>
            </a>
          </div>
        </header>

        <main class="ink-canvas content">
          <div class="ink-container">
            @if (session.previewRole()) {
              <div class="ink-notice">{{ 'Demo workspace · Sample data' | tutorText }}</div>
            }
            @if (state.error()) {
              <div class="ink-notice error" role="alert">{{ state.error() | tutorText }}</div>
            }
            <router-outlet />
          </div>
        </main>
      </div>

      @if (mobileMenuOpen()) {
        <div class="drawer-backdrop" (click)="closeMobileMenu()" aria-hidden="true"></div>
        <aside class="ink-rail mobile-drawer" aria-label="Tutor navigation drawer">
          <div class="rail-header drawer-header">
            <div>
              <p class="rail-brand">UR GURU</p>
              <p class="rail-eyebrow">{{ 'Tutor Workspace' | tutorText }}</p>
            </div>
            <button type="button" class="drawer-close" aria-label="Close menu" (click)="closeMobileMenu()">✕</button>
          </div>

          <nav class="rail-nav" aria-label="Tutor mobile navigation">
            @for (group of groupedItems(); track group.id) {
              <div class="rail-group">
                <p class="rail-group-label">{{ group.id | tutorText }}</p>
                <ul class="rail-list">
                  @for (item of group.items; track item.path) {
                    <li>
                      <a
                        class="rail-link"
                        [routerLink]="'/teacher/' + item.path"
                        routerLinkActive="active"
                        ariaCurrentWhenActive="page"
                        (click)="closeMobileMenu(false)"
                      >
                        <span class="rail-label">{{ item.label | tutorText }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </div>
            }
          </nav>

          <button type="button" class="rail-exit" (click)="leave()">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>{{ 'Exit session' | tutorText }}</span>
          </button>
        </aside>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100dvh;
      overflow: hidden;
      --ink-rail: #073B38;
      --ink-rail-gradient: linear-gradient(180deg, #094440 0%, #06322F 100%);
      --ink-rail-heading: #93C4BE;
      --ink-rail-muted: #D7EFEA;
      --ink-rail-active: linear-gradient(90deg, #0F9D8A 0%, #14B8A6 100%);
      --ink-rail-hover: rgba(255, 255, 255, 0.09);
      --ink-rail-focus: #5EEAD4;
      --ink-canvas: #F0FAF8;
      --ink-paper: #FFFFFF;
      --ink-ink: #092F31;
      --ink-muted: #4B6E6D;
      --ink-line: #CDE8E3;
      --tutor-primary: #00796B;
      --tutor-primary-hover: #00665A;
      --tutor-primary-active: #005248;
      --tutor-secondary-bg: #FFFFFF;
      --tutor-secondary-border: #A8DBD2;
      --tutor-secondary-hover: #EAF7F4;
      --tutor-secondary-text: #00796B;
      --tutor-focus-ring: #5EEAD4;
      font-family: 'Instrument Sans', 'Noto Sans Tamil', 'Noto Sans Sinhala', system-ui, -apple-system, sans-serif;
      color: var(--ink-ink);
    }

    .ink-shell {
      display: flex;
      height: 100%;
      min-height: 0;
      background: #F0FAF8;
      color: var(--ink-ink);
    }

    .ink-rail {
      width: 256px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      background: var(--ink-rail-gradient);
      color: var(--ink-rail-muted);
      padding: 24px 0 16px;
      min-height: 0;
    }

    .rail-header {
      padding: 0 20px;
      flex-shrink: 0;
    }

    .rail-brand {
      margin: 0;
      font-size: 19px;
      font-weight: 700;
      letter-spacing: 0.01em;
      color: #FFFFFF;
    }

    .rail-eyebrow {
      margin: 4px 0 0;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: var(--ink-rail-heading);
    }

    .rail-nav {
      margin-top: 20px;
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 0;
      scrollbar-width: none;
      -ms-overflow-style: none;
    }

    .rail-nav::-webkit-scrollbar {
      display: none;
    }

    .rail-group + .rail-group {
      margin-top: 18px;
    }

    .rail-group-label {
      margin: 0 0 8px;
      padding: 0 24px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: var(--ink-rail-heading);
    }

    .rail-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 2px;
    }

    .rail-link {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 44px;
      margin: 0 11px;
      padding: 6px 14px;
      border-radius: 12px;
      color: var(--ink-rail-muted);
      text-decoration: none;
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.25;
      transition: background-color 140ms ease, color 140ms ease;
    }

    .rail-link:hover:not(.active) {
      background: var(--ink-rail-hover);
      color: #FFFFFF;
    }

    .rail-link.active {
      background: var(--ink-rail-active);
      color: #FFFFFF;
      font-weight: 600;
    }

    .rail-link:focus-visible,
    .rail-exit:focus-visible,
    .mobile-menu-btn:focus-visible,
    .topbar-bell:focus-visible,
    .lang-picker select:focus-visible,
    .drawer-close:focus-visible {
      outline: 2px solid var(--ink-rail-focus);
      outline-offset: 2px;
    }

    .rail-icon {
      width: 17px;
      height: 17px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .rail-icon svg,
    .rail-exit svg,
    .mobile-menu-btn svg,
    .topbar-bell svg {
      width: 17px;
      height: 17px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.85;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .rail-label {
      overflow-wrap: anywhere;
    }

    .rail-exit {
      margin: 14px 11px 0;
      min-height: 42px;
      padding: 8px 14px;
      display: inline-flex;
      align-items: center;
      gap: 12px;
      border: 0;
      border-radius: 12px;
      background: transparent;
      color: var(--ink-rail-muted);
      font: inherit;
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
      flex-shrink: 0;
      transition: background-color 140ms ease, color 140ms ease;
    }

    .rail-exit:hover {
      background: var(--ink-rail-hover);
      color: #FFFFFF;
    }

    .ink-main-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .ink-topbar {
      --header-surface: #0D4B47;
      --header-surface-hover: #145D58;
      --header-border: #3B7C77;
      --header-text: #F4FCFA;
      --header-muted: #B8DFD9;
      min-height: 68px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 24px;
      background: #073B38;
      border-bottom: 1px solid #125651;
      color: var(--header-text);
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .topbar-eyebrow {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--header-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .lang-picker select {
      min-height: 40px;
      border: 1px solid var(--header-border);
      border-radius: 12px;
      background: var(--header-surface);
      color: var(--header-text);
      color-scheme: dark;
      font: inherit;
      font-size: 13.5px;
      font-weight: 600;
      padding: 0 12px;
      cursor: pointer;
    }

    .lang-picker select:hover {
      background: var(--header-surface-hover);
    }

    .topbar-bell {
      min-width: 42px;
      min-height: 42px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--header-border);
      border-radius: 11px;
      background: var(--header-surface);
      color: var(--header-text);
      text-decoration: none;
    }

    .topbar-bell:hover {
      background: var(--header-surface-hover);
    }

    .topbar-bell:focus-visible,
    .lang-picker select:focus-visible,
    .mobile-menu-btn:focus-visible {
      outline: 2px solid #5EEAD4;
      outline-offset: 2px;
    }

    .ink-canvas {
      flex: 1 1 0%;
      width: 100%;
      max-width: none;
      height: auto;
      min-width: 0;
      min-height: 0;
      margin: 0;
      padding: 0;
      align-self: stretch;
      overflow-y: auto;
      overflow-x: hidden;
      background-color: #F0FAF8;
    }

    .ink-container {
      width: 100%;
      max-width: 1192px;
      min-width: 0;
      padding: 20px clamp(16px, 4vw, 36px) 44px;
    }

    .ink-notice {
      margin-bottom: 16px;
      padding: 10px 14px;
      border: 1px solid #CDE8E3;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.94);
      font-size: 13px;
      color: #092F31;
    }

    .ink-notice.error {
      border-color: #f3c4c4;
      background: #fef2f2;
      color: #7f1d1d;
    }

    .mobile-menu-btn {
      display: none;
      width: 42px;
      height: 42px;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--header-border);
      border-radius: 10px;
      background: var(--header-surface);
      color: var(--header-text);
      cursor: pointer;
      padding: 0;
    }

    .mobile-menu-btn:hover {
      background: var(--header-surface-hover);
    }

    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(20, 18, 15, 0.52);
    }

    .mobile-drawer {
      position: fixed;
      top: 0;
      left: 0;
      bottom: 0;
      z-index: 61;
      width: min(280px, 84vw);
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.28);
    }

    .drawer-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }

    .drawer-close {
      border: 0;
      background: transparent;
      color: var(--ink-rail-muted);
      font-size: 18px;
      line-height: 1;
      padding: 4px 8px;
      cursor: pointer;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    @media (max-width: 767px) {
      .desktop-rail {
        display: none;
      }

      .mobile-menu-btn {
        display: inline-flex;
      }

      .ink-topbar {
        padding: 0 16px;
      }

      .ink-canvas {
        padding: 0;
      }

      .ink-container {
        padding: 16px 16px 36px;
      }
    }
  `],
})
export class LayoutComponent {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  protected readonly i18n = inject(TranslocoService);
  protected readonly preference = inject(LanguagePreference);
  protected readonly state = inject(TutorSessionState);

  readonly mobileMenuOpen = signal(false);
  readonly menuToggleBtn = viewChild<ElementRef<HTMLButtonElement>>('menuToggleBtn');

  constructor() {
    this.i18n.setActiveLang(this.preference.current());
    document.documentElement.lang = this.preference.current();

    effect(() => {
      if (!this.session.current() && !this.session.previewRole()) {
        void this.router.navigate(['/teacher/portal'], {
          queryParams: { step: 'sign-in' },
          replaceUrl: true,
        });
      }
    });
  }

  readonly items = computed<TutorNavItem[]>(() =>
    teacherWorkspaceApproved(this.session)
      ? navigation
      : navigation.filter(({ path }) => pendingTeacherPaths.has(path)),
  );

  readonly groupedItems = computed(() => {
    const visible = this.items().filter((item) => this.session.hasRole(item.roles));
    return TUTOR_NAV_GROUPS
      .map((id) => ({
        id,
        items: visible.filter((item) => item.group === id),
      }))
      .filter((group) => group.items.length > 0);
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mobileMenuOpen()) {
      this.closeMobileMenu();
    }
  }

  openMobileMenu(): void {
    this.mobileMenuOpen.set(true);
  }

  closeMobileMenu(restoreFocus = true): void {
    if (!this.mobileMenuOpen()) return;
    this.mobileMenuOpen.set(false);
    if (restoreFocus) {
      queueMicrotask(() => this.menuToggleBtn()?.nativeElement.focus());
    }
  }

  setLanguage(lang: string): void {
    if (['en', 'ta', 'si'].includes(lang)) {
      this.preference.set(lang);
      this.i18n.setActiveLang(lang);
    }
  }

  leave(): void {
    this.mobileMenuOpen.set(false);
    void this.session.logout();
    void this.router.navigate(['/teacher/portal'], {
      queryParams: { step: 'sign-in' },
      replaceUrl: true,
    });
  }
}
