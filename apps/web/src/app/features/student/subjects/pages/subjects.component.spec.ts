import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
    expect(harness.routeNativeElement?.classList.contains('explore-catalog')).toBe(true);

    http.expectOne('/api/v1/users/me').flush({
      studentProfile: { streamId: 'science', grade: 13, medium: 'Tamil', subjectIds: ['physics'] },
    });
    http.expectOne(request => request.url === '/api/v1/curriculum/subjects').flush([
      { id: 'chemistry', name: 'Chemistry' },
      { id: 'physics', name: 'Physics' },
    ]);
    expect(page.catalog().items.map(subject => subject.name)).toEqual(['Physics']);

    await harness.navigateByUrl('/student/subjects?screen=DS-02&subjectId=physics', SubjectsPageComponent);
    expect(harness.routeNativeElement?.classList.contains('explore-catalog')).toBe(false);
    const classes = http.expectOne(request => request.url === '/api/v1/classes');
    expect(classes.request.params.get('subjectId')).toBe('physics');
    expect(classes.request.params.get('grade')).toBe('13');
    expect(classes.request.params.get('medium')).toBe('Tamil');
    classes.flush({ items: [], totalPages: 0 });
    expect(page.subject()?.name).toBe('Physics');
  });

  it('restores saved selections, reloads subjects after a stream change and allows an empty selection', async () => {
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

    http.expectOne('/api/v1/curriculum/streams').flush([
      { id: 'bio', name: 'Biological Science' },
      { id: 'science', name: 'Physical Science' },
    ]);
    http.expectNone(request => request.url === '/api/v1/curriculum/subjects');
    http.expectOne('/api/v1/users/me').flush({
      studentProfile: { streamId: 'science', grade: 13, medium: 'Tamil', subjectIds: ['physics'] },
    });
    http.expectOne(request => request.url === '/api/v1/curriculum/subjects' &&
      request.params.get('streamId') === 'science').flush([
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

    page.setStream('bio');
    const bio = http.expectOne(request => request.url === '/api/v1/curriculum/subjects' &&
      request.params.get('streamId') === 'bio');
    expect(bio.request.params.get('grade')).toBe('13');
    expect(bio.request.params.get('medium')).toBe('Tamil');
    expect(page.canSave).toBe(false);
    bio.flush([
      { id: 'biology', name: 'Biology' },
      { id: 'chemistry', name: 'Chemistry' },
      { id: 'physics', name: 'Physics' },
    ]);
    expect(page.eligibleSubjects.map(subject => subject.name)).toEqual(['Biology', 'Chemistry', 'Physics']);
    page.toggleSubject('physics');
    page.toggleSubject('chemistry');
    expect(page.canSave).toBe(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.onSave();
    const emptySave = http.expectOne('/api/v1/students/me/academic-profile');
    expect(emptySave.request.body).toEqual({ grade: 13, medium: 'Tamil', streamId: 'bio', subjectIds: [] });
    emptySave.flush(emptySave.request.body);
    expect(navigate).toHaveBeenCalledWith(['/student/subjects']);
  });

  it('falls back to all 5 prototype A/L streams and focus subjects when curriculum API is unavailable', async () => {
    const updateUserProfile = vi.fn();
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/onboarding', component: OnboardingPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: {
            current: () => ({ role: 'student', user: { grade: 12, medium: 'Tamil' } }),
            updateUserProfile,
          },
        },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/onboarding', OnboardingPageComponent);

    http.expectOne('/api/v1/curriculum/streams').flush({}, { status: 503, statusText: 'Service Unavailable' });
    http.expectOne(req => req.url === '/api/v1/curriculum/subjects').flush({}, { status: 503, statusText: 'Service Unavailable' });
    harness.detectChanges();

    expect(page.setupError).toBeNull();
    expect(page.streams.map(s => s.name)).toEqual([
      'Biological Science',
      'Physical Science',
      'Commerce',
      'Arts',
      'Technology',
    ]);
    expect(page.eligibleSubjects.map(s => s.name)).toEqual([
      'Biology',
      'Chemistry',
      'Physics',
      'Agricultural Science',
    ]);
    expect(page.canSave).toBe(true);

    page.setStream('stream-commerce');
    harness.detectChanges();
    expect(page.eligibleSubjects.map(s => s.name)).toEqual([
      'Accounting',
      'Business Studies',
      'Economics',
      'ICT',
    ]);

    page.toggleSubject('sub-accounting');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.onSave();
    expect(updateUserProfile).toHaveBeenCalledWith({
      grade: 12,
      medium: 'Tamil',
      streamId: 'stream-commerce',
      subjectIds: ['sub-accounting'],
    });
    expect(navigate).toHaveBeenCalledWith(['/student/subjects']);
  });
});
