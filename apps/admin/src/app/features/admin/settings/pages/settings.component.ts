import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { AdminThemePreference, AdminThemeService } from '../../shared/admin-theme.service';
import { AdminPageHeaderComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';

interface LanguageOption {
  code: 'en' | 'ta' | 'si';
  label: string;
  tag: string;
}

interface AppearanceOption {
  value: AdminThemePreference;
  labelKey: string;
  fallbackLabel: string;
  descKey: string;
  fallbackDesc: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', tag: 'EN' },
  { code: 'ta', label: 'தமிழ்', tag: 'TA' },
  { code: 'si', label: 'සිංහල', tag: 'SI' },
];

const APPEARANCE_OPTIONS: AppearanceOption[] = [
  {
    value: 'light',
    labelKey: 'admin.settings.themes.light',
    fallbackLabel: 'Light',
    descKey: 'admin.settings.themeHints.light',
    fallbackDesc: 'Bright workspace',
  },
  {
    value: 'dark',
    labelKey: 'admin.settings.themes.dark',
    fallbackLabel: 'Dark',
    descKey: 'admin.settings.themeHints.dark',
    fallbackDesc: 'Low-glare dark UI',
  },
  {
    value: 'system',
    labelKey: 'admin.settings.themes.system',
    fallbackLabel: 'System',
    descKey: 'admin.settings.themeHints.system',
    fallbackDesc: 'Match OS theme',
  },
];

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [RouterLink, TranslocoPipe, AdminPageHeaderComponent, AdminStatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ur-admin-page-header
      [title]="'admin.settings.title' | transloco"
      [subtitle]="'admin.settings.subtitle' | transloco"
    />

    <div class="adm-grid-2">
      <section class="adm-card settings-card" aria-labelledby="settings-lang-heading">
        <div class="card-head">
          <div>
            <h2 id="settings-lang-heading">{{ 'admin.settings.languageHeading' | transloco }}</h2>
            <p class="sub">{{ 'admin.settings.languageDesc' | transloco }}</p>
          </div>
          <ur-admin-status-badge [label]="activeLanguageLabel()" tone="info" />
        </div>

        <div
          class="choice-grid"
          role="radiogroup"
          [attr.aria-label]="'admin.settings.languageHeading' | transloco"
        >
          @for (lang of languages; track lang.code) {
            <button
              type="button"
              role="radio"
              class="choice-tile"
              [class.selected]="preference.current() === lang.code"
              [attr.aria-checked]="preference.current() === lang.code"
              (click)="setLanguage(lang.code)"
            >
              <strong>{{ lang.label }}</strong>
              <span>{{ lang.tag }}</span>
            </button>
          }
        </div>

        <p class="helper-note">{{ 'admin.settings.languageHint' | transloco }}</p>
      </section>

      <section class="adm-card settings-card" aria-labelledby="settings-theme-heading">
        <div class="card-head">
          <div>
            <h2 id="settings-theme-heading">{{ 'admin.settings.appearanceHeading' | transloco }}</h2>
            <p class="sub">{{ 'admin.settings.appearanceDesc' | transloco }}</p>
          </div>
          <ur-admin-status-badge [label]="activeThemeLabel() | transloco" tone="neutral" />
        </div>

        <div
          class="choice-grid"
          role="radiogroup"
          [attr.aria-label]="'admin.settings.appearanceHeading' | transloco"
        >
          @for (option of appearances; track option.value) {
            <button
              type="button"
              role="radio"
              class="choice-tile"
              [class.selected]="theme.preference() === option.value"
              [attr.aria-checked]="theme.preference() === option.value"
              (click)="setTheme(option.value)"
            >
              <strong>{{ option.labelKey | transloco }}</strong>
              <span>{{ option.descKey | transloco }}</span>
            </button>
          }
        </div>

        <p class="helper-note">
          {{ 'admin.settings.appearanceSaved' | transloco }}
          @if (theme.preference() === 'system') {
            <span>
              ({{ 'admin.settings.systemFollowing' | transloco }}:
              {{ (theme.systemTheme() === 'dark' ? 'admin.settings.themes.dark' : 'admin.settings.themes.light') | transloco }})
            </span>
          }
        </p>
      </section>

      <section class="adm-card settings-card" aria-labelledby="settings-security-heading">
        <div class="card-head">
          <div>
            <h2 id="settings-security-heading">{{ 'admin.settings.securityHeading' | transloco }}</h2>
            <p class="sub">{{ 'admin.settings.securityDesc' | transloco }}</p>
          </div>
        </div>

        <p class="body-copy">{{ 'admin.settings.securityBody' | transloco }}</p>

        <div class="action-row">
          <a class="adm-btn primary" routerLink="/admin/account">
            {{ 'admin.settings.openAccountLink' | transloco }}
          </a>
        </div>
      </section>

      <section class="adm-card settings-card" aria-labelledby="settings-session-heading">
        <div class="card-head">
          <div>
            <h2 id="settings-session-heading">{{ 'admin.settings.sessionHeading' | transloco }}</h2>
            <p class="sub">{{ 'admin.settings.sessionDesc' | transloco }}</p>
          </div>
          <ur-admin-status-badge [label]="roleLabel()" tone="success" />
        </div>

        <p class="body-copy">{{ 'admin.settings.signOutBody' | transloco }}</p>

        <div class="signout-row">
          <button type="button" class="adm-btn danger" (click)="signOut()">
            {{ 'admin.signOut' | transloco }}
          </button>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .settings-card {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
    }
    .card-head h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--adm-text);
    }
    .sub {
      margin: 4px 0 0;
      font-size: 13px;
      color: var(--adm-muted);
    }
    .choice-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .choice-tile {
      min-height: 68px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1.5px solid var(--adm-border);
      background: var(--adm-surface);
      color: var(--adm-text);
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 4px;
      transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
    }
    .choice-tile:hover {
      background: var(--adm-surface-hover);
      border-color: var(--adm-border-strong);
    }
    .choice-tile:focus-visible {
      outline: 2px solid var(--adm-blue);
      outline-offset: 2px;
    }
    .choice-tile.selected {
      border-color: var(--adm-blue);
      background: var(--adm-surface-selected);
      box-shadow: 0 0 0 1px var(--adm-blue);
    }
    .choice-tile strong {
      font-size: 14px;
      font-weight: 700;
      color: var(--adm-text);
    }
    .choice-tile span {
      font-size: 12px;
      color: var(--adm-muted);
    }
    .body-copy {
      margin: 0;
      font-size: 13px;
      line-height: 1.55;
      color: var(--adm-text-secondary);
    }
    .helper-note {
      margin: auto 0 0;
      font-size: 12px;
      color: var(--adm-muted);
    }
    .action-row,
    .signout-row {
      margin-top: auto;
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    @media (max-width: 720px) {
      .choice-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class SettingsPageComponent {
  protected readonly preference = inject(LanguagePreference);
  protected readonly theme = inject(AdminThemeService);
  private readonly i18n = inject(TranslocoService);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly languages = LANGUAGE_OPTIONS;
  readonly appearances = APPEARANCE_OPTIONS;

  readonly activeLanguageLabel = computed(() => {
    const code = this.preference.current();
    return LANGUAGE_OPTIONS.find((item) => item.code === code)?.label ?? 'English';
  });

  readonly activeThemeLabel = computed(() => {
    const pref = this.theme.preference();
    return (
      APPEARANCE_OPTIONS.find((item) => item.value === pref)?.labelKey ??
      'admin.settings.themes.system'
    );
  });

  readonly roleLabel = computed(
    () => this.session.previewRole() ?? this.session.current()?.role ?? 'staff',
  );

  setLanguage(lang: string): void {
    if (lang === 'en' || lang === 'ta' || lang === 'si') {
      this.preference.set(lang);
      this.i18n.setActiveLang(lang);
      document.documentElement.lang = lang;
    }
  }

  setTheme(preference: AdminThemePreference): void {
    this.theme.setPreference(preference);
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

