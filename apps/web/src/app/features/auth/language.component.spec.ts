import { routes as appRoutes } from '../../app.routes';
import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideAppInitializer, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RedirectFunction } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../../public/i18n/en.json';
import si from '../../../../public/i18n/si.json';
import ta from '../../../../public/i18n/ta.json';
import { InterfaceLanguageService } from '../../interface-language.service';
import { DesignPreviewComponent } from '../student/shared/design-preview.component';
import { LanguageComponent } from './language.component';
import { WelcomeRoleComponent } from './welcome-role.component';

const storageKey = 'ur-guru-interface-language';

describe('Student interface language', () => {
  it.each([['en', en], ['ta', ta], ['si', si]] as const)(
    'keeps Tutor role labels separate from workspace translations in %s',
    (language, translations) => {
      const service = TestBed.inject(TranslocoService);
      expect(service.translate('tutorRole', {}, language)).toBe(translations.tutorRole);
      expect(service.translate('tutor.Dashboard', {}, language)).toBe(translations.tutor.Dashboard);
      expect(service.translate('tutor.Language', {}, language)).toBe(translations.tutor.Language);
    },
  );
  it('opens Tutor account choices and preserves the Student entry route', async () => {
    const harness = await RouterTestingHarness.create('/auth/welcome');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const tutor = harness.routeNativeElement!.querySelector<HTMLButtonElement>('.teacher-join')!;
    expect(tutor.textContent?.trim()).toBe(en.continueTeacher);
    tutor.click();
    expect(navigate).toHaveBeenCalledWith(['/teacher/portal'], { queryParams: { step: 'welcome' } });
    const redirect = appRoutes.find((route) => route.path === 'teacher/login')!.redirectTo as RedirectFunction;
    const destination = TestBed.runInInjectionContext(() => redirect({} as Parameters<RedirectFunction>[0]));
    expect(String(destination)).toBe('/teacher/portal?step=sign-in');
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('section .btn')!.click();
    expect(navigate).toHaveBeenLastCalledWith(['/auth/choice']);
  });
  beforeEach(() => {
    localStorage.removeItem(storageKey);
    TestBed.configureTestingModule({
      imports: [TranslocoTestingModule.forRoot({
        langs: { en, ta, si },
        preloadLangs: true,
        translocoConfig: { availableLangs: ['en', 'ta', 'si'], reRenderOnLangChange: true },
      })],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'auth/language', component: LanguageComponent },
          { path: 'auth/welcome', component: WelcomeRoleComponent },
          { path: 'dev3-designs/:screenId', component: DesignPreviewComponent },
        ]),
        provideAppInitializer(() => inject(InterfaceLanguageService).restore()),
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.unstubAllGlobals();
    localStorage.removeItem(storageKey);
    document.documentElement.lang = 'en';
  });

  it.each([['ta', ta], ['si', si]] as const)(
    'switches the chooser and keeps %s after continuing',
    async (language, translations) => {
      const harness = await RouterTestingHarness.create('/auth/language');
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(en.languageTitle);

      const option = harness.routeNativeElement?.querySelector<HTMLButtonElement>(`button:has(b[lang="${language}"])`);
      expect(option).toBeTruthy();
      option?.click();
      harness.detectChanges();

      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(translations.languageTitle);
      expect(option?.getAttribute('aria-pressed')).toBe('true');
      expect(TestBed.inject(DOCUMENT).documentElement.lang).toBe(language);
      expect(localStorage.getItem(storageKey)).toBe(language);

      harness.routeNativeElement?.querySelector<HTMLButtonElement>('.content-wrap > .btn')?.click();
      await harness.fixture.whenStable();
      harness.detectChanges();
      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe(translations.welcomeTitle);
    },
  );

  it('restores the saved language when opening the welcome screen directly', async () => {
    localStorage.setItem(storageKey, 'si');
    const harness = await RouterTestingHarness.create('/auth/welcome');
    expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe(si.welcomeTitle);
  });

  it('changes the language from the design preview and keeps it on the next screen', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const harness = await RouterTestingHarness.create('/dev3-designs/ST-02');
    const chooser = `<div class="app-screen"><h2>${en.languageTitle}</h2>
      <button data-language="si">සිංහල</button>
      <button data-design-target="ST-03">${en.continue}</button></div>`;
    const welcome = `<div class="app-screen"><h2>${en.welcomeTitle}</h2></div>`;
    TestBed.inject(HttpTestingController).expectOne('/assets/dev3-prototype/screens.json').flush({
      'ST-02': { title: 'Language', mobile: chooser, desktop: chooser },
      'ST-03': { title: 'Welcome', mobile: welcome, desktop: welcome },
    });
    harness.detectChanges();
    const preview = harness.routeNativeElement?.shadowRoot;
    expect(preview?.querySelector('h2')?.textContent).toBe(en.languageTitle);
    preview?.querySelector<HTMLButtonElement>('[data-language="si"]')?.click();
    harness.detectChanges();
    expect(preview?.querySelector('h2')?.textContent).toBe(si.languageTitle);
    expect(preview?.querySelector('button[data-language="si"]')?.getAttribute('aria-pressed')).toBe('true');

    preview?.querySelector<HTMLButtonElement>('[data-design-target="ST-03"]')?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(preview?.querySelector('h2')?.textContent).toBe(si.welcomeTitle);
  });
});
