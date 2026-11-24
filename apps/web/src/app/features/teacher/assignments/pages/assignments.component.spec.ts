import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { AssignmentsPageComponent } from './assignments.component';

it('saves a preview assessment and reopens its review from browser storage', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([
      { path: 'teacher/assignments', component: AssignmentsPageComponent },
      { path: 'away', children: [] },
    ]),
    { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
  ] });
  const harness = await RouterTestingHarness.create('/teacher/assignments?step=create');
  const form = harness.routeNativeElement!.querySelector('form')!;
  const fields: Record<string, string> = { title: 'Cell biology quiz', subject: 'Grade 12 Biology',
    due: '2027-01-12', marks: '25', instructions: 'Answer each question.', question: 'Describe mitosis.' };
  for (const [name, value] of Object.entries(fields)) {
    (form.elements.namedItem(name) as HTMLInputElement).value = value;
  }
  expect(form.checkValidity()).toBe(true);
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(TestBed.inject(Router).url).toBe('/teacher/assignments');
  const link = harness.routeNativeElement!.querySelector('a[aria-label="Review Cell biology quiz"]')!;
  const url = link.getAttribute('href')!;
  await harness.navigateByUrl('/away');
  await harness.navigateByUrl(url, AssignmentsPageComponent);
  expect(harness.routeNativeElement!.textContent).toContain('Describe mitosis.');
  expect(harness.routeNativeElement!.textContent).toContain('No submissions for this draft.');
  localStorage.removeItem('ur-guru.teacher-preview.assessment.' + new URL(url, 'http://localhost').searchParams.get('id'));
});
