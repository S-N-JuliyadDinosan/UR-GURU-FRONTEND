import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';
import { SubjectsPageComponent } from './subjects.component';
import english from '../../../../../../public/i18n/en.json';
import sinhala from '../../../../../../public/i18n/si.json';
import tamil from '../../../../../../public/i18n/ta.json';

describe('Student Explore (SubjectsPageComponent)', () => {
  const translations = TranslocoTestingModule.forRoot({
    langs: { en: english, si: sinhala, ta: tamil },
    preloadLangs: true,
    translocoConfig: { availableLangs: ['en', 'si', 'ta'], defaultLang: 'en', reRenderOnLangChange: true },
  });

  afterEach(() => {
    try {
      TestBed.inject(HttpTestingController).verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('opens Explore without saved subjects, defaults to All filters, and renders real subject labels and View class links', async () => {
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
    const harness = await RouterTestingHarness.create('/student/subjects');

    http.expectOne('/api/v1/users/me').flush({ studentProfile: { subjectIds: [] } });
    http.expectOne('/api/v1/community/filters').flush({
      subjects: [
        { id: 'sub-phys', code: 'PHYS', name: 'Physics' },
        { id: 'sub-cmath', code: 'CMATH', name: 'Combined Mathematics' },
      ],
    });
    const initialReq = http.expectOne('/api/v1/classes?page=1&pageSize=9');
    initialReq.flush({
      items: [
        {
          id: 'chemm',
          title: 'Chemm',
          description: 'Master calculus and algebra fundamentals.',
          grade: 12,
          medium: 'Tamil',
          teacher: { name: 'Hasitha Bandara' },
          subjects: [{ id: 'sub-cmath', code: 'CMATH', name: 'Combined Mathematics' }],
        },
        {
          id: 'phys-13',
          title: 'A/L Physics Paper Class & Revision - Grade 13 (Sinhala)',
          description: 'Structured paper practice.',
          grade: 13,
          medium: 'Sinhala',
          teacher: { name: 'Sharmila Karunakaran' },
          subjects: [{ id: 'sub-phys', code: 'PHYS', name: 'Physics' }],
        },
      ],
      totalCount: 2,
      totalPages: 1,
    });

    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toContain('Explore A/L classes');
    expect(el.querySelector('.explore-subtitle')?.textContent).not.toContain('Grades 12 and 13');
    expect(el.querySelector('select[name="grade"]')).toBeNull();
    expect(el.querySelector<HTMLSelectElement>('select[name="subjectId"]')?.value).toBe('');
    expect(el.querySelector<HTMLSelectElement>('select[name="medium"]')?.value).toBe('');
    expect(el.textContent).toContain('Chemm');
    expect(el.textContent).toContain('Grade 12');
    expect(el.textContent).toContain('Grade 13');
    expect(el.textContent).toContain('Combined Mathematics');
    expect(el.textContent).toContain('Hasitha Bandara');
    expect(el.querySelector('.setup-link')).toBeNull();
    expect(el.querySelector('a.btn-view-class[href="/student/enrollment?classId=chemm"]')).toBeTruthy();
  });

  it('syncs quick chips, dropdowns, search, and Clear filters with URL and server-side API queries', async () => {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/subjects', component: SubjectsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        { provide: SessionService, useValue: { current: () => null, updateUserProfile: () => {} } },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create('/student/subjects?page=2');

    http.expectOne('/api/v1/classes?page=2&pageSize=9').flush({
      items: [],
      totalCount: 0,
      totalPages: 0,
    });
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const el = harness.routeNativeElement!;
    // Click Physics quick chip -> resets page to 1 and sets subjectId
    const physicsChip = Array.from(el.querySelectorAll<HTMLButtonElement>('.subject-chip')).find((b) =>
      b.textContent?.includes('Physics'),
    )!;
    physicsChip.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const physId = '66666666-6666-6666-6666-666666666663';
    expect(router.url).toContain(`subjectId=${physId}`);
    expect(router.url).not.toContain('page=2');
    http.expectOne(`/api/v1/classes?page=1&pageSize=9&subjectId=${physId}`).flush({
      items: [],
      totalCount: 0,
      totalPages: 0,
    });

    // Combine medium + search
    const mediumSelect = el.querySelector<HTMLSelectElement>('select[name="medium"]')!;
    mediumSelect.value = 'Sinhala';
    mediumSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await harness.fixture.whenStable();
    http.expectOne(`/api/v1/classes?page=1&pageSize=9&subjectId=${physId}&medium=Sinhala`).flush({
      items: [],
      totalCount: 0,
      totalPages: 0,
    });

    const searchInput = el.querySelector<HTMLInputElement>('input[name="q"]')!;
    searchInput.value = 'Bandara';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    el.querySelector('form.search-row')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    http.expectOne(`/api/v1/classes?page=1&pageSize=9&search=Bandara&subjectId=${physId}&medium=Sinhala`).flush({
      items: [],
      totalCount: 0,
      totalPages: 0,
    });

    // Clear filters restores unfiltered feed
    el.querySelector<HTMLButtonElement>('button.btn-clear')!.click();
    await harness.fixture.whenStable();
    http.expectOne('/api/v1/classes?page=1&pageSize=9').flush({
      items: [],
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('supports Tamil and Sinhala Explore labels and offers Retry on API error', async () => {
    TestBed.configureTestingModule({
      imports: [translations],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'student/subjects', component: SubjectsPageComponent }]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        { provide: SessionService, useValue: { current: () => null, updateUserProfile: () => {} } },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const transloco = TestBed.inject(TranslocoService);
    const harness = await RouterTestingHarness.create('/student/subjects?screen=DS-02&subjectId=physics');

    http.expectOne('/api/v1/classes?page=1&pageSize=9&subjectId=physics').flush(
      { detail: 'Downstream error' },
      { status: 503, statusText: 'Service Unavailable' },
    );
    harness.detectChanges();

    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('Could not load class results');

    // Retry button re-fetches
    el.querySelector<HTMLButtonElement>('.state-card.error button')!.click();
    http.expectOne('/api/v1/classes?page=1&pageSize=9&subjectId=physics').flush({
      items: [],
      totalCount: 0,
      totalPages: 0,
    });

    transloco.setActiveLang('ta');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('உயர்தர வகுப்புகளை ஆராயுங்கள்');

    transloco.setActiveLang('si');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('උසස් පෙළ පන්ති ගවේෂණය කරන්න');
  });
});
