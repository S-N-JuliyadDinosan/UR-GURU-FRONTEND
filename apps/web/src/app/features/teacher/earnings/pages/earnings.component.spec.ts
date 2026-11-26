import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionService } from '@ur/core/auth/session.service';
import { expect, it } from 'vitest';
import { EarningsPageComponent } from './earnings.component';
import { TutorDraftService } from '../../tutor-draft.service';

it('shows sample transaction fees and keeps payout edits within the earnings preview', async () => {
  TestBed.configureTestingModule({ providers: [
    provideRouter([{ path: 'teacher/earnings', component: EarningsPageComponent }]),
    { provide: SessionService, useValue: { previewRole: () => 'teacher' } },
  ] });
  const tutor = TestBed.inject(TutorDraftService);
  tutor.subjects.set(['Combined Mathematics']);
  tutor.preferences.update(value => ({ ...value, grades: ['Grade 13'] }));
  const harness = await RouterTestingHarness.create('/teacher/earnings?step=transactions');
  expect(harness.routeNativeElement!.textContent).toContain('DEMO-002');
  expect(harness.routeNativeElement!.textContent).toContain('360');
  expect(harness.routeNativeElement!.textContent).not.toContain('DEMO-001');
  tutor.subjects.set(['Biology']);
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).not.toContain('Combined Mathematics');
  expect(harness.routeNativeElement!.textContent).toContain('No transactions');
  await harness.navigateByUrl('/teacher/earnings?step=payout');
  const form = harness.routeNativeElement!.querySelector('form')!;
  for (const [name, value] of Object.entries({ bank: 'Sample Bank', holder: 'Sample Tutor', account: '00123456', branch: 'Sample Branch' })) {
    (form.elements.namedItem(name) as HTMLInputElement).value = value;
  }
  expect(form.checkValidity()).toBe(true);
  form.requestSubmit();
  await harness.fixture.whenStable();
  harness.detectChanges();
  expect(harness.routeNativeElement!.textContent).toContain('account ending 3456');
  expect(harness.routeNativeElement!.textContent).not.toContain('00123456');
  await harness.navigateByUrl('/teacher/earnings?step=payout');
  expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('[name=account]')!.value).toBe('00123456');
});
