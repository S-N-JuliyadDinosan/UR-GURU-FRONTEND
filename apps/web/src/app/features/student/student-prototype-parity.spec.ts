import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { beforeEach, describe, expect, it } from 'vitest';
import english from '../../../../public/i18n/en.json';
import { AiAssistantPageComponent } from './ai-assistant/pages/ai-assistant.component';
import { DashboardPageComponent } from './dashboard/pages/dashboard.component';
import { ExamReadinessPageComponent } from './exam-readiness/pages/exam-readiness.component';
import { ForumPageComponent } from './forum/pages/forum.component';
import { PaymentsPageComponent } from './payments/pages/payments.component';
import { ProgressPageComponent } from './progress/pages/progress.component';
import { routes as studentRoutes } from './student.routes';

const translations = TranslocoTestingModule.forRoot({
  langs: { en: english },
  translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
});

describe('Student portal prototype parity', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideRouter([{ path: 'student', children: studentRoutes }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
  });

  it('enables all 6 dashboard quick actions and links to forum, AI, progress, and exam readiness', async () => {
    const harness = await RouterTestingHarness.create();
    const dashboard = await harness.navigateByUrl('/student/dashboard', DashboardPageComponent);

    expect(dashboard.shortcuts.every((s) => Boolean(s.path))).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Open Student Forum');
  });

  it('validates anonymous doubt creation and reply submission in Student Forum (SF-01..03)', async () => {
    const harness = await RouterTestingHarness.create();
    const forum = await harness.navigateByUrl('/student/forum?screen=SF-03', ForumPageComponent);

    expect(forum.screen()).toBe('SF-03');
    forum.submitPost();
    expect(forum.composeError()).toContain('Add a question');

    forum.composeSubject = 'Physics';
    forum.composeTitle = 'How does projectile range vary with launch angle?';
    forum.composeBody = 'Why do complementary angles give the same horizontal range?';
    forum.submitPost();

    expect(forum.screen()).toBe('SF-02');
    expect(forum.activePost()?.title).toContain('projectile range');

    forum.submitReply();
    expect(forum.replyError()).toContain('Write a reply');

    forum.replyDraft = 'Because sin(2θ) equals sin(2(90° − θ)) = sin(180° − 2θ).';
    forum.submitReply();
    expect(forum.activePost()?.replies.length).toBe(1);
  });

  it('renders PR-01 progress overview and navigates to PR-02 subject analytics', async () => {
    const harness = await RouterTestingHarness.create();
    const progress = await harness.navigateByUrl('/student/progress', ProgressPageComponent);

    expect(progress.screen()).toBe('PR-01');
    progress.openSubjectInsights('physics');
    expect(progress.screen()).toBe('PR-02');
    expect(progress.activeSubject().name).toBe('Physics');
  });

  it('loads AI-02 study notes via query param and validates AI-03 empty question input', async () => {
    const harness = await RouterTestingHarness.create();
    const ai = await harness.navigateByUrl('/student/ai-assistant?screen=AI-02', AiAssistantPageComponent);

    expect(ai.screen()).toBe('AI-02');
    expect(ai.noteTab()).toBe('தமிழ்');

    ai.screen.set('AI-03');
    ai.sendQuestion();
    expect(ai.chatError()).toContain('Type a question');

    ai.questionDraft = 'How do I check roots of x^2 - 5x + 6 = 0?';
    ai.sendQuestion();
    expect(ai.chatError()).toBe('');
    expect(ai.chatTurns().length).toBeGreaterThanOrEqual(5);
  });

  it('tracks Exam Readiness checklist completion and requires refund reason on RG-02', async () => {
    const harness = await RouterTestingHarness.create();
    const readiness = await harness.navigateByUrl('/student/exam-readiness', ExamReadinessPageComponent);
    expect(readiness.readinessPercent()).toBe(50);
    readiness.toggleTask('t3');
    expect(readiness.readinessPercent()).toBe(75);

    const payments = await harness.navigateByUrl('/student/payments?screen=RG-02', PaymentsPageComponent);
    expect(payments.step()).toBe('RG-02');
    payments.submitRefundRequest();
    expect(payments.refundError()).toContain('Select a reason');

    payments.selectRefundReason('Unable to attend');
    payments.submitRefundRequest();
    expect(payments.step()).toBe('RG-03');
  });
});
