import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import english from '../../../../../../public/i18n/en.json';
import sinhala from '../../../../../../public/i18n/si.json';
import tamil from '../../../../../../public/i18n/ta.json';
import { LayoutComponent } from '../../layout.component';
import { TeacherAccount } from '../../teacher-account.service';
import { TeacherApplication } from '../../teacher-application.service';
import { DashboardPageComponent } from './dashboard.component';

describe('Tutor Ink Rail Layout & DashboardPageComponent', () => {
  const translations = TranslocoTestingModule.forRoot({
    langs: { en: english, si: sinhala, ta: tamil },
    preloadLangs: true,
    translocoConfig: { availableLangs: ['en', 'si', 'ta'], defaultLang: 'en' },
  });

  beforeEach(() => {
    localStorage.removeItem('ur_guru_lang');
  });

  afterEach(() => {
    TestBed.inject(LanguagePreference).set('en');
    localStorage.removeItem('ur_guru_lang');
  });

  function setup(opts?: {
    dash?: {
      activeOfferings: number | null;
      enrolledStudents: number | null;
      earnings: { amount: number; currency: string } | null;
      sessions: unknown[] | null;
    } | null;
    appState?: string;
    isPublished?: boolean;
  }) {
    const logoutSpy = vi.fn().mockResolvedValue(undefined);
    const approvedToken = `hdr.${btoa(JSON.stringify({ teacher_verified: 'true' }))}.sig`;
    const currentSession = signal({
      accessToken: approvedToken,
      role: 'teacher',
      identity: { id: 't1', email: 'surya@example.test', fullName: 'surya siva' },
      user: { fullName: 'surya siva', role: 'teacher' },
    });

    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'teacher',
            component: LayoutComponent,
            children: [
              { path: 'dashboard', component: DashboardPageComponent },
              { path: 'quick-actions', data: { page: 'quick-actions' }, component: DashboardPageComponent },
              { path: 'portal', component: DashboardPageComponent },
            ],
          },
        ]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1', production: false, previewEnabled: false } },
        {
          provide: SessionService,
          useValue: {
            current: currentSession,
            previewRole: () => null,
            hasRole: () => true,
            revocation: () => null,
            state: () => 'active',
            logout: logoutSpy,
          },
        },
        {
          provide: TeacherAccount,
          useValue: {
            clock: { now: () => new Date('2026-12-09T09:00:00Z') },
            dashboardAvailable: true,
            dashboardBusy: () => false,
            profileBusy: () => false,
            dashboardError: () => '',
            preview: () => false,
            canEditLocal: () => true,
            identity: () => ({ id: 't1', email: 'surya@example.test' }),
            currentSession: () => currentSession(),
            profile: () => ({
              ownerId: 't1',
              version: '1',
              displayName: 'surya siva',
              isPublished: opts?.isPublished,
            }),
            dashboard: () =>
              opts?.dash === undefined
                ? { activeOfferings: 0, enrolledStudents: null, earnings: null, sessions: [] }
                : opts.dash,
            upcoming: () => [],
            refreshProfile: vi.fn(),
            refreshDashboard: vi.fn(),
          },
        },
        {
          provide: TeacherApplication,
          useValue: {
            available: true,
            snapshot: () => ({ state: opts?.appState ?? 'approved' }),
            label: () => (opts?.appState === 'pending' ? 'Pending review' : 'Approved'),
            guidance: () => 'Teacher approval does not automatically publish your profile or classes.',
            canCorrect: () => false,
            refresh: vi.fn(),
          },
        },
      ],
    });

    return { logoutSpy };
  }

  it('renders Ink Rail sidebar groups, Subject Forum label, separate Status/Visibility/Role, and real zeros vs unavailable', async () => {
    const { logoutSpy } = setup({ isPublished: false });
    const harness = await RouterTestingHarness.create('/teacher/dashboard');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Tutor Dashboard');
    expect(root.textContent).toContain('Your personal teaching workspace');
    expect(root.textContent).toContain('surya siva');
    expect(root.textContent).toContain('Subject Forum');
    expect(root.textContent).not.toContain('tutor.Subject Forum');

    // Separate Status, Visibility, Role facts
    const facts = Array.from(root.querySelectorAll('.fact-row dd')).map((el) => el.textContent?.trim());
    expect(facts).toEqual(['Approved', 'Unpublished', 'Tutor']);

    // Real 0 vs unavailable '—'
    const hints = Array.from(root.querySelectorAll('.overview-cell .metric-hint')).map((el) => el.textContent?.trim());
    expect(hints).toEqual(['None published', 'Statistics unavailable', 'Nothing scheduled', 'Unavailable']);

    // Language switch updates Subject Forum cleanly
    const langSelect = root.querySelector<HTMLSelectElement>('.lang-picker select')!;
    langSelect.value = 'ta';
    langSelect.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(root.querySelector('.desktop-rail')?.textContent).toContain('பாட மன்றம்');

    // Exit session triggers real logout
    root.querySelector<HTMLButtonElement>('.desktop-rail .rail-exit')!.click();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
  });

  it('supports quick-actions route and mobile drawer open/escape close', async () => {
    setup({
      dash: { activeOfferings: 2, enrolledStudents: 14, earnings: { amount: 24500, currency: 'LKR' }, sessions: [] },
      isPublished: true,
    });
    const harness = await RouterTestingHarness.create('/teacher/quick-actions');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent?.trim()).toBe('Quick Actions');
    expect(root.querySelectorAll('.action-tile').length).toBeGreaterThan(0);

    // Open mobile drawer and close on Escape
    root.querySelector<HTMLButtonElement>('.mobile-menu-btn')!.click();
    harness.detectChanges();
    expect(root.querySelector('.mobile-drawer')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    harness.detectChanges();
    expect(root.querySelector('.mobile-drawer')).toBeNull();
  });
});
