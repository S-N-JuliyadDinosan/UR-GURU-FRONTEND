import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { routes } from './teacher.routes';
import { TutorDraftService } from './tutor-draft.service';
import { TeacherWorkspace } from './workspace';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { LucideAngularModule } from 'lucide-angular';

it('opens the eight tutor tools and carries a subject-specific paper draft into reports', async () => {
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherWorkspace,
      {
        provide: APP_SETTINGS,
        useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
    ],
  });
  TestBed.inject(TutorDraftService).subjects.set(['Biology']);
  const harness = await RouterTestingHarness.create();
  for (const [route, title] of [
    ['profile', 'Tutor Profile'],
    ['verification', 'Tutor Verification'],
    ['batches', 'Teaching Batches'],
    ['demo-videos', 'Demo Videos'],
    ['resources', 'Learning Resources'],
    ['explanation-videos', 'Explanation Videos'],
    ['xact', 'XACT Paper Builder'],
  ]) {
    await harness.navigateByUrl('/teacher/' + route);
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toBe(title);
  }
  const page = harness.routeNativeElement!;
  const title = page.querySelector('input')!;
  title.value = 'Revision paper';
  title.dispatchEvent(new Event('input'));
  const subject = page.querySelector('select')!;
  expect(Array.from(subject.options, (opt) => opt.text)).toEqual(['Choose subject', 'Biology']);
  subject.selectedIndex = 1;
  subject.dispatchEvent(new Event('change'));
  harness.detectChanges();
  page.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
  page.querySelector('form')!.requestSubmit();
  harness.detectChanges();
  expect(page.querySelector('article')?.textContent).toContain('Revision paper');
  await harness.navigateByUrl('/teacher/xact-reports');
  const reports = harness.routeNativeElement!;
  expect(reports.querySelector('h1')?.textContent).toBe('XACT Reports');
  const select = reports.querySelector('select')!;
  expect(select.textContent).toContain('Revision paper');
  select.value = '0';
  select.dispatchEvent(new Event('change'));
  harness.detectChanges();
  expect(reports.textContent).toContain('No learner submissions for this draft.');
});
it('reuses registration preferences and shows a noninteractive tutor overview', async () => {
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      TeacherWorkspace,
      {
        provide: APP_SETTINGS,
        useValue: { production: false, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
    ],
  });
  const tutor = TestBed.inject(TutorDraftService);
  tutor.preferences.set({
    grades: ['Grade 12'],
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    qualification: 'BSc',
  });
  tutor.subjects.set(['Biology']);
  const harness = await RouterTestingHarness.create('/teacher/classes?step=create');
  const summary = harness.routeNativeElement!.querySelector('.registration-summary');
  expect(summary, 'Create Subject must show the saved registration preferences').not.toBeNull();
  expect(summary!.textContent?.trim()).toBe('Biological Science (Bio)');
  expect(harness.routeNativeElement!.querySelector('select[name=medium]')?.textContent).toContain('Tamil');
  expect(harness.routeNativeElement!.querySelector('select[name=grade]')?.textContent).toContain('Grade 12');
  expect(harness.routeNativeElement!.querySelector('select[name=subject]')?.textContent).toContain('Biology');
  await harness.navigateByUrl('/teacher/dashboard');
  const overview = harness.routeNativeElement!.querySelector('.metrics')!;
  expect(harness.routeNativeElement!.querySelector('#overview-heading')?.textContent).toBe(
    'Tutor Overview',
  );
  const cards = overview.querySelectorAll('article.metric');
  expect(cards.length).toBe(4);
  expect(overview.querySelector('a, button, [tabindex]')).toBeNull();
  expect(cards[0].textContent).toContain('Biology');
  cards[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe('/teacher/dashboard');
  await harness.navigateByUrl('/teacher/classes?step=create');
  const reloadedPage = harness.routeNativeElement!;
  expect(reloadedPage.querySelector('.registration-summary')?.textContent?.trim()).toBe(
    'Biological Science (Bio)',
  );
  expect(reloadedPage.querySelector('select[name=medium]')?.textContent).toContain('Tamil');
  expect(reloadedPage.querySelector('select[name=grade]')?.textContent).toContain('Grade 12');
  expect(reloadedPage.querySelector('select[name=subject]')?.textContent).toContain('Biology');
});
