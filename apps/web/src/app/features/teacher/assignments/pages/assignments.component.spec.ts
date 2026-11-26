import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { AssignmentsPageComponent } from './assignments.component';
import { TutorDraftService } from '../../tutor-draft.service';

it('saves a preview assessment and reopens its review from browser storage', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'teacher/assignments', component: AssignmentsPageComponent },
        { path: 'away', children: [] },
      ]),
      { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
    ],
  });
  const tutor = TestBed.inject(TutorDraftService);
  tutor.subjects.set(['Biology']);
  tutor.preferences.set({
    grades: ['Grade 12'],
    stream: 'Biological Science (Bio)',
    medium: 'Tamil',
    qualification: 'BSc',
  });
  const harness = await RouterTestingHarness.create('/teacher/assignments?step=create');
  expect(
    Array.from(
      harness.routeNativeElement!.querySelectorAll('select[name=subject] option'),
      (option) => option.textContent,
    ),
  ).toEqual(['Select a subject', 'Grade 12 Biology']);
  const form = harness.routeNativeElement!.querySelector('form')!;
  const fields: Record<string, string> = {
    title: 'Cell biology quiz',
    subject: 'Grade 12 Biology',
    due: '2027-01-12',
    marks: '25',
    instructions: 'Answer each question.',
    question: 'Describe mitosis.',
  };
  for (const [name, value] of Object.entries(fields)) {
    (form.elements.namedItem(name) as HTMLInputElement).value = value;
  }
  expect(form.checkValidity()).toBe(true);
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toBe('/teacher/assignments');
  const link = harness.routeNativeElement!.querySelector(
    'a[aria-label="Review Cell biology quiz"]',
  )!;
  const url = link.getAttribute('href')!;
  await harness.navigateByUrl('/away');
  await harness.navigateByUrl(url, AssignmentsPageComponent);
  expect(harness.routeNativeElement!.textContent).toContain('Describe mitosis.');
  expect(harness.routeNativeElement!.textContent).toContain('No submissions for this draft.');
  const localForm =
    harness.routeNativeElement!.querySelector<HTMLFormElement>('.local-submission form')!;
  (localForm.querySelector('[name=learner]') as HTMLInputElement).value = 'Local learner';
  (localForm.querySelector('[name=answer]') as HTMLTextAreaElement).value =
    'The cell divides in stages.';
  localForm.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('Local learner');
  const grading = harness.routeNativeElement!.querySelector<HTMLFormElement>('.grading-form')!;
  (grading.querySelector('[name=marks]') as HTMLInputElement).value = '20';
  (grading.querySelector('[name=feedback]') as HTMLTextAreaElement).value =
    'Explain each stage in more detail.';
  grading.requestSubmit();
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('Reviewed');
  await harness.navigateByUrl('/away');
  await harness.navigateByUrl(url);
  harness.detectChanges();
  expect(
    harness.routeNativeElement!.querySelector<HTMLInputElement>('.grading-form [name=marks]')!
      .value,
  ).toBe('20');
  expect(
    harness.routeNativeElement!.querySelector<HTMLTextAreaElement>('.grading-form [name=feedback]')!
      .value,
  ).toBe('Explain each stage in more detail.');
  tutor.subjects.set(['Physics']);
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).not.toContain('Describe mitosis.');
  localStorage.removeItem(
    'ur-guru.teacher-preview.assessment.' + new URL(url, 'http://localhost').searchParams.get('id'),
  );
});
