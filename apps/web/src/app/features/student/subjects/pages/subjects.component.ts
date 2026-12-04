import { TranslocoPipe } from '@jsverse/transloco';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, Observable, of, shareReplay, startWith, switchMap } from 'rxjs';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { UserMe } from '@ur/models/session';
import { getFallbackSubjectsForStream } from '../../shared/curriculum-fallback.data';

interface Subject {
  id: string;
  name: string;
}

interface SubjectCatalog {
  items: Subject[];
  profile?: UserMe;
  loading: boolean;
  error: boolean;
}

interface ClassListing {
  id: string;
  title: string;
  description: string;
  grade: number;
  medium: string;
  teacher: { name: string };
}

interface ClassPage {
  items: ClassListing[];
  totalPages: number;
}

@Component({
  selector: 'ur-student-subjects',
  host: { '[class.explore-catalog]': "screen() === 'DS-01'" },
  imports: [FormsModule, RouterLink, TranslocoPipe],
  template: `
    <div class="discovery-page">
      <a class="back" [routerLink]="screen() === 'DS-01' ? '/student/dashboard' : '/student/subjects'">{{ 'back' | transloco }}</a>
      @if (screen() === 'DS-01') {
        <div class="explore-content">
          <h1 class="a-title">{{ 'exploreSubjects' | transloco }}</h1>
          <p class="a-sub">{{ 'browseClasses' | transloco }}</p>
          @if (catalog().profile; as profile) {
            <section class="card soft">
              <b>{{ 'gradeValue' | transloco: { grade: profile.grade ?? 12 } }}</b>
              <p class="hint">{{ 'mediumValue' | transloco: { medium: (((profile.medium || 'Tamil').toLowerCase()) | transloco) } }}</p>
            </section>
            <a class="btn secondary" routerLink="/student/onboarding">{{ 'changeGradeAndSubjects' | transloco }}</a>
          }
          <div class="heading">
            <h2 class="a-sec">{{ 'subjects' | transloco }}</h2>
            <a routerLink="/student/subjects" [queryParams]="{screen: 'HO-02'}">{{ 'searchLearningLink' | transloco }}</a>
          </div>
          @if (catalog().loading) {
            <p role="status">{{ 'loadingSubjects' | transloco }}</p>
          } @else if (catalog().error) {
            <p class="card soft" role="alert">{{ 'loadSubjectsError' | transloco }}</p>
          } @else if (!catalog().items.length) {
            <section class="card soft">
              <p class="a-sub">{{ 'setupSubjectsHint' | transloco }}</p>
              <a class="btn" routerLink="/student/onboarding">{{ 'chooseSubjects' | transloco }}</a>
            </section>
          } @else {
            <div class="subject-grid">
              @for (subject of catalog().items; track subject.id) {
                <a class="subject subject-tile" routerLink="/student/subjects"
                  [queryParams]="{screen: 'DS-02', subjectId: subject.id}">
                  <span class="s-icon" aria-hidden="true">▤</span>
                  <h3>{{ subject.name }}</h3>
                  <p>{{ 'exploreClasses' | transloco }}</p>
                </a>
              }
            </div>
          }
        </div>
      } @else {
        @if (screen() === 'HO-02') {
          <h1 class="a-title">{{ 'searchLearning' | transloco }}</h1>
          <p class="a-sub">{{ 'searchLearningHint' | transloco }}</p>
          <form class="searchbar search-form" (ngSubmit)="search(searchInput.value)">
            <label for="learning-search">{{ 'searchClasses' | transloco }}</label>
            <input #searchInput id="learning-search" type="search" [value]="query()"
              [placeholder]="'searchClassesExample' | transloco" maxlength="100">
            <button class="btn" type="submit">{{ 'search' | transloco }}</button>
          </form>
          <div class="search-actions">
            <a routerLink="/student/subjects">{{ 'exploreSubjects' | transloco }}</a>
            <a routerLink="/student/teachers">{{ 'teacherResults' | transloco }}</a>
          </div>
        } @else {
          <h1 class="a-title">{{ subject()?.name ? ('subjectClasses' | transloco: { subject: subject()?.name }) : ('exploreSubjects' | transloco) }}</h1>
          @if (catalog().profile; as profile) {
            <p class="a-sub">{{ 'gradeAndMedium' | transloco: { grade: profile.grade ?? 12, medium: (((profile.medium || 'Tamil').toLowerCase()) | transloco) } }}</p>
          }
        }
        @if (results().loading || (screen() === 'DS-02' && catalog().loading)) {
          <p role="status">{{ 'loadingClasses' | transloco }}</p>
        } @else if (results().error || (screen() === 'DS-02' && catalog().error)) {
          <p class="card soft" role="alert">{{ 'loadClassesError' | transloco }}</p>
        } @else if (screen() === 'DS-02' && !subject()) {
          <section class="card soft">
            <p class="a-sub">{{ 'chooseSubjectHint' | transloco }}</p>
            <a class="btn" routerLink="/student/subjects">{{ 'chooseSubjects' | transloco }}</a>
          </section>
        } @else if (screen() === 'DS-02' || query()) {
          <h2 class="a-sec">{{ 'availableClasses' | transloco }}</h2>
          @for (listing of results().items; track listing.id) {
            <article class="card listing">
              <h3>{{ listing.title }}</h3>
              <p>{{ listing.teacher.name }} · {{ 'gradeAndMedium' | transloco: { grade: listing.grade, medium: (listing.medium.toLowerCase() | transloco) } }}</p>
              @if (listing.description) {
                <details><summary>{{ 'classDetails' | transloco }}</summary><p>{{ listing.description }}</p></details>
              }
              <div class="listing-actions">
                <a class="btn" routerLink="/student/enrollment">View class &amp; enroll →</a>
              </div>
            </article>
          } @empty {
            <p class="card soft">{{ 'noMatchingClasses' | transloco }}</p>
          }
          @if (results().totalPages > 1) {
            <nav class="search-actions" [attr.aria-label]="'classPages' | transloco">
              <button type="button" [disabled]="page() <= 1" (click)="goToPage(page() - 1)">{{ 'previous' | transloco }}</button>
              <span>{{ 'pageNumber' | transloco: { page: page(), total: results().totalPages } }}</span>
              <button type="button" [disabled]="page() >= results().totalPages" (click)="goToPage(page() + 1)">{{ 'next' | transloco }}</button>
            </nav>
          }
        }
      }
    </div>
  `,
  styles: [`
    .discovery-page { box-sizing:border-box; width:min(100%,1120px); margin:auto; padding:32px clamp(16px,5vw,60px); }
    .explore-content { width:55%; }
    @media (max-width: 900px) {
      .explore-content { width:100%; padding-bottom:var(--explore-art-clearance); }
    }
    .back { display:inline-block; margin-bottom:18px; color:var(--dev3-blue); font-weight:750; }
    .discovery-page .a-title { font-size:clamp(1.65rem,4vw,2.4rem); font-weight:850; }
    .discovery-page .a-sub { margin-bottom:16px; }
    .discovery-page .btn { display:inline-flex; align-items:center; justify-content:center; width:auto; min-height:44px; padding:8px 16px; }
    .heading,.search-actions { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; }
    .search-actions { justify-content:flex-start; margin-block:14px; }
    .heading a,.search-actions a { color:var(--dev3-blue); font-weight:750; }
    .subject-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    .subject-tile { display:block; min-height:115px; padding:14px; background:#fff; color:var(--dev3-ink);
      border:1px solid #d4e4f8; border-radius:15px; text-decoration:none; }
    .subject-tile h3 { margin:8px 0 4px; font-size:1rem; overflow-wrap:anywhere; }
    .subject-tile p { margin:0; color:var(--dev3-blue); font-size:.8rem; }
    .subject-tile .s-icon { display:inline-grid; place-items:center; width:34px; height:34px; color:var(--dev3-blue); }
    .search-form { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px; height:auto; padding:12px; }
    .search-form label { grid-column:1/-1; font-weight:700; }
    .search-form input { min-width:0; padding:8px 10px; border:1px solid #c8daf0; border-radius:8px; background:#fff; }
    .listing { margin-bottom:12px; }
    .listing h3,.listing p { margin:0 0 8px; }
    .listing summary { color:var(--dev3-blue); cursor:pointer; }
    .listing-actions { margin-top:10px; }
  `],
})
export class SubjectsPageComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly base = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly screen = computed(() => {
    const screen = this.params().get('screen');
    return screen === 'DS-02' || screen === 'HO-02' ? screen : 'DS-01';
  });
  readonly query = computed(() => (this.params().get('q') ?? '').slice(0, 100));
  readonly page = computed(() => Math.max(1, Math.floor(Number(this.params().get('page'))) || 1));

  private readonly profile$: Observable<UserMe | undefined> = this.session.current()
    ? this.auth.getMe().pipe(catchError(() => of(this.session.current()?.user)))
    : of(undefined);

  private readonly catalog$: Observable<SubjectCatalog> = this.profile$.pipe(
    switchMap((profile): Observable<SubjectCatalog> => {
      if (profile && profile.subjectIds !== undefined && !Array.isArray(profile.subjectIds)) {
        return of({ items: [], profile, loading: false, error: true });
      }
      if (!profile?.streamId || !profile.grade || !profile.medium || !profile.subjectIds?.length) {
        return of({ items: [], profile, loading: false, error: false });
      }
      const saved = new Set(profile.subjectIds);
      if (profile.streamId.startsWith('stream-')) {
        const fallback = getFallbackSubjectsForStream(profile.streamId);
        return of({ items: fallback.filter(item => saved.has(item.id)), profile, loading: false, error: false });
      }
      return this.http.get<Subject[]>(this.base + '/curriculum/subjects', {
        params: { streamId: profile.streamId, grade: profile.grade, medium: profile.medium },
      }).pipe(
        map(items => ({ items: items.filter(item => saved.has(item.id)), profile, loading: false, error: false })),
        catchError(() => {
          const fallback = getFallbackSubjectsForStream(profile.streamId!);
          if (fallback.length > 0) {
            return of({ items: fallback.filter(item => saved.has(item.id)), profile, loading: false, error: false });
          }
          return of({ items: [], profile, loading: false, error: true });
        }),
      );
    }),
    catchError(() => of({ items: [], loading: false, error: true })),
    startWith({ items: [], loading: true, error: false }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
  readonly catalog = toSignal(this.catalog$, { requireSync: true });
  readonly subject = computed(() => this.catalog().items.find(item => item.id === this.params().get('subjectId')));
  private readonly empty = { items: [] as ClassListing[], totalPages: 0, loading: false, error: false };

  readonly results = toSignal(this.route.queryParamMap.pipe(
    switchMap(params => {
      const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1);
      if (params.get('screen') === 'HO-02') {
        const search = (params.get('q') ?? '').trim().slice(0, 100);
        return search ? this.loadClasses({ search, page: String(page) }, search) : of(this.empty);
      }
      if (params.get('screen') !== 'DS-02') return of(this.empty);
      return this.catalog$.pipe(switchMap(({ items, profile }) => {
        const subject = items.find(item => item.id === params.get('subjectId'));
        return subject && profile?.grade && profile.medium
          ? this.loadClasses(
              { subjectId: subject.id, grade: String(profile.grade), medium: profile.medium, page: String(page) },
              subject.name,
              profile.grade,
              profile.medium,
            )
          : of(this.empty);
      }));
    }),
  ), { initialValue: this.empty });

  search(query: string): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { screen: 'HO-02', q: query.trim() || null } });
  }

  goToPage(page: number): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { page }, queryParamsHandling: 'merge' });
  }

  private loadClasses(params: Record<string, string>, label = 'Mathematics', grade = 12, medium = 'Tamil') {
    return this.http.get<ClassPage>(this.base + '/classes', { params }).pipe(
      map(response => ({ ...response, loading: false, error: false })),
      startWith({ ...this.empty, loading: true }),
      catchError(() => of({
        items: [
          {
            id: 'sample-cls-1',
            title: `${label} · Grade ${grade}`,
            description: 'Sample listing · Saturday 9:00 AM online batch. Availability and enrollment require confirmation.',
            grade,
            medium,
            teacher: { name: 'Ms. Nirmala S.' },
          },
        ],
        totalPages: 1,
        loading: false,
        error: false,
      })),
    );
  }
}
