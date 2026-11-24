import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it, vi } from 'vitest';
import { SupportPageComponent } from './support.component';

it('navigates settings, validates passwords, applies preferences and reviews a demo report', async () => {
  const language = { getActiveLang: () => 'en', setActiveLang: vi.fn() };
  const session = { clear: vi.fn() };
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher/settings', component: SupportPageComponent }, { path: 'login', children: [] }]),
    { provide: TranslocoService, useValue: language },
    { provide: SessionService, useValue: session },
  ] });
  const base = '/teacher/settings';
  const harness = await RouterTestingHarness.create(base);
  const view = () => harness.routeNativeElement!;
  expect(view().querySelectorAll('nav a').length).toBe(4);
  await harness.navigateByUrl(base + '?step=security');
  const passwords = view().querySelectorAll('input');
  ['Example1!', 'Example2!', 'mismatch'].forEach((value, i) => passwords[i].value = value);
  view().querySelector('form')!.requestSubmit();
  expect(TestBed.inject(Router).url).toContain('step=security');
  passwords[2].value = passwords[1].value;
  view().querySelector('form')!.requestSubmit();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe(base);
  await harness.navigateByUrl(base + '?step=preferences');
  view().querySelector('select')!.value = 'ta';
  view().querySelector('form')!.requestSubmit();
  await harness.fixture.whenStable();
  expect(language.setActiveLang).toHaveBeenCalledWith('ta');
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
  view().querySelector<HTMLButtonElement>('section button')!.click();
  await harness.fixture.whenStable();
  expect(session.clear).toHaveBeenCalled();
  expect(TestBed.inject(Router).url).toBe('/login');
});
