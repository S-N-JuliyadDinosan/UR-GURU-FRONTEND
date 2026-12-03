import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

export type AdminThemePreference = 'light' | 'dark' | 'system';
export type ResolvedAdminTheme = 'light' | 'dark';

export const ADMIN_THEME_STORAGE_KEY = 'ur-guru.admin-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';
const LIGHT_THEME_COLOR = '#0b1a3d';
const DARK_THEME_COLOR = '#0b1426';

@Injectable({ providedIn: 'root' })
export class AdminThemeService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly preferenceState = signal<AdminThemePreference>(this.readStoredPreference());
  private readonly systemThemeState = signal<ResolvedAdminTheme>(this.readSystemTheme());

  readonly preference = this.preferenceState.asReadonly();
  readonly systemTheme = this.systemThemeState.asReadonly();
  readonly resolvedTheme = computed<ResolvedAdminTheme>(() => {
    const pref = this.preferenceState();
    return pref === 'system' ? this.systemThemeState() : pref;
  });

  constructor() {
    this.listenToSystemTheme();
    this.applyTheme(this.resolvedTheme());
  }

  setPreference(preference: AdminThemePreference): void {
    this.preferenceState.set(preference);
    this.writeStoredPreference(preference);
    this.applyTheme(this.resolvedTheme());
  }

  private listenToSystemTheme(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia(DARK_QUERY);
    this.systemThemeState.set(mediaQuery.matches ? 'dark' : 'light');

    const onChange = (event: MediaQueryListEvent): void => {
      this.systemThemeState.set(event.matches ? 'dark' : 'light');
      this.applyTheme(this.resolvedTheme());
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', onChange);
      this.destroyRef.onDestroy(() => mediaQuery.removeEventListener('change', onChange));
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(onChange);
      this.destroyRef.onDestroy(() => mediaQuery.removeListener(onChange));
    }
  }

  private readSystemTheme(): ResolvedAdminTheme {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return 'light';
    }
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
  }

  private readStoredPreference(): AdminThemePreference {
    if (typeof localStorage === 'undefined') {
      return 'system';
    }
    try {
      const value = localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
      if (value === 'light' || value === 'dark' || value === 'system') {
        return value;
      }
    } catch {
      // Ignore storage access errors in restricted environments.
    }
    return 'system';
  }

  private writeStoredPreference(preference: AdminThemePreference): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(ADMIN_THEME_STORAGE_KEY, preference);
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }

  private applyTheme(theme: ResolvedAdminTheme): void {
    if (typeof document === 'undefined') {
      return;
    }
    const root = document.documentElement;
    root.dataset['adminTheme'] = theme;
    root.style.colorScheme = theme;

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
    }
  }
}

