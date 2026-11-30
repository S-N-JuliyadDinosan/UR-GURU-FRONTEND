import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '../auth/session-lifecycle';
export type TutorLanguage = 'en' | 'ta' | 'si';
@Injectable({ providedIn: 'root' })
export class LanguagePreference {
  readonly current = signal<TutorLanguage>(this.restore());
  constructor() {
    if (typeof document !== 'undefined') document.documentElement.lang = this.current();
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => this.set('en'));
  }
  set(value: string): void {
    if (value !== 'en' && value !== 'ta' && value !== 'si') return;
    this.current.set(value);
    if (typeof document !== 'undefined') document.documentElement.lang = value;
    try {
      sessionStorage.setItem('ur-guru.tutor-language', value);
    } catch {
      /* In-memory preference still works. */
    }
  }
  private restore(): TutorLanguage {
    try {
      const value = sessionStorage.getItem('ur-guru.tutor-language');
      return value === 'ta' || value === 'si' ? value : 'en';
    } catch {
      return 'en';
    }
  }
}
