import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MATERIAL_PDF_RENDERER } from '../../../teacher/learning-pdf.component';
import { ResourcesPageComponent } from './resources.component';

describe('ResourcesPageComponent (Student A/L Resource Catalog)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function setup(initialUrl = '/student/resources') {
    const render = vi.fn(
      (_page: number, _canvas: HTMLCanvasElement, _area?: { width: number; height: number }) => ({
        promise: Promise.resolve(),
        cancel: vi.fn(),
      }),
    );
    const load = vi.fn(() => ({
      promise: Promise.resolve({ pages: 2, render }),
      destroy: vi.fn().mockResolvedValue(undefined),
    }));
    TestBed.configureTestingModule({
      imports: [ResourcesPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'student/resources', component: ResourcesPageComponent },
          { path: 'student/materials', component: ResourcesPageComponent },
          { path: 'student/dashboard', component: ResourcesPageComponent },
        ]),
        { provide: APP_SETTINGS, useValue: { apiBaseUrl: '/api/v1' } },
        { provide: MATERIAL_PDF_RENDERER, useValue: { load } },
      ],
    });

    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create(initialUrl);
    await harness.fixture.whenStable();
    harness.detectChanges();

    return { http, router, harness, load, render };
  }

  it('loads Resource Books by default and distinguishes PDF vs official external links', async () => {
    let resizeReader: (width: number, height: number) => void = () => {};
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: (entries: { contentRect: { width: number; height: number } }[]) => void) {
        resizeReader = (width, height) => callback([{ contentRect: { width, height } }]);
      }
      observe() {}
      disconnect() {}
    });
    const { http, harness, load, render } = await setup();

    http.expectOne('/api/v1/resources/catalog/subjects').flush([
      { id: 'sub-phy', code: 'PHYS', name: 'Physics' },
      { id: 'sub-chem', code: 'CHEM', name: 'Chemistry' },
    ]);

    http.expectOne('/api/v1/resources/catalog?category=ResourceBook&page=1&pageSize=12').flush({
      items: [
        {
          id: 'res-pdf',
          title: 'A/L Physics Mechanics Book',
          category: 'ResourceBook',
          subjectId: 'sub-phy',
          subjectName: 'Physics',
          medium: 'Tamil',
          publisherOrSource: 'NIE',
          description: 'Official mechanics guide',
          unitRange: 'Units 1-3',
          syllabusEdition: '2024',
          sourceType: 'UploadedPdf',
          externalUrl: null,
          originalFileName: 'mechanics.pdf',
          fileSizeBytes: 204800,
          hasUploadedPdf: true,
          publishedAtUtc: '2026-12-01T00:00:00Z',
        },
        {
          id: 'res-url',
          title: 'NIE Chemistry Resource Book',
          category: 'ResourceBook',
          subjectId: 'sub-chem',
          subjectName: 'Chemistry',
          medium: 'English',
          publisherOrSource: 'National Institute of Education',
          sourceType: 'ExternalUrl',
          externalUrl: 'https://nie.lk/chem.pdf',
          hasUploadedPdf: false,
          publishedAtUtc: '2026-12-01T00:00:00Z',
        },
      ],
      totalCount: 2,
      page: 1,
      pageSize: 12,
    });

    harness.detectChanges();
    const el: HTMLElement = harness.fixture.nativeElement;
    expect(el.textContent).toContain('A/L Physics Mechanics Book');
    expect(el.textContent).toContain('NIE Chemistry Resource Book');

    const cards = el.querySelectorAll('.resource-card');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Open PDF');
    expect(cards[0].textContent).not.toContain('Download');
    expect(cards[1].textContent).toContain('Open official source');
    expect(cards[1].textContent).not.toContain('Open PDF');

    const dialog = el.querySelector<HTMLDialogElement>('dialog')!;
    if (!dialog.showModal) {
      dialog.showModal = () => { dialog.open = true; };
      dialog.close = () => {
        dialog.open = false;
        dialog.dispatchEvent(new Event('close'));
      };
    }
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    (cards[0].querySelector('.primary-btn') as HTMLButtonElement).click();
    const view = http.expectOne('/api/v1/resources/catalog/res-pdf/view');
    expect(view.request.responseType).toBe('arraybuffer');
    view.flush(new ArrayBuffer(8));
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('h2')?.textContent).toBe('A/L Physics Mechanics Book');
    expect(dialog.querySelector('canvas')).toBeTruthy();
    expect(load).toHaveBeenCalledWith(new Uint8Array(8));
    expect(openSpy).not.toHaveBeenCalled();
    expect(el.querySelector('a[download]')).toBeNull();

    const maximize = dialog.querySelector<HTMLButtonElement>('button[aria-label="Maximize"]')!;
    const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close PDF"]')!;
    expect(maximize.querySelector('svg')).not.toBeNull();
    expect(close.querySelector('svg')).not.toBeNull();
    maximize.click();
    harness.detectChanges();
    expect(dialog.classList.contains('pdf-maximized')).toBe(true);
    expect(maximize.getAttribute('aria-label')).toBe('Restore size');

    resizeReader(1450, 660);
    const pageInput = dialog.querySelector<HTMLInputElement>('.page-picker input')!;
    pageInput.value = '2';
    pageInput.dispatchEvent(new Event('change'));
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(render.mock.lastCall).toEqual([2, expect.any(HTMLCanvasElement), { width: 1450, height: 660 }]);

    maximize.click();
    harness.detectChanges();
    expect(dialog.classList.contains('pdf-maximized')).toBe(false);
    expect(pageInput.value).toBe('2');

    resizeReader(900, 580);
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(render.mock.lastCall).toEqual([2, expect.any(HTMLCanvasElement), { width: 900, height: 580 }]);

    close.click();
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(dialog.querySelector('canvas')).toBeNull();
    });
    expect(dialog.open).toBe(false);
    http.verify();
  });

  it('switches category tabs and filters via URL query parameters', async () => {
    const { http, harness } = await setup();

    http.expectOne('/api/v1/resources/catalog/subjects').flush([
      { id: 'sub-phy', code: 'PHYS', name: 'Physics' },
    ]);
    http.expectOne('/api/v1/resources/catalog?category=ResourceBook&page=1&pageSize=12').flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
    });
    harness.detectChanges();

    const tabs = harness.fixture.nativeElement.querySelectorAll('.category-tab') as NodeListOf<HTMLButtonElement>;
    tabs[2].click(); // Short Notes
    await harness.fixture.whenStable();

    http.expectOne('/api/v1/resources/catalog?category=ShortNote&page=1&pageSize=12').flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
    });

    const mediumSelect = harness.fixture.nativeElement.querySelector('select[name="medium"]') as HTMLSelectElement;
    mediumSelect.value = 'Sinhala';
    mediumSelect.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();

    http.expectOne('/api/v1/resources/catalog?category=ShortNote&page=1&pageSize=12&medium=Sinhala').flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
    });
    harness.detectChanges();

    expect(harness.fixture.nativeElement.textContent).toContain('Clear filters');
    http.verify();
  });

  it('renders API error state with retry button', async () => {
    const { http, harness } = await setup();

    http.expectOne('/api/v1/resources/catalog/subjects').flush([]);
    http
      .expectOne('/api/v1/resources/catalog?category=ResourceBook&page=1&pageSize=12')
      .flush('Server Error', { status: 500, statusText: 'Server Error' });
    harness.detectChanges();

    expect(harness.fixture.nativeElement.textContent).toContain('Unable to load learning resources');
    const retryBtn = harness.fixture.nativeElement.querySelector('.error-panel .primary-btn') as HTMLButtonElement;
    retryBtn.click();

    http.expectOne('/api/v1/resources/catalog?category=ResourceBook&page=1&pageSize=12').flush({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
    });
    harness.detectChanges();
    expect(harness.fixture.nativeElement.textContent).toContain('No resource books published yet');
    http.verify();
  });
});
