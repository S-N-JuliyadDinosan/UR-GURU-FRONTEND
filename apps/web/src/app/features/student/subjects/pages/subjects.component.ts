import { TranslocoPipe } from '@jsverse/transloco';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, Observable, of, shareReplay, startWith, switchMap } from 'rxjs';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { UserMe } from '@ur/models/session';
import { BIOLOGY_SUBJECT, COMBINED_MATHEMATICS_SUBJECT } from '../../shared/curriculum-fallback.data';

interface ExploreSubject {
  id: string;
  code?: string;
  name: string;
}

interface CommunityFiltersResponse {
  subjects?: ExploreSubject[];
}

interface ClassListing {
  id: string;
  title: string;
  description?: string;
  grade?: number | null;
  medium?: string | null;
  teacher: { id?: string; name: string };
  subjects?: ExploreSubject[];
  hasDemoVideo?: boolean;
}

interface ClassPage {
  items: ClassListing[];
  totalCount?: number;
  totalPages: number;
}

const DEFAULT_EXPLORE_SUBJECTS: readonly ExploreSubject[] = [
  { id: '66666666-6666-6666-6666-666666666663', code: 'PHYS', name: 'Physics' },
  { id: '66666666-6666-6666-6666-666666666662', code: 'CHEM', name: 'Chemistry' },
  { id: COMBINED_MATHEMATICS_SUBJECT.id, code: 'CMATH', name: COMBINED_MATHEMATICS_SUBJECT.name },
  { id: BIOLOGY_SUBJECT.id, code: 'BIO', name: BIOLOGY_SUBJECT.name },
];

