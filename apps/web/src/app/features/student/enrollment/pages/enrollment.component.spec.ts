import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { expect, it } from 'vitest';
import english from '../../../../../../public/i18n/en.json';
import { EnrollmentPageComponent } from './enrollment.component';

async function openClass(url: string) {
  TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({
      langs: { en: english },
      preloadLangs: true,
      translocoConfig: { availableLangs: ['en'] },
    })],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([{ path: 'student/enrollment', component: EnrollmentPageComponent }]),
      { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
    ],
  });

  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(
    url,
    EnrollmentPageComponent,
  );
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/v1/classes/chemm').flush({
    title: 'Chemm', medium: 'Tamil', grade: 12, subjects: [{ name: 'Combined Mathematics' }],
  });
  return { harness, page, http };
}

it('shows no sample batches or enrollment action for a published class with no batches', async () => {
  const { harness, page, http } = await openClass('/student/enrollment?classId=chemm&batchId=stale');
  http.expectOne('/api/v1/classes/chemm/batches').flush([]);
  http.verify();
  harness.detectChanges();

  const element = harness.routeNativeElement!;
  expect(element.textContent).toContain('No batches are currently available for this class.');
  expect(element.textContent).toContain('Combined Mathematics');
  expect(element.querySelector('[role=radiogroup]')).toBeNull();
  expect(element.querySelector<HTMLButtonElement>('button.btn')?.disabled).toBe(true);
  page.goToReview();
  expect(page.step()).toBe('EN-01');
});

it('requires a batch selection and uses that batch price in enrollment review', async () => {
  const { harness, page, http } = await openClass('/student/enrollment?classId=chemm');
  http.expectOne('/api/v1/classes/chemm/batches').flush([
    { id: 'first', batchName: 'First batch', capacity: 10, status: 'Scheduled' },
    { id: 'second', batchName: 'Second batch', capacity: 10, status: 'Scheduled' },
  ]);
  expect(page.canContinue()).toBe(false);
  http.expectNone('/api/v1/batches/first');

  page.selectRealBatch('first');
  const first = http.expectOne('/api/v1/batches/first');
  page.selectRealBatch('second');
  http.expectOne('/api/v1/batches/second').flush({
    startsOn: '2026-12-10',
    sessionDates: [
      { date: '2026-12-10', startTime: '09:00:00', endTime: '10:30:00', timeZoneId: 'Asia/Colombo' },
      { date: '2026-12-12', startTime: '09:00:00', endTime: '10:30:00', timeZoneId: 'Asia/Colombo' },
    ],
    pricing: { isAvailable: true, currency: 'LKR', calculatedFee: 1800, hourlyRate: 300, billableHours: 6, totalSessions: 4 },
  });
  first.flush({ pricing: { isAvailable: true, currency: 'LKR', calculatedFee: 1500 } });
  http.verify();
  harness.detectChanges();
  expect(harness.routeNativeElement?.textContent).toContain('Thursday, 10 Dec 2026');
  expect(harness.routeNativeElement?.textContent).toContain('Saturday, 12 Dec 2026');

  page.goToReview();
  harness.detectChanges();
  expect(page.step()).toBe('EN-02');
  expect(harness.routeNativeElement?.textContent).toContain('LKR 1800');
  expect(harness.routeNativeElement?.textContent).toContain('4 sessions');
});
