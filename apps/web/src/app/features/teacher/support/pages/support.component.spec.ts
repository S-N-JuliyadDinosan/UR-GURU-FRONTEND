import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it, vi } from 'vitest';
import { SupportPageComponent } from './support.component';

it('navigates settings, validates passwords, applies preferences and reviews a demo report', async () => {
  const clear = vi.fn();
  const session = {
    clear,
    logout: vi.fn(() => {
      clear();
      return Promise.resolve();
    }),
  };
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: {
          en: { tutor: { 'Language & Preferences': 'Language & Preferences' } },
          ta: { tutor: { 'Language & Preferences': 'மொழி மற்றும் விருப்பங்கள்' } },
          si: { tutor: { 'Language & Preferences': 'භාෂාව සහ මනාප' } },
        },
        translocoConfig: {
          availableLangs: ['en', 'ta', 'si'],
          defaultLang: 'en',
          reRenderOnLangChange: true,
        },
      }),
    ],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: APP_SETTINGS, useValue: { production: false, apiBaseUrl: '/api/v1', previewEnabled: true } },
      provideRouter([
        { path: 'teacher/settings', component: SupportPageComponent },
        { path: 'login', children: [] },
        { path: 'teacher/portal', children: [] },
      ]),

      { provide: SessionService, useValue: session },
    ],
  });
  const base = '/teacher/settings';
  const harness = await RouterTestingHarness.create(base);
  const view = () => harness.routeNativeElement!;
  expect(view().querySelectorAll('nav a').length).toBe(4);
  await harness.navigateByUrl(base + '?step=security');
  const passwords = view().querySelectorAll('input');
  const toggle = view().querySelector<HTMLButtonElement>('.password-control button')!;
  toggle.click();
  expect(passwords[0].type).toBe('text');
  expect(passwords[1].type).toBe('password');
  toggle.click();
  ['Example1!', 'Example2!', 'mismatch'].forEach((value, i) => (passwords[i].value = value));
  view().querySelector('form')!.requestSubmit();
  expect(TestBed.inject(Router).url).toContain('step=security');
  passwords[2].value = passwords[1].value;
  view().querySelector('form')!.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe(base);
  await harness.navigateByUrl(base + '?step=preferences');
  for (const [code, heading] of [
    ['si', 'භාෂාව සහ මනාප'],
    ['ta', 'மொழி மற்றும் விருப்பங்கள்'],
  ]) {
    const selector = view().querySelector('select')!;
    selector.value = code;
    selector.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(view().querySelector('h1')!.textContent).toContain(heading);
  }
  view().querySelector('form')!.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(TranslocoService).getActiveLang()).toBe('ta');
  await harness.navigateByUrl(base + '?step=report');
  view().querySelector('input')!.value = 'Class schedule';
  view().querySelector('select')!.value = 'Live Class';
  view().querySelector('textarea')!.value = 'Please check my sample schedule.';
  view().querySelector('form')!.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toBe(base + '?step=help');
  expect(view().textContent).toContain('Please check my sample schedule.');
  await harness.navigateByUrl(base);
  view().querySelector('button')!.click();
  harness.detectChanges();
  const dialog = () => view().querySelector<HTMLElement>('[role=dialog]');
  expect(dialog()?.getAttribute('aria-modal')).toBe('true');
  expect(dialog()?.textContent).toContain('ஆசிரியர் பணிப்பகுதியிலிருந்து வெளியேறவா?');
  dialog()!.querySelector<HTMLButtonElement>('button.secondary')!.click();
  harness.detectChanges();
  expect(dialog()).toBeNull();
  expect(session.clear).not.toHaveBeenCalled();
  view().querySelector('button')!.click();
  harness.detectChanges();
  dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  harness.detectChanges();
  expect(dialog()).toBeNull();
  view().querySelector('button')!.click();
  harness.detectChanges();
  dialog()!.querySelector('button')!.click();
  await harness.fixture.whenStable();
  expect(session.clear).toHaveBeenCalled();
  expect(TestBed.inject(Router).url).toBe('/teacher/portal?step=sign-in');
});