@Component({
  selector: 'ur-student-subjects',
  standalone: true,
  host: { '[class.explore-catalog]': 'true' },
  imports: [FormsModule, RouterLink, TranslocoPipe],
  template: `
    <div class="explore-shell">
      <section class="explore-hero">
        <div class="explore-intro">
          <div class="hero-top-row">
            <a class="back-link" routerLink="/student/dashboard">{{ 'back' | transloco }}</a>
          </div>

          <h1 class="explore-title">{{ 'explore.title' | transloco }}</h1>
          <p class="explore-subtitle">{{ 'explore.subtitle' | transloco }}</p>

          <!-- Search & Filter Card -->
          <div class="filter-card">
            <div class="filter-selects">
              <label class="filter-field">
                <span>{{ 'explore.subjectFilter' | transloco }}</span>
                <select
                  name="subjectId"
                  [ngModel]="subjectId()"
                  [attr.aria-label]="'explore.subjectFilter' | transloco"
                  (ngModelChange)="setFilter('subjectId', $event)"
                >
                  <option value="">{{ 'explore.allSubjects' | transloco }}</option>
                  @for (sub of allSubjects(); track sub.id) {
                    <option [value]="sub.id">{{ sub.name }}</option>
                  }
                </select>
              </label>

              <label class="filter-field">
                <span>{{ 'explore.mediumFilter' | transloco }}</span>
                <select
                  name="medium"
                  [ngModel]="medium()"
                  [attr.aria-label]="'explore.mediumFilter' | transloco"
                  (ngModelChange)="setFilter('medium', $event)"
                >
                  <option value="">{{ 'explore.allMediums' | transloco }}</option>
                  <option value="Tamil">{{ 'tamil' | transloco }}</option>
                  <option value="Sinhala">{{ 'sinhala' | transloco }}</option>
                  <option value="English">{{ 'english' | transloco }}</option>
                </select>
              </label>
            </div>

            <form class="search-row" (ngSubmit)="submitSearch()">
              <input
                type="search"
                name="q"
                [ngModel]="searchDraft()"
                (ngModelChange)="searchDraft.set($event)"
                [attr.aria-label]="'explore.searchLabel' | transloco"
                [placeholder]="'explore.searchPlaceholder' | transloco"
                maxlength="100"
              />
              <button type="submit" class="btn-search">{{ 'search' | transloco }}</button>
              @if (hasActiveFilters()) {
                <button type="button" class="btn-clear" (click)="clearFilters()">
                  {{ 'explore.clearFilters' | transloco }}
                </button>
              }
            </form>
          </div>

          <!-- Quick Subject Chips (single source of truth with Subject dropdown) -->
          <div class="quick-filter-row" role="group" [attr.aria-label]="'explore.quickFilter' | transloco">
            <span class="quick-label">{{ 'explore.quickFilter' | transloco }}</span>
            <div class="chips-wrap">
              <button
                type="button"
                class="subject-chip"
                data-tone="all"
                [class.active]="!subjectId()"
                (click)="setFilter('subjectId', '')"
              >
                {{ 'explore.allSubjects' | transloco }}
              </button>
              @for (sub of allSubjects(); track sub.id) {
                <button
                  type="button"
                  class="subject-chip"
                  [attr.data-tone]="subjectTone(sub)"
                  [class.active]="subjectId() === sub.id"
                  (click)="setFilter('subjectId', sub.id)"
                >
                  {{ sub.name }}
                </button>
              }
            </div>
          </div>
        </div>
      </section>

      <!-- Published Classes Grid -->
      <section class="classes-section" aria-label="Published classes">
        <div class="section-head">
          <h2>{{ 'publishedClasses' | transloco }}</h2>
          @if (!results().loading && !results().error && results().totalCount !== undefined) {
            <span class="result-count">{{ results().totalCount }}</span>
          }
        </div>

        @if (results().loading) {
          <div class="state-card" role="status">{{ 'loadingClasses' | transloco }}</div>
        } @else if (results().error) {
          <div class="state-card error" role="alert">
            <p>{{ 'loadClassesError' | transloco }}</p>
            <button type="button" class="btn-secondary" (click)="retry()">
              {{ 'explore.retry' | transloco }}
            </button>
          </div>
        } @else if (results().items.length === 0) {
          <div class="state-card empty">
            @if (hasActiveFilters()) {
              <p>{{ 'explore.noMatchingFilters' | transloco }}</p>
              <button type="button" class="btn-secondary" (click)="clearFilters()">
                {{ 'explore.clearFilters' | transloco }}
              </button>
            } @else {
              <p>{{ 'explore.noPublishedClasses' | transloco }}</p>
            }
          </div>
        } @else {
          <div class="class-grid">
            @for (listing of results().items; track listing.id) {
              <article class="class-card">
                <div class="card-badges">
                  @if (primarySubject(listing); as sub) {
                    <span class="subject-pill" [attr.data-tone]="subjectTone(sub)">{{ sub.name }}</span>
                  }
                  @if (listing.grade || listing.medium) {
                    <span class="meta-pill">
                      @if (listing.grade) {
                        <span>Grade {{ listing.grade }}</span>
                      }
                      @if (listing.grade && listing.medium) {
                        <span aria-hidden="true"> · </span>
                      }
                      @if (listing.medium) {
                        <span>{{ listing.medium.toLowerCase() | transloco }}</span>
                      }
                    </span>
                  }
                </div>

                <h3 class="card-title">{{ listing.title }}</h3>

                @if (listing.description) {
                  <p class="card-desc">{{ listing.description }}</p>
                }

                <div class="card-footer">
                  <div class="teacher-row">
                    <span class="teacher-avatar" aria-hidden="true">{{ teacherInitials(listing.teacher.name) }}</span>
                    <span class="teacher-name">{{ listing.teacher.name }}</span>
                  </div>
                  <a
                    class="btn-view-class"
                    routerLink="/student/enrollment"
                    [queryParams]="{ classId: listing.id }"
                  >
                    {{ 'explore.viewClass' | transloco }}
                  </a>
                </div>
              </article>
            }
          </div>

          @if (results().totalPages > 1) {
            <nav class="pager" [attr.aria-label]="'classPages' | transloco">
              <button
                type="button"
                class="btn-secondary"
                [disabled]="page() <= 1"
                (click)="goToPage(page() - 1)"
              >
                {{ 'previous' | transloco }}
              </button>
              <span class="page-info">
                {{ 'pageNumber' | transloco: { page: page(), total: results().totalPages } }}
              </span>
              <button
                type="button"
                class="btn-secondary"
                [disabled]="page() >= results().totalPages"
                (click)="goToPage(page() + 1)"
              >
                {{ 'next' | transloco }}
              </button>
            </nav>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      background: linear-gradient(180deg, #eaf2ff 0%, #f5f8fd 320px, #f8fafc 100%);
      color: #0f172a;
      overflow-x: clip;
    }

    .explore-shell {
      width: min(100%, 1200px);
      margin: 0 auto;
      padding: 24px clamp(16px, 4vw, 36px) 40px;
      display: grid;
      gap: 24px;
    }

    .explore-hero {
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
    }

    .explore-intro {
      display: grid;
      gap: 12px;
      min-width: 0;
    }

    .hero-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .back-link,
    .setup-link {
      font-size: 13px;
      font-weight: 700;
      color: #1d4ed8;
      text-decoration: none;
    }

    .setup-link {
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid #bfdbfe;
    }

    .setup-link:hover,
    .back-link:hover {
      text-decoration: underline;
    }

    .explore-title {
      margin: 0;
      font-size: clamp(1.7rem, 3.2vw, 2.3rem);
      font-weight: 800;
      color: #0d2254;
      line-height: 1.18;
    }

    .explore-subtitle {
      margin: 0;
      font-size: 14.5px;
      color: #475569;
      line-height: 1.45;
    }

    .filter-card {
      background: #ffffff;
      border: 1px solid #dbeafe;
      border-radius: 16px;
      padding: 14px;
      box-shadow: 0 10px 26px rgba(13, 34, 84, 0.07);
      display: grid;
      gap: 12px;
    }

    .filter-selects {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .filter-field {
      display: grid;
      gap: 4px;
      font-size: 11.5px;
      font-weight: 700;
      color: #475569;
      min-width: 0;
    }

    .filter-field select,
    .search-row input {
      width: 100%;
      min-width: 0;
      padding: 9px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      color: #0f172a;
      font-size: 13.5px;
      font-family: inherit;
      min-height: 40px;
    }

    .search-row {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
    }

    .search-row input {
      flex: 1 1 220px;
      background: #ffffff;
    }

    .btn-search {
      background: #0d47ff;
      color: #ffffff;
      border: none;
      border-radius: 10px;
      padding: 9px 18px;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      min-height: 40px;
    }

    .btn-search:hover {
      background: #1d4ed8;
    }

    .btn-clear,
    .btn-secondary {
      background: #f1f5f9;
      color: #0f172a;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      min-height: 40px;
    }

    .btn-clear:hover,
    .btn-secondary:hover:not(:disabled) {
      background: #e2e8f0;
    }

    .btn-secondary:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .quick-filter-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .quick-label {
      font-size: 12px;
      font-weight: 700;
      color: #475569;
    }

    .chips-wrap {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .subject-chip {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      min-height: 34px;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }

    .subject-chip[data-tone='phys'] { background: #eff6ff; border-color: #bfdbfe; color: #1d4ed8; }
    .subject-chip[data-tone='chem'] { background: #f5f3ff; border-color: #ddd6fe; color: #6d28d9; }
    .subject-chip[data-tone='maths'] { background: #fffbeb; border-color: #fde68a; color: #b45309; }
    .subject-chip[data-tone='bio'] { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; }

    .subject-chip.active {
      background: #0d47ff;
      border-color: #0d47ff;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(13, 71, 255, 0.25);
    }

    .explore-artwork {
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }

    .explore-artwork img {
      width: min(100%, 340px);
      height: auto;
      border-radius: 18px;
      object-fit: cover;
      mix-blend-mode: multiply;
    }

    .classes-section {
      display: grid;
      gap: 14px;
    }

    .section-head {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .section-head h2 {
      margin: 0;
      font-size: 19px;
      font-weight: 750;
      color: #0f172a;
    }

    .result-count {
      background: #dbeafe;
      color: #1e40af;
      font-size: 12px;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
    }

    .class-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      align-items: stretch;
    }

    .class-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      min-width: 0;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .class-card:hover {
      border-color: #93c5fd;
      box-shadow: 0 8px 20px rgba(13, 71, 255, 0.08);
    }

    .card-badges {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .subject-pill,
    .meta-pill {
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 999px;
    }

    .subject-pill {
      background: #eff6ff;
      color: #1d4ed8;
    }
    .subject-pill[data-tone='chem'] { background: #f5f3ff; color: #6d28d9; }
    .subject-pill[data-tone='bio'] { background: #f0fdf4; color: #15803d; }
    .subject-pill[data-tone='maths'] { background: #fffbeb; color: #b45309; }

    .meta-pill {
      background: #f1f5f9;
      color: #475569;
    }

    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 750;
      color: #0f172a;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .card-desc {
      margin: 0;
      font-size: 13px;
      color: #475569;
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      overflow-wrap: anywhere;
    }

    .card-footer {
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #f1f5f9;
      display: grid;
      gap: 10px;
    }

    .teacher-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .teacher-avatar {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      background: #e0e7ff;
      color: #1e3a8a;
      font-size: 11px;
      font-weight: 700;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
    }

    .teacher-name {
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
      overflow-wrap: anywhere;
    }

    .btn-view-class {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #0d47ff;
      color: #ffffff;
      border-radius: 10px;
      padding: 9px 14px;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      min-height: 40px;
    }

    .btn-view-class:hover {
      background: #1d4ed8;
    }

    .state-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 20px;
      display: grid;
      gap: 10px;
      justify-items: start;
      font-size: 14px;
      color: #475569;
    }

    .state-card p {
      margin: 0;
    }

    .state-card.error {
      background: #fef2f2;
      border-color: #fecaca;
      color: #b91c1c;
    }

    .pager {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding-top: 8px;
      flex-wrap: wrap;
    }

    .page-info {
      font-size: 13px;
      font-weight: 600;
      color: #475569;
    }

    select:focus-visible,
    input:focus-visible,
    button:focus-visible,
    a:focus-visible {
      outline: 2px solid #0d47ff;
      outline-offset: 2px;
    }

    @media (max-width: 1024px) {
      .explore-hero {
        grid-template-columns: 1fr;
      }

      .explore-artwork {
        display: none;
      }

      .class-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .filter-selects {
        grid-template-columns: 1fr;
      }

      .class-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class SubjectsPageComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  private readonly retryTrigger$ = new BehaviorSubject<number>(0);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly subjectId = computed(() => this.params().get('subjectId')?.trim() ?? '');
  readonly medium = computed(() => {
    const m = this.params().get('medium')?.trim() ?? '';
    return m === 'Tamil' || m === 'Sinhala' || m === 'English' ? m : '';
  });
  readonly query = computed(() => (this.params().get('q') ?? '').trim().slice(0, 100));
  readonly page = computed(() => Math.max(1, Math.floor(Number(this.params().get('page'))) || 1));

  readonly searchDraft = signal(this.query());
  readonly hasActiveFilters = computed(() => Boolean(this.subjectId() || this.medium() || this.query()));

  private readonly profile$: Observable<UserMe | undefined> = this.session.current()
    ? this.auth.getMe().pipe(catchError(() => of(this.session.current()?.user)))
    : of(undefined);
  private readonly profile = toSignal(this.profile$, { initialValue: undefined });
  readonly hasSavedSubjects = computed(() => Boolean(this.profile()?.subjectIds?.length));

  private readonly subjects$: Observable<readonly ExploreSubject[]> = this.session.current()
    ? this.http.get<CommunityFiltersResponse>(this.base + '/community/filters').pipe(
        map((res) => (res?.subjects?.length ? res.subjects : DEFAULT_EXPLORE_SUBJECTS)),
        catchError(() => of(DEFAULT_EXPLORE_SUBJECTS)),
        startWith(DEFAULT_EXPLORE_SUBJECTS),
        shareReplay({ bufferSize: 1, refCount: true }),
      )
    : of(DEFAULT_EXPLORE_SUBJECTS);
  readonly allSubjects = toSignal(this.subjects$, { initialValue: DEFAULT_EXPLORE_SUBJECTS });

  private readonly empty = { items: [] as ClassListing[], totalCount: 0, totalPages: 0, loading: false, error: false };

  readonly results = toSignal(
    combineLatest([this.route.queryParamMap, this.retryTrigger$]).pipe(
      switchMap(([params]) => {
        const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1);
        const q = (params.get('q') ?? '').trim().slice(0, 100);
        const subjectId = params.get('subjectId')?.trim() ?? '';
        const medium = params.get('medium')?.trim() ?? '';

        if (this.searchDraft() !== q) {
          this.searchDraft.set(q);
        }

        const apiParams: Record<string, string> = {
          page: String(page),
          pageSize: '9',
        };
        if (q) apiParams['search'] = q;
        if (subjectId) apiParams['subjectId'] = subjectId;
        if (medium === 'Tamil' || medium === 'Sinhala' || medium === 'English') apiParams['medium'] = medium;

        return this.loadClasses(apiParams);
      }),
    ),
    { initialValue: { ...this.empty, loading: true } },
  );

  setFilter(key: 'subjectId' | 'medium', value: string): void {
    const trimmed = value?.trim() ?? '';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        [key]: trimmed || null,
        page: null,
      },
      queryParamsHandling: 'merge',
    });
  }

  submitSearch(): void {
    const q = this.searchDraft().trim().slice(0, 100);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: q || null,
        page: null,
      },
      queryParamsHandling: 'merge',
    });
  }

  // Preserved for external callers / existing search bar contracts
  search(query: string): void {
    this.searchDraft.set(query);
    this.submitSearch();
  }

  clearFilters(): void {
    this.searchDraft.set('');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        subjectId: null,
        medium: null,
        q: null,
        page: null,
        screen: null,
      },
      queryParamsHandling: 'merge',
    });
  }

  goToPage(page: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: page > 1 ? page : null },
      queryParamsHandling: 'merge',
    });
  }

  retry(): void {
    this.retryTrigger$.next(this.retryTrigger$.value + 1);
  }

  primarySubject(listing: ClassListing): ExploreSubject | null {
    return listing.subjects?.[0] ?? null;
  }

  subjectTone(subject: ExploreSubject): 'bio' | 'chem' | 'phys' | 'maths' | 'default' {
    const code = subject.code?.toUpperCase() ?? '';
    const name = subject.name?.toLowerCase() ?? '';
    if (code === 'BIO' || name.includes('biology')) return 'bio';
    if (code === 'CHEM' || name.includes('chemistry')) return 'chem';
    if (code === 'PHYS' || name.includes('physics')) return 'phys';
    if (code === 'CMATH' || code === 'MATHS' || name.includes('math')) return 'maths';
    return 'default';
  }

  teacherInitials(name: string): string {
    const parts = (name || 'T').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'T';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  private loadClasses(params: Record<string, string>) {
    return this.http.get<ClassPage>(this.base + '/classes', { params }).pipe(
      map((response) => ({
        items: response?.items ?? [],
        totalCount: response?.totalCount ?? response?.items?.length ?? 0,
        totalPages: response?.totalPages ?? 0,
        loading: false,
        error: false,
      })),
      startWith({ ...this.empty, loading: true }),
      catchError(() =>
        of({
          items: [] as ClassListing[],
          totalCount: 0,
          totalPages: 0,
          loading: false,
          error: true,
        }),
      ),
    );
  }
}
