import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { describe, expect, it } from 'vitest';
import english from '../../../../../../public/i18n/en.json';
import { AssignmentsPageComponent } from './assignments.component';

describe('AssignmentsPageComponent', () => {
  function configure(isLive: boolean) {
    TestBed.configureTestingModule({
      imports: [
        AssignmentsPageComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: english },
          preloadLangs: true,
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        {
          provide: SessionService,
          useValue: {
            current: () => (isLive ? { accessToken: 'tok', role: 'student' } : null),
            previewRole: () => null,
          },
        },
      ],
    });
  }

  it('renders populated To do, Submitted, and Results tabs without DEV kicker', () => {
    configure(true);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AssignmentsPageComponent);
    fixture.detectChanges();

    http.expectOne('/api/v1/xact/me/assignments?page=1&pageSize=20').flush({
      items: [
        {
          assignmentId: 'a1',
          paperId: 'p1',
          paperTitle: 'Mechanics Unit 1 MCQ',
          subjectName: 'Physics',
          medium: 'Tamil',
          durationMinutes: 45,
          questionCount: 25,
          teacherName: 'Mr. K. Rajan',
          attemptStatus: 'NotStarted',
        },
        {
          assignmentId: 'a2',
          paperId: 'p2',
          paperTitle: 'Organic Reactions Worksheet',
          subjectName: 'Chemistry',
          medium: 'English',
          durationMinutes: 60,
          questionCount: 30,
          teacherName: 'Ms. N. Silva',
          attemptStatus: 'Submitted',
        },
        {
          assignmentId: 'a3',
          paperId: 'p3',
          paperTitle: 'Calculus Diagnostic Test',
          subjectName: 'Combined Mathematics',
          medium: 'Sinhala',
          durationMinutes: 40,
          questionCount: 20,
          teacherName: 'Mr. S. Perera',
          attemptId: 'att-3',
          attemptStatus: 'Graded',
          completedAtUtc: '2026-12-05T10:00:00Z',
          score: 85,
        },
      ],
    });

    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).not.toContain('DEV 4');
    expect(el.textContent).toContain('Assessments & Assignments');
    expect(el.textContent).toContain('Mechanics Unit 1 MCQ');
    expect(el.textContent).toContain('Open in XACT');

    const tabs = el.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs[1].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Organic Reactions Worksheet');

    tabs[2].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Calculus Diagnostic Test');
    expect(el.textContent).toContain('85%');
    http.verify();
  });

  it('renders distinct empty states and retryable error state', () => {
    configure(true);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AssignmentsPageComponent);
    fixture.detectChanges();

    http
      .expectOne('/api/v1/xact/me/assignments?page=1&pageSize=20')
      .flush({ detail: 'Network timeout' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Unable to load assignments');
    el.querySelector<HTMLButtonElement>('.error-box .btn')!.click();

    http.expectOne('/api/v1/xact/me/assignments?page=1&pageSize=20').flush({ items: [] });
    fixture.detectChanges();
    expect(el.textContent).toContain('You’re all caught up');

    const tabs = el.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs[1].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('No submissions yet');

    tabs[2].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('No results yet');
    http.verify();
  });
});
