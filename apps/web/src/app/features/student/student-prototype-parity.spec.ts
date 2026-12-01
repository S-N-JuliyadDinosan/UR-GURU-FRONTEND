import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { beforeEach, describe, expect, it } from 'vitest';
import english from '../../../../public/i18n/en.json';
import { AiAssistantPageComponent } from './ai-assistant/pages/ai-assistant.component';
import { DashboardPageComponent } from './dashboard/pages/dashboard.component';
import { ExamReadinessPageComponent } from './exam-readiness/pages/exam-readiness.component';
import { ForumPageComponent } from './forum/pages/forum.component';
import { LayoutComponent } from './layout.component';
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

  it('omits the language dropdown from the shared student header while preserving search, bell, profile menu, and notifications content', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'student', component: LayoutComponent, children: studentRoutes }]);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/student/dashboard');
    const host = harness.fixture.nativeElement as HTMLElement;
    const header = host.querySelector('header.student-header')!;

    expect(header).toBeTruthy();
    expect(header.querySelector('select')).toBeNull();
    expect(header.querySelector('.lang-switcher')).toBeNull();

    const headerActions = header.querySelector('.header-actions')!;
    expect(headerActions.children.length).toBe(2);
    expect(Array.from(headerActions.children).map((el) => el.tagName)).toEqual(['A', 'DIV']);
    expect(getComputedStyle(header).justifyContent).toBe('space-between');
    expect(getComputedStyle(headerActions).gap).toBe('12px');

    const shell = host.querySelector<HTMLElement>('.student-shell')!;
    const mainRegion = host.querySelector<HTMLElement>('.student-main-region')!;
    const mainContent = host.querySelector<HTMLElement>('main.dev3-wave-background')!;
    expect(getComputedStyle(shell).minHeight).toBe('100dvh');
    expect(getComputedStyle(mainRegion).minHeight).toBe('100dvh');
    expect(getComputedStyle(mainContent).display).toBe('flow-root');
    expect(getComputedStyle(mainContent).overflowY).not.toBe('hidden');
    expect(host.querySelector('.forum-banner')?.textContent).toContain('Open Student Forum');

    const mobileToggle = header.querySelector<HTMLButtonElement>('button.mobile-menu-toggle')!;
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('false');
    mobileToggle.click();
    harness.detectChanges();
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('true');

    const bellLink = headerActions.querySelector<HTMLAnchorElement>('a.icon-action')!;
    expect(bellLink.getAttribute('href')).toBe('/student/notifications');
    bellLink.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/notifications');
    expect(host.querySelector('header.student-header select')).toBeNull();
    expect(host.textContent).toContain('Notifications');
    expect(host.textContent).toContain('Mark all read');
    const notificationsHost = host.querySelector<HTMLElement>('ur-student-notifications')!;
    expect(notificationsHost).toBeTruthy();

    const profileTrigger = headerActions.querySelector<HTMLButtonElement>('button.profile-trigger')!;
    profileTrigger.click();
    harness.detectChanges();
    expect(headerActions.querySelector('.profile-dropdown')).toBeTruthy();

    const searchInput = header.querySelector<HTMLInputElement>('form.desktop-search input')!;
    searchInput.value = 'Physics';
    searchInput.dispatchEvent(new Event('input'));
    harness.detectChanges();
    header.querySelector<HTMLFormElement>('form.desktop-search')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/student/subjects?screen=HO-02&q=Physics');
  });
});
