import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { afterEach, describe, expect, it } from 'vitest';
import { OnboardingPageComponent } from '../../onboarding/pages/onboarding.component';
import { SubjectsPageComponent } from './subjects.component';
import english from '../../../../../../public/i18n/en.json';

describe('Student subjects', () => {
  const translations = TranslocoTestingModule.forRoot({
    langs: { en: english },
    preloadLangs: true,
    translocoConfig: { availableLangs: ['en'] },
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows only saved subjects and uses their IDs to request matching classes', async () => {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/subjects', component: SubjectsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        { provide: SessionService, useValue: { current: () => ({ role: 'student' }), updateUserProfile: () => {} } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/subjects', SubjectsPageComponent);

    http.expectOne('/api/v1/users/me').flush({
      studentProfile: { streamId: 'science', grade: 13, medium: 'Tamil', subjectIds: ['physics'] },
    });
    http.expectOne(request => request.url === '/api/v1/curriculum/subjects').flush([
      { id: 'chemistry', name: 'Chemistry' },
      { id: 'physics', name: 'Physics' },
    ]);
    expect(page.catalog().items.map(subject => subject.name)).toEqual(['Physics']);

    await harness.navigateByUrl('/student/subjects?screen=DS-02&subjectId=physics', SubjectsPageComponent);
    const classes = http.expectOne(request => request.url === '/api/v1/classes');
    expect(classes.request.params.get('subjectId')).toBe('physics');
    expect(classes.request.params.get('grade')).toBe('13');
    expect(classes.request.params.get('medium')).toBe('Tamil');
    classes.flush({ items: [], totalPages: 0 });
    expect(page.subject()?.name).toBe('Physics');
  });

  it('restores saved selections and keeps them intact if the update fails', async () => {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/onboarding', component: OnboardingPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        { provide: SessionService, useValue: { current: () => ({ role: 'student' }), updateUserProfile: () => {} } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/onboarding', OnboardingPageComponent);

    http.expectOne('/api/v1/users/me').flush({
      studentProfile: { streamId: 'science', grade: 13, medium: 'Tamil', subjectIds: ['physics'] },
    });
    http.expectOne('/api/v1/curriculum/streams').flush([{ id: 'science', name: 'Physical Science' }]);
    http.expectOne(request => request.url === '/api/v1/curriculum/subjects').flush([
      { id: 'chemistry', name: 'Chemistry' },
      { id: 'physics', name: 'Physics' },
    ]);
    expect(page.isSubjectSelected('physics')).toBe(true);
    page.toggleSubject('chemistry');
    page.onSave();

    const save = http.expectOne('/api/v1/students/me/academic-profile');
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual({
      grade: 13, medium: 'Tamil', streamId: 'science', subjectIds: ['physics', 'chemistry'],
    });
    save.flush({ error: 'Active enrollments prevent academic changes.' }, { status: 409, statusText: 'Conflict' });
    expect(page.selectedSubjectIds).toEqual(['physics', 'chemistry']);
    expect(page.feedbackMessage).toContain('Active enrollments');
  });
});
