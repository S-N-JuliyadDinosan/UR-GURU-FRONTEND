import { Component, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiClient } from '@ur/api/http/api-client.service';
import { Subscription, from, map, mergeMap, of, switchMap, toArray } from 'rxjs';

interface PublicClass {
  id: string;
  title: string;
  description: string;
  grade: number;
  medium: string;
  teacher: { name: string; headline: string; bio: string };
  subjects: { name: string }[];
  hasDemoVideo: boolean;
}

interface PublicBatch {
  id: string;
  batchName: string;
  availableSeats: number;
  schedules: { dayOfWeek: string; startTime: string; endTime: string; timeZoneId: string }[];
}

interface DiscoveryFilters {
  search: string;
  subject: string;
  medium: string;
  grade: string;
  slot: string;
  maxFee: number | null;
  demoOnly: boolean;
  sort: 'recent' | 'title';
}

const defaultFilters: DiscoveryFilters = {
  search: '', subject: '', medium: '', grade: '', slot: '', maxFee: null, demoOnly: false, sort: 'recent',
};

@Component({
  selector: 'ur-teacher-discovery',
  imports: [FormsModule, RouterLink],
  template: `
    @if (view() === 'filters') {
      <section class="discovery">
        <h2>Filter &amp; sort</h2>
        <p>Refine the published A/L classes you see.</p>
        <form #form="ngForm" (ngSubmit)="form.valid && apply()" class="surface filters">
          <label>Teacher or class name <input name="search" [(ngModel)]="draft.search" maxlength="100"></label>
          <label>Subject <input name="subject" [(ngModel)]="draft.subject" placeholder="e.g. Combined Mathematics" maxlength="100"></label>
          <label>Teaching medium
            <select name="medium" [(ngModel)]="draft.medium">
              <option value="">Any medium</option><option>Tamil</option><option>Sinhala</option><option>English</option>
            </select>
          </label>
          <label>Grade
            <select name="grade" [(ngModel)]="draft.grade">
              <option value="">All A/L grades</option><option value="12">Grade 12</option><option value="13">Grade 13</option>
            </select>
          </label>
          <label>Available time slot
            <select name="slot" [(ngModel)]="draft.slot">
              <option value="">Any time</option><option value="morning">Before noon</option>
              <option value="afternoon">Noon to 5 PM</option><option value="evening">5 PM or later</option>
            </select>
          </label>
          <label>Maximum published batch fee (LKR)
            <input name="fee" type="number" min="0" step="0.01" [(ngModel)]="draft.maxFee" placeholder="Any price">
          </label>
          <label>Sort results on this page
            <select name="sort" [(ngModel)]="draft.sort">
              <option value="recent">Newest published first</option><option value="title">Class title A–Z</option>
            </select>
          </label>
          <label class="checkbox"><input type="checkbox" name="demoOnly" [(ngModel)]="draft.demoOnly"> Approved demo available</label>
          <div class="actions">
            <button class="btn secondary" type="button" (click)="reset()">Reset filters</button>
            <button class="btn" type="submit" [disabled]="form.invalid">Apply filters</button>
          </div>
        </form>
      </section>
    } @else if (view() === 'results') {
      <section class="discovery">
        <h2>Find your teacher</h2>
        <p>Published A/L classes from approved teachers.</p>
        <form class="actions search" (ngSubmit)="searchResults()">
          <label>Teacher or class name <input name="search" [(ngModel)]="draft.search" maxlength="100"></label>
          <button class="btn secondary" type="submit">Search</button>
        </form>
        @if (loading()) {
          <p class="surface" role="status">Loading published classes…</p>
        } @else if (failed()) {
          <div class="surface" role="alert">Unable to load classes. <button class="btn secondary" type="button" (click)="loadPage(page())">Retry</button></div>
        } @else {
          @for (item of results(); track item.id) {
            <details class="surface result">
              <summary><strong>{{ item.title }}</strong><span>{{ item.teacher.name }} · Grade {{ item.grade }} · {{ item.medium }}</span></summary>
              @if (item.teacher.headline) { <p>{{ item.teacher.headline }}</p> }
              @if (item.teacher.bio) { <p>{{ item.teacher.bio }}</p> }
              <p>{{ item.description }}</p>
              <p>{{ item.hasDemoVideo ? 'Approved demo available' : 'No approved demo listed' }}</p>
              <div class="actions" style="margin-top: 10px;">
                <a class="btn" routerLink="/student/enrollment" [queryParams]="{ classId: item.id }">View batches &amp; enroll →</a>
                @if (item.hasDemoVideo) {
                  <a class="btn secondary" routerLink="/student/demo-videos" [queryParams]="{ classId: item.id }">Watch demo</a>
                }
              </div>
            </details>
          } @empty {
            <p class="surface" role="status">No matching classes on this page.</p>
          }
          @if (totalPages() > 1) {
            <div class="actions">
              <button class="btn secondary" type="button" [disabled]="page() <= 1" (click)="loadPage(page() - 1)">Previous</button>
              <span>Page {{ page() }} of {{ totalPages() }}</span>
              <button class="btn secondary" type="button" [disabled]="page() >= totalPages()" (click)="loadPage(page() + 1)">Next</button>
            </div>
          }
        }
      </section>
    }
  `,
  styles: [`
    .discovery { max-width: 1084px; margin: 0 auto; padding: 24px clamp(16px, 4vw, 48px) 48px; color: #0b1b45; }
    h2 { margin: 0 0 8px; font-size: clamp(1.5rem, 3vw, 2rem); }
    p { color: #465b83; }
    .surface { padding: 20px; border: 1px solid #cfdef4; border-radius: 16px; background: #fffffff5; }
    .filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    label { display: grid; gap: 7px; font-weight: 700; }
    input:not([type=checkbox]), select { min-width: 0; width: 100%; min-height: 44px; padding: 8px 12px; border: 1px solid #bdcee7; border-radius: 10px; background: #fff; font: inherit; font-weight: 400; }
    .checkbox, .actions { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .result { margin-bottom: 12px; }
    .search { margin-block: 12px 18px; align-items: end; }
    summary { cursor: pointer; }
    summary span { display: block; margin-top: 4px; color: #465b83; }
    @media (max-width: 560px) { .filters { grid-template-columns: 1fr; } }
  `],
})
export class TeacherDiscoveryComponent {
  private readonly api = inject(ApiClient);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private started = false;
  private applied = { ...defaultFilters };
  readonly view = input<'hidden' | 'filters' | 'results'>('hidden');
  readonly filtersApplied = output<void>();
  readonly results = signal<PublicClass[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly loading = signal(false);
  readonly failed = signal(false);
  draft = { ...defaultFilters };

  constructor() {
    effect(() => {
      if (this.view() === 'results' && !this.started) untracked(() => this.loadPage(1));
    });
  }

  reset(): void {
    this.draft = { ...defaultFilters };
  }

  apply(): void {
    this.applied = { ...this.draft };
    this.loadPage(1);
    this.filtersApplied.emit();
  }

  searchResults(): void {
    this.applied = { ...this.applied, search: this.draft.search };
    this.loadPage(1);
  }

  loadPage(page: number): void {
    this.started = true;
    this.request?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.failed.set(false);

    const filters = this.applied;
    const query = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (filters.grade) query.set('grade', filters.grade);
    if (filters.medium) query.set('medium', filters.medium);
    if (filters.search.trim()) query.set('search', filters.search.trim());
    const subject = filters.subject.trim().toLowerCase();

    this.request = this.api.get<{ items: PublicClass[]; totalPages: number }>(`/classes?${query}`).pipe(
      switchMap(response => {
        this.totalPages.set(response.totalPages);
        const items = response.items.filter(item =>
          (!subject || item.subjects.some(value => value.name.toLowerCase().includes(subject))) &&
          (!filters.demoOnly || item.hasDemoVideo));
        if (!filters.slot && filters.maxFee === null) return of(items);

        return from(items).pipe(
          mergeMap((item, index) => this.matchBatch(item.id, filters).pipe(map(matches => ({ item, index, matches }))), 4),
          toArray(),
          map(matches => matches.filter(entry => entry.matches).sort((a, b) => a.index - b.index).map(entry => entry.item)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: items => {
        this.results.set(filters.sort === 'title' ? [...items].sort((a, b) => a.title.localeCompare(b.title)) : items);
        this.loading.set(false);
      },
      error: () => { this.failed.set(true); this.loading.set(false); },
    });
  }

  private matchBatch(classId: string, filters: DiscoveryFilters) {
    return this.api.get<PublicBatch[]>(`/classes/${encodeURIComponent(classId)}/batches`).pipe(
      switchMap(batches => {
        const candidates = batches.filter(batch => batch.availableSeats > 0 && (!filters.slot || batch.schedules.some(schedule => {
          const hour = Number(schedule.startTime.split(':')[0]);
          return filters.slot === (hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening');
        })));
        const maxFee = filters.maxFee;
        if (!candidates.length || maxFee === null) return of(candidates.length > 0);

        return from(candidates).pipe(
          mergeMap(batch => this.api.get<{ pricing: { isAvailable: boolean; currency: string | null; calculatedFee: number | null } }>(`/batches/${encodeURIComponent(batch.id)}`), 3),
          toArray(),
          map(details => details.some(({ pricing }) => pricing.isAvailable && pricing.currency === 'LKR' && pricing.calculatedFee !== null && pricing.calculatedFee <= maxFee)),
        );
      }),
    );
  }
}
