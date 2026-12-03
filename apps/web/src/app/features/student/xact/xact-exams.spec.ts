import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { afterEach, describe, expect, it } from 'vitest';
import english from '../../../../../public/i18n/en.json';
import { XactAttemptPageComponent } from '../xact-attempt/pages/xact-attempt.component';
import { XactResultsPageComponent } from '../xact-results/pages/xact-results.component';
import { XactPageComponent } from './pages/xact.component';

describe('Student XACT Exams flow', () => {
  const translations = TranslocoTestingModule.forRoot({
    langs: { en: english },
    preloadLangs: true,
    translocoConfig: { availableLangs: ['en'] },
  });

  function setupTestBed() {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'student/xact', component: XactPageComponent },
          { path: 'student/xact-attempt', component: XactAttemptPageComponent },
          { path: 'student/xact-attempt/:attemptId', component: XactAttemptPageComponent },
          { path: 'student/xact-results', component: XactResultsPageComponent },
          { path: 'student/xact-results/:attemptId', component: XactResultsPageComponent },
        ]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    return TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('shows policy-unconfigured unavailable state without fake fallback data and renders attempt history', async () => {
    const http = setupTestBed();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/student/xact', XactPageComponent);

    http.expectOne('/api/v1/xact/availability').flush({
      policyConfigured: false,
      policyBlockedReason: 'Pending OD-10 approval.',
      policyVersion: null,
      allowedQuestionCounts: [],
      allowedDurationMinutes: [],
      marksPerCorrect: null,
      negativeMarksPerIncorrect: null,
      maxAttemptsPerExam: null,
      allowUnlimitedAttempts: false,
      revealPolicy: null,
      allowDifficultyFilter: false,
      studentMedium: 'English',
      eligibleSubjects: [],
      approvedPapers: [],
      approvedTopics: [],
    });

    http.expectOne(req => req.url === '/api/v1/xact/me/attempts').flush({
      items: [
        {
          attemptId: 'att-1',
          examId: 'exam-1',
          examTitle: 'Biology 2023 Mock',
          examType: 'Mock',
          subjectId: 'sub-bio',
          subjectName: 'Biology',
          medium: 'English',
          status: 'Submitted',
          score: 8,
          maxScore: 10,
          questionCount: 5,
          correctCount: 4,
          incorrectCount: 0,
          unansweredCount: 1,
          startedAtUtc: '2026-12-01T08:00:00Z',
          deadlineAtUtc: '2026-12-01T08:30:00Z',
          submittedAtUtc: '2026-12-01T08:15:00Z',
        },
      ],
      page: 1,
      pageSize: 15,
      totalCount: 1,
      totalPages: 1,
    });

    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Pending OD-10 approval.');
    expect(text).toContain('Biology 2023 Mock');
    expect(text).toContain('View result');
    expect(text).not.toContain('Demo preview');
  });

  it('creates practice exam, starts attempt, and handles insufficient pool 422 errors cleanly', async () => {
    const http = setupTestBed();
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/xact', XactPageComponent);

    http.expectOne('/api/v1/xact/availability').flush({
      policyConfigured: true,
      policyBlockedReason: null,
      policyVersion: '2026.1',
      allowedQuestionCounts: [5, 10],
      allowedDurationMinutes: [15, 30],
      marksPerCorrect: 2,
      negativeMarksPerIncorrect: 0.5,
      maxAttemptsPerExam: 2,
      allowUnlimitedAttempts: false,
      revealPolicy: 'ScoreAndExplanationsAfterSubmit',
      allowDifficultyFilter: true,
      studentMedium: 'English',
      eligibleSubjects: [{ subjectId: 'sub-bio', code: 'BIO', name: 'Biology' }],
      approvedPapers: [
        {
          paperId: 'paper-1',
          paperCode: 'BIO-2023-EN',
          title: 'G.C.E. A/L Biology 2023',
          subjectId: 'sub-bio',
          subjectCode: 'BIO',
          subjectName: 'Biology',
          year: 2023,
          medium: 'English',
          availableQuestions: 5,
          sourceProvider: 'EXAM_MUNNODI',
          attribution: 'NIE',
          contentRightsStatus: 'Approved',
        },
      ],
      approvedTopics: [
        {
          topicId: 'BIO-CELL',
          name: 'Cell Biology',
          subjectId: 'sub-bio',
          subjectCode: 'BIO',
          subjectName: 'Biology',
          medium: 'English',
          availableQuestionCount: 5,
          sourceProvider: 'EXAM_MUNNODI',
        },
      ],
    });
    http.expectOne(req => req.url === '/api/v1/xact/me/attempts').flush({
      items: [],
      page: 1,
      pageSize: 15,
      totalCount: 0,
      totalPages: 0,
    });

    harness.detectChanges();
    page.startExam();

    const createReq = http.expectOne({ method: 'POST', url: '/api/v1/xact/exams' });
    expect(createReq.request.body.paperId).toBe('paper-1');
    createReq.flush(
      { detail: 'Requested 5 approved questions, but only 2 are available.' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Requested 5 approved questions, but only 2 are available.');
  });

  it('hydrates attempt, saves answers via PUT, confirms submit, and navigates to results', async () => {
    const http = setupTestBed();
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/student/xact-attempt/att-99', XactAttemptPageComponent);

    http.expectOne('/api/v1/xact/attempts/att-99').flush({
      attemptId: 'att-99',
      examId: 'exam-99',
      examTitle: 'Biology 2023 Paper',
      examType: 'Practice',
      subjectId: 'sub-bio',
      subjectName: 'Biology',
      medium: 'English',
      status: 'InProgress',
      resumed: false,
      isTimed: true,
      durationMinutes: 15,
      gracePeriodSeconds: 5,
      startedAtUtc: new Date().toISOString(),
      deadlineAtUtc: new Date(Date.now() + 10 * 60_000).toISOString(),
      serverNowUtc: new Date().toISOString(),
      remainingSeconds: 600,
      submittedAtUtc: null,
      questions: [
        {
          examQuestionId: 'eq-1',
          position: 1,
          externalQuestionId: 'ext-1',
          topicId: 'BIO-CELL',
          topicName: 'Cell Biology',
          difficulty: 'Medium',
          sourcePaperYear: 2023,
          sourceAttribution: 'NIE',
          stem: 'Which organelle makes ATP?',
          options: [
            { optionId: 'a', text: 'Golgi' },
            { optionId: 'b', text: 'Mitochondrion' },
          ],
        },
      ],
      savedAnswers: [],
    });

    harness.detectChanges();
    const question = page.activeQuestion()!;
    page.selectOption(question, 'b');

    const saveReq = http.expectOne({ method: 'PUT', url: '/api/v1/xact/attempts/att-99/answers/eq-1' });
    expect(saveReq.request.body.selectedOptionId).toBe('b');
    saveReq.flush({
      attemptId: 'att-99',
      examQuestionId: 'eq-1',
      selectedOptionId: 'b',
      savedAtUtc: new Date().toISOString(),
      clientSequence: saveReq.request.body.clientSequence,
      ignoredStaleRetry: false,
    });

    harness.detectChanges();
    expect(page.autosaveState()).toBe('saved');

    page.confirmSubmit();
    const submitReq = http.expectOne({ method: 'POST', url: '/api/v1/xact/attempts/att-99/submit' });
    submitReq.flush({
      attemptId: 'att-99',
      examId: 'exam-99',
      examTitle: 'Biology 2023 Paper',
      examType: 'Practice',
      subjectId: 'sub-bio',
      subjectName: 'Biology',
      medium: 'English',
      status: 'Submitted',
      score: 2,
      maxScore: 2,
      accuracyPercent: 100,
      totalQuestions: 1,
      correctCount: 1,
      incorrectCount: 0,
      unansweredCount: 0,
      durationTakenSeconds: 45,
      startedAtUtc: new Date().toISOString(),
      deadlineAtUtc: new Date(Date.now() + 9 * 60_000).toISOString(),
      submittedAtUtc: new Date().toISOString(),
      scoringPolicyVersion: '2026.1',
      revealPolicy: 'ScoreAndExplanationsAfterSubmit',
      explanationsRevealed: true,
      topicBreakdown: [],
      questions: [],
    });

    // Trigger change detection so RouterOutlet instantiates and initializes XactResultsPageComponent
    await new Promise(resolve => setTimeout(resolve, 0));
    harness.detectChanges();

    // Router navigated to /student/xact-results/att-99 which requests result
    http.expectOne('/api/v1/xact/attempts/att-99/result').flush({
      attemptId: 'att-99',
      examId: 'exam-99',
      examTitle: 'Biology 2023 Paper',
      examType: 'Practice',
      subjectId: 'sub-bio',
      subjectName: 'Biology',
      medium: 'English',
      status: 'Submitted',
      score: 2,
      maxScore: 2,
      accuracyPercent: 100,
      totalQuestions: 1,
      correctCount: 1,
      incorrectCount: 0,
      unansweredCount: 0,
      durationTakenSeconds: 45,
      startedAtUtc: new Date().toISOString(),
      deadlineAtUtc: new Date(Date.now() + 9 * 60_000).toISOString(),
      submittedAtUtc: new Date().toISOString(),
      scoringPolicyVersion: '2026.1',
      revealPolicy: 'ScoreOnlyAfterSubmit',
      explanationsRevealed: false,
      topicBreakdown: [
        {
          topicId: 'BIO-CELL',
          topicName: 'Cell Biology',
          totalQuestions: 1,
          correctCount: 1,
          incorrectCount: 0,
          unansweredCount: 0,
          accuracyPercent: 100,
          insufficientSample: true,
        },
      ],
      questions: [],
    });

    harness.detectChanges();
    const resText = harness.routeNativeElement?.textContent ?? '';
    expect(resText).toContain('2 / 2');
    expect(resText).toContain('Low question sample');
    expect(resText).toContain('displays scores without answer keys or explanations');
  });

  it('reveals explanations when policy permits and surfaces autosave errors on PUT failure', async () => {
    const http = setupTestBed();
    const harness = await RouterTestingHarness.create();
    const attemptPage = await harness.navigateByUrl('/student/xact-attempt/att-err', XactAttemptPageComponent);

    http.expectOne('/api/v1/xact/attempts/att-err').flush({
      attemptId: 'att-err',
      examId: 'exam-err',
      examTitle: 'Biology Retry Test',
      examType: 'Mock',
      subjectId: 'sub-bio',
      subjectName: 'Biology',
      medium: 'English',
      status: 'InProgress',
      resumed: false,
      isTimed: false,
      durationMinutes: 15,
      gracePeriodSeconds: 5,
      startedAtUtc: new Date().toISOString(),
      deadlineAtUtc: new Date(Date.now() + 900_000).toISOString(),
      serverNowUtc: new Date().toISOString(),
      remainingSeconds: 900,
      submittedAtUtc: null,
      questions: [
        {
          examQuestionId: 'eq-2',
          position: 1,
          externalQuestionId: 'ext-2',
          topicId: 'BIO-CELL',
          topicName: 'Cell Biology',
          difficulty: 'Easy',
          sourcePaperYear: 2023,
          sourceAttribution: 'NIE',
          stem: 'Powerhouse of the cell?',
          options: [{ optionId: 'a', text: 'Nucleus' }, { optionId: 'b', text: 'Mitochondrion' }],
        },
      ],
      savedAnswers: [],
    });

    harness.detectChanges();
    attemptPage.selectOption(attemptPage.activeQuestion()!, 'a');
    http.expectOne({ method: 'PUT', url: '/api/v1/xact/attempts/att-err/answers/eq-2' }).flush(
      { detail: 'Deadline expired.' },
      { status: 409, statusText: 'Conflict' },
    );
    // 409 triggers refreshAfterDeadline GET
    http.expectOne('/api/v1/xact/attempts/att-err').flush({
      attemptId: 'att-err',
      examId: 'exam-err',
      examTitle: 'Biology Retry Test',
      examType: 'Mock',
      subjectId: 'sub-bio',
      subjectName: 'Biology',
      medium: 'English',
      status: 'AutoSubmitted',
      resumed: false,
      isTimed: false,
      durationMinutes: 15,
      gracePeriodSeconds: 5,
      startedAtUtc: new Date().toISOString(),
      deadlineAtUtc: new Date().toISOString(),
      serverNowUtc: new Date().toISOString(),
      remainingSeconds: 0,
      submittedAtUtc: new Date().toISOString(),
      questions: [],
      savedAnswers: [],
    });

    harness.detectChanges();
    expect(attemptPage.autosaveState()).toBe('failed');
    expect(harness.routeNativeElement?.textContent).toContain('Deadline expired.');

    await harness.navigateByUrl('/student/xact-results/att-err', XactResultsPageComponent);
    http.expectOne('/api/v1/xact/attempts/att-err/result').flush({
      attemptId: 'att-err',
      examId: 'exam-err',
      examTitle: 'Biology Retry Test',
      examType: 'Mock',
      subjectId: 'sub-bio',
      subjectName: 'Biology',
      medium: 'English',
      status: 'AutoSubmitted',
      score: 2,
      maxScore: 2,
      accuracyPercent: 100,
      totalQuestions: 1,
      correctCount: 1,
      incorrectCount: 0,
      unansweredCount: 0,
      durationTakenSeconds: 120,
      startedAtUtc: new Date().toISOString(),
      deadlineAtUtc: new Date().toISOString(),
      submittedAtUtc: new Date().toISOString(),
      scoringPolicyVersion: '2026.1',
      revealPolicy: 'ScoreAndExplanationsAfterSubmit',
      explanationsRevealed: true,
      topicBreakdown: [],
      questions: [
        {
          examQuestionId: 'eq-2',
          position: 1,
          topicId: 'BIO-CELL',
          topicName: 'Cell Biology',
          sourcePaperYear: 2023,
          sourceAttribution: 'NIE',
          stem: 'Powerhouse of the cell?',
          options: [{ optionId: 'a', text: 'Nucleus' }, { optionId: 'b', text: 'Mitochondrion' }],
          selectedOptionId: 'b',
          correctOptionId: 'b',
          isCorrect: true,
          writtenExplanation: 'Mitochondria generate ATP.',
        },
      ],
    });

    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Mitochondria generate ATP.');
    expect(text).toContain('Mitochondrion');
  });
});
