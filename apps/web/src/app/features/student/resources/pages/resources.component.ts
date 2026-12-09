import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  map,
  Observable,
  of,
  shareReplay,
  startWith,
  Subscription,
  switchMap,
} from 'rxjs';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { LearningPdfComponent } from '../../../teacher/learning-pdf.component';

export type CatalogCategory = 'ResourceBook' | 'SubjectNote' | 'ShortNote';

export interface CatalogSubjectOption {
  id: string;
  code?: string;
  name: string;
}

export interface StudentCatalogResource {
  id: string;
  title: string;
  category: CatalogCategory;
  subjectId: string;
  subjectName: string;
  medium: string;
  publisherOrSource: string;
  description?: string | null;
  unitRange?: string | null;
  syllabusEdition?: string | null;
  sourceType: 'ExternalUrl' | 'UploadedPdf';
  externalUrl?: string | null;
  originalFileName?: string | null;
  fileSizeBytes?: number | null;
  hasUploadedPdf: boolean;
  publishedAtUtc: string;
}

export interface CatalogResourcePage {
  items: StudentCatalogResource[];
  totalCount: number;
  page: number;
  pageSize: number;
}

interface CatalogLoadState {
  status: 'loading' | 'loaded' | 'error';
  items: StudentCatalogResource[];
  totalCount: number;
  page: number;
  pageSize: number;
  errorMessage: string | null;
}

const CATEGORY_TABS: ReadonlyArray<{ id: CatalogCategory; label: string }> = [
  { id: 'ResourceBook', label: 'Resource Books' },
  { id: 'SubjectNote', label: 'Subject Notes' },
  { id: 'ShortNote', label: 'Short Notes' },
];

const MEDIUM_OPTIONS = ['Tamil', 'Sinhala', 'English'] as const;

