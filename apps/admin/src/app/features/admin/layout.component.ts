import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { ADMIN_NAV_GROUPS } from './navigation';
import { AdminThemeService } from './shared/admin-theme.service';

@Component({
  selector: 'ur-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe],
  template: `
    <div class="adm-shell">
      @if (mobileMenuOpen()) {
        <div class="adm-backdrop" (click)="mobileMenuOpen.set(false)" aria-hidden="true"></div>
      }

      <aside class="adm-sidebar" [class.open]="mobileMenuOpen()" aria-label="Admin navigation">
        <div class="adm-brand">
          <img src="assets/ur-guru-logo-clean.png" alt="UR GURU" width="38" height="38" />
          <div>
            <strong>{{ 'brand' | transloco }}</strong>
            <span>{{ 'admin.portalTitle' | transloco }}</span>
          </div>
          <button type="button" class="close-drawer" (click)="mobileMenuOpen.set(false)" [attr.aria-label]="'admin.closeMenu' | transloco">✕</button>
        </div>

        <nav class="adm-nav">
          @for (group of visibleGroups(); track group.groupKey) {
            <div class="nav-group">
              <div class="nav-group-label">{{ group.groupKey | transloco }}</div>
              @for (item of group.items; track item.path) {
                <a
                  [routerLink]="'/admin/' + item.path"
                  routerLinkActive="active"
                  ariaCurrentWhenActive="page"
                  (click)="mobileMenuOpen.set(false)"
                >
                  {{ item.labelKey | transloco }}
                </a>
              }
            </div>
          }
        </nav>
      </aside>

      <div class="adm-main-col">
        <header class="adm-topbar">
          <div class="topbar-left">
            <button
              type="button"
              class="adm-btn menu-btn"
              (click)="mobileMenuOpen.set(true)"
              [attr.aria-label]="'admin.openMenu' | transloco"
            >
              ☰
            </button>
            <div class="crumb">
              <span class="crumb-root">UR GURU · Admin</span>
              <span class="crumb-sep">/</span>
              <span class="crumb-cur">{{ currentSection() }}</span>
            </div>
          </div>

          <div class="topbar-right">
            <span class="role-pill">{{ roleLabel() }}</span>
          </div>
        </header>

        @if (session.previewRole()) {
          <div class="preview-banner" role="status">
            {{ 'admin.readOnlyPreview' | transloco }}
          </div>
        }

        <main class="adm-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .adm-shell { display: grid; grid-template-columns: 268px minmax(0, 1fr); min-height: 100vh; background: #f4f7fb; }
    .adm-sidebar {
      background: #0b1a3d;
      color: #e2e8f0;
      padding: 20px 14px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      position: sticky;
      top: 0;
      align-self: start;
      box-sizing: border-box;
      height: 100vh;
      height: 100dvh;
      overflow-y: auto;
      overscroll-behavior-y: contain;
    }
    .adm-brand { display: flex; align-items: center; gap: 10px; padding: 4px 6px; }
    .adm-brand img { border-radius: 10px; background: #fff; padding: 2px; object-fit: contain; }
    .adm-brand strong { display: block; font-size: 16px; font-weight: 800; color: #fff; letter-spacing: 0.04em; }
    .adm-brand span { display: block; font-size: 11px; color: #93c5fd; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }
    .close-drawer { display: none; margin-left: auto; min-width: 44px; min-height: 44px; background: transparent; border: 1px solid #334155; border-radius: 10px; color: #fff; font-size: 18px; cursor: pointer; }
    .adm-nav { display: grid; gap: 16px; }
    .nav-group { display: grid; gap: 4px; }
    .nav-group-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; padding: 0 10px 4px; }
    .nav-group a { display: flex; align-items: center; min-height: 44px; padding: 0 12px; border-radius: 10px; color: #cbd5e1; text-decoration: none; font-size: 14px; font-weight: 500; transition: background-color 0.15s ease, color 0.15s ease; }
    .nav-group a:hover { background: #142a5c; color: #fff; }
    .nav-group a.active { background: linear-gradient(90deg, #0d47ff, #0284c7); color: #fff; font-weight: 700; }
    .adm-main-col { min-width: 0; display: flex; flex-direction: column; }
    .adm-topbar { background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; position: sticky; top: 0; z-index: 20; }
    .topbar-left, .topbar-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .menu-btn { display: none; min-width: 44px; padding: 0 12px; font-size: 18px; }
    .crumb { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #475569; }
    .crumb-root { font-weight: 700; color: #0b1a3d; }
    .crumb-cur { font-weight: 600; color: #0d47ff; text-transform: capitalize; }
    .role-pill { padding: 6px 12px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 12px; font-weight: 700; text-transform: uppercase; }
    .lang-select { width: auto; min-width: 110px; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
    .preview-banner { background: #fff7ed; border-bottom: 1px solid #fed7aa; color: #9a3412; padding: 10px 24px; font-size: 13px; font-weight: 600; }
    .adm-content { padding: 24px; max-width: 1280px; width: 100%; margin: 0 auto; box-sizing: border-box; }
    .adm-backdrop { display: none; }

    @media (max-width: 960px) {
      .adm-shell { grid-template-columns: 1fr; }
      .menu-btn { display: inline-flex; }
      .close-drawer { display: inline-flex; align-items: center; justify-content: center; }
      .adm-backdrop { display: block; position: fixed; inset: 0; background: rgba(11, 26, 61, 0.5); z-index: 40; }
      .adm-sidebar { position: fixed; left: 0; top: 0; width: min(280px, 100%); z-index: 50; transform: translateX(-100%); transition: transform 0.2s ease; }
      .adm-sidebar.open { transform: translateX(0); }
      .adm-topbar { padding: 12px 16px; }
      .adm-content { padding: 16px; }
    }
  `],
})
export class LayoutComponent {
  readonly session = inject(SessionService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(TranslocoService);
  protected readonly preference = inject(LanguagePreference);
  private readonly theme = inject(AdminThemeService);

  readonly mobileMenuOpen = signal(false);
  readonly currentPath = signal(this.router.url);

  readonly visibleGroups = computed(() =>
    ADMIN_NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((i) => this.session.hasRole(i.roles)),
    })).filter((g) => g.items.length > 0)
  );

  readonly currentSection = computed(() => {
    const clean = this.currentPath().split('?')[0].replace(/^\/admin\/?/, '');
    const seg = clean.split('/')[0] || 'dashboard';
    return seg.replace(/-/g, ' ');
  });

  readonly roleLabel = computed(() => this.session.previewRole() ?? this.session.current()?.role ?? 'staff');

  constructor() {
    this.i18n.setActiveLang(this.preference.current());
    document.documentElement.lang = this.preference.current();
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.currentPath.set(this.router.url);
    });
  }

  setLanguage(lang: string): void {
    if (['en', 'ta', 'si'].includes(lang)) {
      this.preference.set(lang);
      this.i18n.setActiveLang(lang);
      document.documentElement.lang = lang;
    }
  }

  signOut(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigate(['/login'], { replaceUrl: true }),
      error: () => {
        this.session.clear();
        void this.router.navigate(['/login'], { replaceUrl: true });
      },
    });
  }
}
