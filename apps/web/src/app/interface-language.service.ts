import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

type InterfaceLanguage = 'en' | 'ta' | 'si';
const languageStorageKey = 'ur-guru-interface-language';

@Injectable({ providedIn: 'root' })
export class InterfaceLanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly transloco = inject(TranslocoService);
  private readonly selectedLanguage = signal<InterfaceLanguage>('en');
  readonly active = this.selectedLanguage.asReadonly();

  restore(): void {
    let saved: string | null | undefined;
    try {
      saved = this.document.defaultView?.localStorage.getItem(languageStorageKey);
    } catch {
      // The app can still switch languages when browser storage is unavailable.
    }
    this.apply(saved === 'ta' || saved === 'si' ? saved : 'en');
  }

  select(language: InterfaceLanguage): void {
    this.apply(language);
    try {
      this.document.defaultView?.localStorage.setItem(languageStorageKey, language);
    } catch {
      // Keep the current selection for this session.
    }
  }

  private apply(language: InterfaceLanguage): void {
    this.selectedLanguage.set(language);
    this.document.documentElement.lang = language;
    this.transloco.setActiveLang(language);
  }
}