@Component({
  selector: 'ur-student-resources',
  standalone: true,
  imports: [FormsModule, RouterLink, LearningPdfComponent],
  template: `
    <div class="resources-shell">
      <header class="resources-hero">
        <div class="hero-copy">
          <h1 class="hero-title">Sri Lankan A/L Learning Resources</h1>
          <p class="hero-subtitle">
            Browse published A/L resource books, subject notes, and short notes by subject and teaching medium.
          </p>
        </div>
      </header>

      <!-- Category Tabs -->
      <div class="category-tabs" role="tablist" aria-label="Resource categories">
        @for (tab of categoryTabs; track tab.id) {
          <button
            type="button"
            role="tab"
            class="category-tab"
            [class.active]="category() === tab.id"
            [attr.aria-selected]="category() === tab.id"
            (click)="selectCategory(tab.id)"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <!-- Search & Filter Bar -->
      <section class="filter-card" aria-label="Filter learning resources">
        <div class="filter-grid">
          <label class="filter-field">
            <span>Subject</span>
            <select
              name="subjectId"
              [ngModel]="subjectId()"
              aria-label="Filter by subject"
              (ngModelChange)="setFilter('subjectId', $event)"
            >
              <option value="">All subjects</option>
              @for (sub of subjects(); track sub.id) {
                <option [value]="sub.id">{{ sub.name }}</option>
              }
            </select>
          </label>

          <label class="filter-field">
            <span>Teaching medium</span>
            <select
              name="medium"
              [ngModel]="medium()"
              aria-label="Filter by teaching medium"
              (ngModelChange)="setFilter('medium', $event)"
            >
              <option value="">All mediums</option>
              @for (m of mediumOptions; track m) {
                <option [value]="m">{{ m }}</option>
              }
            </select>
          </label>

          <form class="search-field" (ngSubmit)="applySearch()">
            <label for="catalog-search-input">Search</label>
            <div class="search-input-row">
              <input
                id="catalog-search-input"
                type="search"
                name="search"
                [ngModel]="searchDraft()"
                (ngModelChange)="searchDraft.set($event)"
                placeholder="Search by title or publisher..."
                aria-label="Search resources by title or publisher"
              />
              <button type="submit" class="search-btn">Search</button>
            </div>
          </form>
        </div>

        @if (hasActiveFilters()) {
          <div class="active-filters-bar">
            <span class="result-count">{{ catalogState().totalCount }} matching resources</span>
            <button type="button" class="clear-filters-btn" (click)="clearFilters()">Clear filters</button>
          </div>
        }
      </section>

      <!-- Content States -->
      @if (catalogState().status === 'loading') {
        <div class="cards-grid" aria-busy="true" aria-label="Loading resources">
          @for (skeleton of [1, 2, 3]; track skeleton) {
            <div class="resource-card skeleton-card">
              <div class="skeleton-line short"></div>
              <div class="skeleton-line title"></div>
              <div class="skeleton-line body"></div>
              <div class="skeleton-line btn"></div>
            </div>
          }
        </div>
      } @else if (catalogState().status === 'error') {
        <div class="state-panel error-panel" role="alert">
          <h2>Unable to load learning resources</h2>
          <p>{{ catalogState().errorMessage }}</p>
          <button type="button" class="primary-btn" (click)="retry()">Retry</button>
        </div>
      } @else if (catalogState().items.length === 0) {
        @if (hasActiveFilters()) {
          <div class="state-panel">
            <h2>No matching {{ activeCategoryLabel().toLowerCase() }} found</h2>
            <p>Try clearing your subject, medium, or search filters to see all published resources in this category.</p>
            <button type="button" class="primary-btn" (click)="clearFilters()">Clear filters</button>
          </div>
        } @else {
          <div class="state-panel">
            <h2>No {{ activeCategoryLabel().toLowerCase() }} published yet</h2>
            <p>Published A/L {{ activeCategoryLabel().toLowerCase() }} will appear here once added by UR GURU.</p>
            <a routerLink="/student/materials" class="secondary-action-link">View Class Study Materials</a>
          </div>
        }
      } @else {
        <div class="cards-grid">
          @for (item of catalogState().items; track item.id) {
            <article class="resource-card">
              <div class="card-badges">
                <span class="badge subject-badge">{{ item.subjectName }}</span>
                <span class="badge medium-badge">{{ item.medium }} medium</span>
              </div>

              <h2 class="card-title">{{ item.title }}</h2>

              <p class="card-source">
                <span class="source-label">Source:</span> {{ item.publisherOrSource }}
              </p>

              @if (item.unitRange || item.syllabusEdition) {
                <div class="meta-pills">
                  @if (item.unitRange) {
                    <span class="meta-pill">{{ item.unitRange }}</span>
                  }
                  @if (item.syllabusEdition) {
                    <span class="meta-pill">{{ item.syllabusEdition }}</span>
                  }
                </div>
              }

              @if (item.description) {
                <p class="card-desc">{{ item.description }}</p>
              }

              <div class="card-footer">
                @if (item.sourceType === 'UploadedPdf' && item.hasUploadedPdf) {
                  @if (item.originalFileName || item.fileSizeBytes) {
                    <p class="file-meta">
                      PDF
                      @if (item.fileSizeBytes) {
                        · {{ formatFileSize(item.fileSizeBytes) }}
                      }
                    </p>
                  }
                  <div class="card-actions">
                    <button
                      type="button"
                      class="primary-btn"
                      (click)="openPdf(item, pdfDialog)"
                    >
                      Open PDF
                    </button>
                  </div>
                } @else if (item.externalUrl) {
                  <div class="card-actions">
                    <a
                      class="primary-btn link-btn"
                      [href]="item.externalUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open official source ↗
                    </a>
                  </div>
                }
              </div>
            </article>
          }
        </div>

        @if (totalPages() > 1) {
          <nav class="pagination" aria-label="Catalog pagination">
            <button
              type="button"
              class="page-btn"
              [disabled]="page() <= 1"
              (click)="goToPage(page() - 1)"
            >
              ← Previous
            </button>
            <span class="page-info">Page {{ page() }} of {{ totalPages() }}</span>
            <button
              type="button"
              class="page-btn"
              [disabled]="page() >= totalPages()"
              (click)="goToPage(page() + 1)"
            >
              Next →
            </button>
          </nav>
        }
      }
    </div>

    <dialog
      #pdfDialog
      class="pdf-dialog"
      [class.pdf-maximized]="pdfMaximized()"
      aria-labelledby="catalog-pdf-title"
      (close)="closePdf()"
    >
      <header class="pdf-dialog-header">
        <div class="pdf-heading">
          <span class="pdf-format" aria-hidden="true">PDF</span>
          <h2 id="catalog-pdf-title">{{ pdfTitle() }}</h2>
        </div>
        <div class="pdf-actions">
          <button
            type="button"
            class="outline-btn"
            [attr.aria-label]="pdfSizeAction()"
            [attr.title]="pdfSizeAction()"
            (click)="pdfMaximized.set(!pdfMaximized())"
          >
            @if (pdfMaximized()) {
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            } @else {
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
            }
          </button>
          <button type="button" class="outline-btn pdf-close" aria-label="Close PDF" title="Close PDF" (click)="pdfDialog.close()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" /><path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      </header>
      @if (pdfError()) {
        <p class="pdf-status" role="alert">{{ pdfError() }}</p>
      } @else if (pdfBytes(); as bytes) {
        <ur-learning-pdf [bytes]="bytes" [readerMode]="true" (failed)="pdfError.set('This PDF could not be displayed. Try reopening it.')"/>
      } @else {
        <p class="pdf-status" role="status">Opening PDF…</p>
      }
    </dialog>
  `,
  styles: [`
    :host {
      display: block;
      box-sizing: border-box;
      padding: 20px 32px 48px;
      color: #0f172a;
      background: transparent;
    }

    .resources-shell {
      max-width: 1180px;
      margin: 0 auto;
    }

    .resources-hero {
      margin-bottom: 20px;
    }

    .hero-breadcrumb {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 10px;
    }

    .secondary-link {
      font-size: 13.5px;
      font-weight: 600;
      color: #1d4ed8;
      text-decoration: none;
    }

    .secondary-link:hover {
      text-decoration: underline;
    }

    .hero-title {
      margin: 0 0 6px;
      font-size: 28px;
      font-weight: 700;
      color: #0d2254;
      letter-spacing: -0.02em;
    }

    .hero-subtitle {
      margin: 0;
      font-size: 15px;
      color: #475569;
      max-width: 680px;
    }

    .category-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
    }

    .category-tab {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      border-radius: 999px;
      padding: 9px 18px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .category-tab:hover {
      border-color: #93c5fd;
      background: #eff6ff;
    }

    .category-tab.active {
      background: #155eef;
      border-color: #155eef;
      color: #ffffff;
    }

    .category-tab:focus-visible,
    .primary-btn:focus-visible,
    .outline-btn:focus-visible,
    .search-btn:focus-visible,
    .page-btn:focus-visible {
      outline: 2px solid #155eef;
      outline-offset: 2px;
    }

    .filter-card {
      background: #ffffff;
      border: 1px solid #dbeafe;
      border-radius: 16px;
      padding: 16px 20px;
      box-shadow: 0 4px 16px rgba(15, 35, 84, 0.04);
      margin-bottom: 24px;
    }

    .filter-grid {
      display: grid;
      grid-template-columns: minmax(180px, 1fr) minmax(160px, 1fr) minmax(240px, 1.5fr);
      gap: 14px;
      align-items: end;
    }

    .filter-field,
    .search-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .filter-field span,
    .search-field label {
      font-size: 12px;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .filter-field select,
    .search-input-row input {
      height: 40px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 0 12px;
      font-size: 14px;
      color: #0f172a;
      background: #ffffff;
    }

    .search-input-row {
      display: flex;
      gap: 8px;
    }

    .search-input-row input {
      flex: 1;
      min-width: 0;
    }

    .search-btn {
      height: 40px;
      padding: 0 16px;
      border: none;
      border-radius: 10px;
      background: #155eef;
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    .active-filters-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid #f1f5f9;
      font-size: 13px;
      color: #475569;
    }

    .clear-filters-btn {
      border: none;
      background: transparent;
      color: #155eef;
      font-weight: 600;
      cursor: pointer;
    }

    .cards-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }

    .resource-card {
      background: #ffffff;
      border: 1px solid #dbeafe;
      border-radius: 16px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 2px 10px rgba(15, 35, 84, 0.03);
    }

    .card-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }

    .subject-badge {
      background: #eff6ff;
      color: #1d4ed8;
    }

    .medium-badge {
      background: #f1f5f9;
      color: #334155;
    }

    .card-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: #0d2254;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .card-source {
      margin: 0;
      font-size: 13.5px;
      color: #334155;
    }

    .source-label {
      color: #64748b;
      font-weight: 600;
    }

    .meta-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .meta-pill {
      font-size: 12px;
      color: #475569;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 2px 8px;
    }

    .card-desc {
      margin: 0;
      font-size: 13.5px;
      color: #475569;
      line-height: 1.5;
    }

    .card-footer {
      margin-top: auto;
      padding-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .file-meta {
      margin: 0;
      font-size: 12px;
      color: #64748b;
      font-weight: 600;
    }

    .card-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .primary-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 15px;
      border-radius: 10px;
      border: none;
      background: #155eef;
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
    }

    .primary-btn:hover:not(:disabled) {
      background: #1d4ed8;
    }

    .primary-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .outline-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 14px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0d2254;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .outline-btn:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #94a3b8;
    }

    .pdf-dialog {
      position: fixed;
      inset: 0;
      margin: auto;
      width: min(68rem, calc(100% - 24px));
      height: min(54rem, calc(100dvh - 24px));
      max-width: none;
      max-height: none;
      overscroll-behavior: contain;
      box-sizing: border-box;
      padding: 0;
      overflow: hidden;
      border: 1px solid #344a72;
      border-radius: 18px;
      background: #edf2f8;
      color: #0f172a;
      box-shadow: 0 24px 80px rgba(5, 16, 40, 0.4);
    }

    .pdf-dialog[open] { display: grid; grid-template-rows: auto minmax(0, 1fr); }

    .pdf-dialog.pdf-maximized {
      width: 100%;
      height: 100dvh;
      border: 0;
      border-radius: 0;
    }

    .pdf-dialog::backdrop { background: rgba(8, 23, 58, 0.65); }

    .pdf-dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px clamp(12px, 3vw, 24px);
      background: #10234a;
      color: #fff;
    }

    .pdf-heading, .pdf-actions { display: flex; align-items: center; gap: 10px; }
    .pdf-heading { min-width: 0; }
    .pdf-actions { flex-shrink: 0; flex-wrap: wrap; }
    .pdf-format {
      padding: 6px 9px;
      border-radius: 7px;
      background: #263f73;
      color: #e2edff;
      font-size: 12px;
      font-weight: 700;
    }
    .pdf-dialog-header h2 { margin: 0; font-size: 1.05rem; overflow-wrap: anywhere; }
    .pdf-actions button {
      box-sizing: border-box;
      width: 44px;
      height: 44px;
      padding: 0;
      background: #223962;
      border-color: #59729a;
      color: #fff;
    }
    .pdf-actions lucide-icon { display: flex; }
    .pdf-actions button:hover { background: #304b79; border-color: #91b1e0; }
    .pdf-actions button:focus-visible { outline-color: #9dccff; }
    .pdf-actions .pdf-close { background: #fff; border-color: #fff; color: #10234a; }
    .pdf-actions .pdf-close:hover { background: #e6efff; border-color: #e6efff; }
    .pdf-status { align-self: start; margin: 24px; padding: 16px; border-radius: 10px; background: #fff; }

    @media (max-width: 520px) {
      .pdf-dialog-header { flex-wrap: wrap; }
      .pdf-actions { margin-left: auto; }
    }

    .state-panel {
      background: #ffffff;
      border: 1px solid #dbeafe;
      border-radius: 16px;
      padding: 36px 24px;
      text-align: center;
      max-width: 540px;
      margin: 24px auto;
    }

    .state-panel h2 {
      margin: 0 0 8px;
      font-size: 19px;
      color: #0d2254;
    }

    .state-panel p {
      margin: 0 0 18px;
      font-size: 14.5px;
      color: #475569;
    }

    .secondary-action-link {
      display: inline-flex;
      align-items: center;
      padding: 9px 16px;
      border-radius: 10px;
      background: #eff6ff;
      color: #155eef;
      font-weight: 600;
      text-decoration: none;
    }

    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      margin-top: 28px;
    }

    .page-btn {
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0d2254;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .page-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .page-info {
      font-size: 13.5px;
      color: #475569;
      font-weight: 600;
    }

    .skeleton-card {
      min-height: 200px;
    }

    .skeleton-line {
      border-radius: 8px;
      background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
      background-size: 200% 100%;
    }

    .skeleton-line.short { width: 45%; height: 20px; }
    .skeleton-line.title { width: 85%; height: 24px; }
    .skeleton-line.body { width: 100%; height: 48px; }
    .skeleton-line.btn { width: 55%; height: 36px; margin-top: auto; }

    @media (max-width: 1024px) {
      .cards-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .filter-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .search-field {
        grid-column: 1 / -1;
      }
    }

    @media (max-width: 640px) {
      :host {
        padding: 20px 16px 36px;
      }
      .cards-grid,
      .filter-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class ResourcesPageComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly settings = inject(APP_SETTINGS);
  private readonly destroyRef = inject(DestroyRef);
  private pdfRequest?: Subscription;

  readonly categoryTabs = CATEGORY_TABS;
  readonly mediumOptions = MEDIUM_OPTIONS;

  private readonly retryTrigger$ = new BehaviorSubject<void>(undefined);

  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly category = computed<CatalogCategory>(() => {
    const raw = this.queryParams().get('category');
    if (raw === 'SubjectNote' || raw === 'ShortNote') return raw;
    return 'ResourceBook';
  });

  readonly subjectId = computed(() => this.queryParams().get('subjectId') ?? '');
  readonly medium = computed(() => this.queryParams().get('medium') ?? '');
  readonly search = computed(() => this.queryParams().get('search') ?? '');
  readonly page = computed(() => {
    const raw = Number(this.queryParams().get('page') ?? '1');
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  });

  readonly searchDraft = signal(this.route.snapshot.queryParamMap.get('search') ?? '');
  readonly pdfTitle = signal('');
  readonly pdfMaximized = signal(false);
  readonly pdfSizeAction = computed(() => this.pdfMaximized() ? 'Restore size' : 'Maximize');
  readonly pdfBytes = signal<Uint8Array | null>(null);
  readonly pdfError = signal<string | null>(null);

  readonly subjects = toSignal(
    this.http
      .get<CatalogSubjectOption[]>(`${this.settings.apiBaseUrl}/resources/catalog/subjects`)
      .pipe(catchError(() => of([]))),
    { initialValue: [] as CatalogSubjectOption[] },
  );

  private readonly catalogState$: Observable<CatalogLoadState> = combineLatest([
    this.route.queryParamMap,
    this.retryTrigger$,
  ]).pipe(
    switchMap(([params]) => {
      const cat = params.get('category');
      const resolvedCategory: CatalogCategory =
        cat === 'SubjectNote' || cat === 'ShortNote' ? cat : 'ResourceBook';
      const subjectId = params.get('subjectId') ?? '';
      const medium = params.get('medium') ?? '';
      const search = params.get('search') ?? '';
      const rawPage = Number(params.get('page') ?? '1');
      const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

      this.searchDraft.set(search);

      let httpParams = new HttpParams()
        .set('category', resolvedCategory)
        .set('page', String(page))
        .set('pageSize', '12');

      if (subjectId) httpParams = httpParams.set('subjectId', subjectId);
      if (medium) httpParams = httpParams.set('medium', medium);
      if (search.trim()) httpParams = httpParams.set('search', search.trim());

      return this.http
        .get<CatalogResourcePage>(`${this.settings.apiBaseUrl}/resources/catalog`, { params: httpParams })
        .pipe(
          map(
            (res): CatalogLoadState => ({
              status: 'loaded',
              items: res.items ?? [],
              totalCount: res.totalCount ?? 0,
              page: res.page ?? page,
              pageSize: res.pageSize ?? 12,
              errorMessage: null,
            }),
          ),
          startWith<CatalogLoadState>({
            status: 'loading',
            items: [],
            totalCount: 0,
            page,
            pageSize: 12,
            errorMessage: null,
          }),
          catchError(() =>
            of<CatalogLoadState>({
              status: 'error',
              items: [],
              totalCount: 0,
              page,
              pageSize: 12,
              errorMessage: 'Please check your connection and try again.',
            }),
          ),
        );
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly catalogState = toSignal(this.catalogState$, {
    initialValue: {
      status: 'loading',
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 12,
      errorMessage: null,
    } as CatalogLoadState,
  });

  readonly activeCategoryLabel = computed(
    () => this.categoryTabs.find((t) => t.id === this.category())?.label ?? 'Resource Books',
  );

  readonly hasActiveFilters = computed(
    () => Boolean(this.subjectId() || this.medium() || this.search().trim()),
  );

  readonly totalPages = computed(() => {
    const state = this.catalogState();
    return Math.max(1, Math.ceil((state.totalCount || 0) / (state.pageSize || 12)));
  });

  selectCategory(category: CatalogCategory): void {
    this.updateQueryParams({ category, page: 1 });
  }

  setFilter(key: 'subjectId' | 'medium', value: string): void {
    this.updateQueryParams({ [key]: value || null, page: 1 });
  }

  applySearch(): void {
    this.updateQueryParams({ search: this.searchDraft().trim() || null, page: 1 });
  }

  clearFilters(): void {
    this.searchDraft.set('');
    this.updateQueryParams({ subjectId: null, medium: null, search: null, page: 1 });
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.updateQueryParams({ page: nextPage });
  }

  retry(): void {
    this.retryTrigger$.next();
  }

  openPdf(item: StudentCatalogResource, dialog: HTMLDialogElement): void {
    this.closePdf();
    this.pdfTitle.set(item.title);
    dialog.showModal();
    this.pdfRequest = this.http
      .get(`${this.settings.apiBaseUrl}/resources/catalog/${item.id}/view`, { responseType: 'arraybuffer' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (bytes) => this.pdfBytes.set(new Uint8Array(bytes)),
        error: () => {
          this.pdfError.set('The server couldn’t open this PDF. Close the reader and try again.');
        },
      });
  }

  closePdf(): void {
    this.pdfRequest?.unsubscribe();
    this.pdfRequest = undefined;
    this.pdfMaximized.set(false);
    this.pdfBytes.set(null);
    this.pdfError.set(null);
  }

  formatFileSize(bytes?: number | null): string {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private updateQueryParams(patch: Record<string, string | number | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: patch,
      queryParamsHandling: 'merge',
    });
  }
}
