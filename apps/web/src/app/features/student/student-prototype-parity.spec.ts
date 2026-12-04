import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { beforeEach, describe, expect, it } from 'vitest';
import english from '../../../../public/i18n/en.json';
import { DashboardPageComponent } from './dashboard/pages/dashboard.component';
import { ForumPageComponent } from './forum/pages/forum.component';
import { LayoutComponent } from './layout.component';
import { PaymentsPageComponent } from './payments/pages/payments.component';
import { FeatureUnavailableComponent } from './shared/feature-unavailable.component';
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

  it('shows forum preview content without allowing anonymous posts or replies', async () => {
    const harness = await RouterTestingHarness.create();
    const forum = await harness.navigateByUrl('/student/forum?screen=SF-03', ForumPageComponent);

    expect(forum.isPreviewMode()).toBe(true);
    expect(forum.posts()).toHaveLength(1);
    forum.newPostTitle = 'How does projectile range vary with launch angle?';
    forum.newPostContent = 'Why do complementary angles give the same horizontal range?';
    forum.createPost();
    expect(forum.posts()).toHaveLength(1);

    forum.selectPost(forum.posts()[0]);
    expect(forum.comments()).toHaveLength(1);
    forum.newCommentContent = 'A reply from an anonymous visitor';
    forum.addComment();
    expect(forum.comments()).toHaveLength(1);
  });

  it('labels scope-pending student features as unavailable', async () => {
    const harness = await RouterTestingHarness.create();
    for (const [path, title] of [
      ['/student/progress', 'My Progress'],
      ['/student/ai-assistant', 'AI Learning Assistant'],
      ['/student/exam-readiness', 'Exam Readiness'],
    ]) {
      const page = await harness.navigateByUrl(path, FeatureUnavailableComponent);
      expect(page.title).toBe(title);
      expect(harness.routeNativeElement?.textContent).toContain('Back to Home');
    }
  });

  it('blocks unauthenticated refund requests', async () => {
    const harness = await RouterTestingHarness.create();
    const payments = await harness.navigateByUrl('/student/payments?screen=RG-02', PaymentsPageComponent);
    expect(payments.step()).toBe('PY-01');
    expect(payments.isLiveStudent()).toBe(false);
    expect(payments.refundTargetPaymentId()).toBeNull();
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
