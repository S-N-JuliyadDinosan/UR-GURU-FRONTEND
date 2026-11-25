import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { routes } from './teacher.routes';
import { TutorDraftService } from './tutor-draft.service';
import { TeacherWorkspace } from './workspace';

it('opens the eight tutor tools and carries a subject-specific paper draft into reports', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher', children: routes }]), TeacherWorkspace,
    { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
  ] });
  TestBed.inject(TutorDraftService).subjects.set(['Biology']);
  const harness = await RouterTestingHarness.create();
  for (const [route, title] of [
    ['profile', 'Tutor Profile'], ['verification', 'Tutor Verification'], ['batches', 'Teaching Batches'],
    ['demo-videos', 'Demo Videos'], ['resources', 'Learning Resources'], ['explanation-videos', 'Explanation Videos'],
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
  expect(Array.from(subject.options, opt => opt.text)).toEqual(['Choose subject', 'Biology']);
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
