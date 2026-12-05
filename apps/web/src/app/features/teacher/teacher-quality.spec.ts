import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { ApiClient } from '@ur/api/http/api-client.service';
import { PortalShellComponent } from '@ur/ui/layouts/portal-shell.component';
import { TutorTextPipe } from './tutor-text.pipe';
import { teacherUiText } from './teacher-ui-text';
import { tutorTranslations } from './tutor-translations';
import { TutorPortalComponent } from './onboarding/pages/tutor-portal.component';
import { LayoutComponent } from './layout.component';
import { TutorSessionState } from './session-state.service';
@Component({
  imports: [TutorTextPipe],
  template: `<label for="draft">{{ 'Post title' | tutorText }}</label
    ><input id="draft" [value]="draft()" (input)="draft.set($any($event.target).value)" />
    <p role="status">{{ 'Page {{page}} of {{total}}' | tutorText: { page: page(), total: 6 } }}</p>
    <button
      [attr.aria-label]="
        'Verification digit {{digit}} of {{total}}' | tutorText: { digit: 2, total: 6 }
      "
    >
      {{ 'Remove' | tutorText }}
    </button>`,
})
class LanguageHost {
  draft = signal('Original தமிழ் සිංහල academic text');
  page = signal(2);
}
afterEach(() => {
  sessionStorage.removeItem('ur-guru.tutor-language');
  document.documentElement.lang = 'en';
  vi.restoreAllMocks();
});
describe('T24 translation and state preservation', () => {
  it('has complete bilingual values and matching interpolation names', () => {
    const placeholders = (s: string) =>
      [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();
    for (const [key, values] of Object.entries(tutorTranslations)) {
      expect(values.length, key).toBe(2);
      for (const value of values) {
        expect(value.trim().length, key).toBeGreaterThan(0);
        expect(placeholders(value), key).toEqual(placeholders(key));
      }
    }
  });
  for (const language of ['en', 'ta', 'si'] as const)
    it('renders accessible dynamic labels and preserves input in ' + language, () => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const f = TestBed.createComponent(LanguageHost);
      f.detectChanges();
      const languageService = TestBed.inject(LanguagePreference);
      const root = f.nativeElement as HTMLElement;
      const input = root.querySelector('input')!;
      input.value = 'Private unsent தமிழ் සිංහල';
      input.dispatchEvent(new Event('input'));
      languageService.set(language);
      f.detectChanges();
      expect(input.value).toBe('Private unsent தமிழ் සිංහල');
      expect(f.componentInstance.draft()).toBe(input.value);
      expect(root.querySelector('button')?.getAttribute('aria-label')).not.toContain('{{');
      expect(root.querySelector('[role=status]')?.textContent).toContain('2');
      expect(root.querySelector('button')?.textContent?.trim()).toBe(
        language === 'en' ? 'Remove' : language === 'ta' ? 'அகற்று' : 'ඉවත් කරන්න',
      );
      expect(document.documentElement.lang).toBe(language);
    });
  it('restores existing language preference and ignores unsupported values', () => {
    sessionStorage.setItem('ur-guru.tutor-language', 'si');
    const preference = TestBed.inject(LanguagePreference);
    expect(preference.current()).toBe('si');
    preference.set('invalid');
    expect(preference.current()).toBe('si');
    preference.set('ta');
    expect(sessionStorage.getItem('ur-guru.tutor-language')).toBe('ta');
    TestBed.inject(SessionLifecycle).ended.next();
    expect(preference.current()).toBe('en');
  });
  it('formats parameters literally without translation of supplied content', () => {
    const original = '{{total}} <img src=x> தமிழ்';
    expect(teacherUiText('Page {{page}} of {{total}}', 'ta', { page: original, total: 4 })).toBe(
      'பக்கம் ' + original + ' / 4',
    );
    expect(teacherUiText('Unknown original academic content', 'si')).toBe(
      'Unknown original academic content',
    );
  });
  it('does not expose inherited parameters or silently remove unresolved placeholders', () => {
    expect(
      teacherUiText('Page {{page}} of {{total}}', 'en', Object.create({ page: 'secret' })),
    ).toBe('Page {{page}} of {{total}}');
  });
  it('switches UI language on the same route without navigation or form submission', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'teacher/quality-test', component: LanguageHost }])],
    });
    const h = await RouterTestingHarness.create('/teacher/quality-test');
    const router = TestBed.inject(Router),
      navigate = vi.spyOn(router, 'navigateByUrl');
    const f = h.routeDebugElement!.componentInstance as LanguageHost;
    f.draft.set('Preserved private draft');
    TestBed.inject(LanguagePreference).set('ta');
    h.detectChanges();
    expect(router.url).toBe('/teacher/quality-test');
    expect(navigate).not.toHaveBeenCalled();
    expect(f.draft()).toBe('Preserved private draft');
  });
  for (const lang of ['ta', 'si'] as const)
    it('localizes native password mismatch validation in ' + lang, async () => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([{ path: 'teacher/portal', component: TutorPortalComponent }]),
          {
            provide: APP_SETTINGS,
            useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
          },
          { provide: ApiClient, useValue: { post: vi.fn(() => of({})) } },
        ],
      });
      TestBed.inject(LanguagePreference).set(lang);
      const h = await RouterTestingHarness.create('/teacher/portal?step=register');
      const component = h.routeDebugElement!.componentInstance as any;
      const password = document.createElement('input'),
        confirmation = document.createElement('input');
      password.value = 'Synthetic1!';
      confirmation.value = 'Different2!';
      component.checkPasswords(password, confirmation);
      expect(confirmation.validationMessage).toBe(teacherUiText('Passwords do not match.', lang));
      expect(confirmation.validationMessage).not.toBe('Passwords do not match.');
    });
});
describe('T24 skip destination backward compatibility', () => {
  function shell() {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              tutor: {
                'Tutor Workspace': 'Tutor Workspace',
                Language: 'Language',
                'Exit session': 'Exit session',
              },
            },
            ta: {},
            si: {},
          },
          translocoConfig: { availableLangs: ['en', 'ta', 'si'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { hasRole: () => true, previewRole: () => null } },
      ],
    });
    const f = TestBed.createComponent(PortalShellComponent);
    f.componentRef.setInput('title', 'Test');
    f.componentRef.setInput('basePath', '/teacher');
    f.componentRef.setInput('items', []);
    f.detectChanges();
    return f;
  }
  it('keeps unchanged callers free of an imposed skip id or tabindex', () => {
    const f = shell();
    const main = f.nativeElement.querySelector('main')!;
    expect(main.getAttribute('id')).toBeNull();
    expect(main.getAttribute('tabindex')).toBeNull();
  });
  it('provides an opt-in focusable main landmark without positive tabindex', () => {
    const f = shell();
    f.componentRef.setInput('mainContentId', 'teacher-main');
    f.detectChanges();
    const main = f.nativeElement.querySelector('main')!;
    expect(main.id).toBe('teacher-main');
    expect(main.tabIndex).toBe(-1);
    main.focus();
    expect(document.activeElement).toBe(main);
  });
  it('activates the Teacher skip link without changing URL or authority', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: SessionService,
          useValue: { current: () => null, previewRole: () => 'teacher' },
        },
        { provide: TutorSessionState, useValue: { error: signal('') } },
      ],
    });
    TestBed.overrideComponent(LayoutComponent, {
      set: {
        providers: [],
        imports: [TutorTextPipe],
        template: `<a href="#teacher-main" (click)="skipToMain($event)">{{'Skip to main content'|tutorText}}</a><main id="teacher-main" tabindex="-1">Content</main>`,
      },
    });
    const f = TestBed.createComponent(LayoutComponent);
    f.detectChanges();
    const router = TestBed.inject(Router),
      before = router.url;
    f.nativeElement.querySelector('a').click();
    expect(document.activeElement).toBe(f.nativeElement.querySelector('main'));
    expect(router.url).toBe(before);
  });
});
