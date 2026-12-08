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

it('shows no sample batches or enrollment action for a published class with no batches', async () => {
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
    '/student/enrollment?classId=chemm&batchId=stale',
    EnrollmentPageComponent,
  );
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/v1/classes/chemm').flush({
    title: 'Chemm', medium: 'Tamil', grade: 12, subjects: [{ name: 'Combined Mathematics' }],
  });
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
