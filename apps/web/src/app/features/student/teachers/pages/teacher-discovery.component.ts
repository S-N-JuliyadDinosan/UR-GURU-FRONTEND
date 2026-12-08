import { Component, DestroyRef, Injector, OnInit, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DecimalPipe, DOCUMENT, ViewportScroller } from '@angular/common';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Subscription, from, map, mergeMap, of, switchMap, timeout, toArray } from 'rxjs';
import { sampleTeachers } from '../sample-teacher-profile';

interface PublicClass {
  id: string;
  title: string;
  description: string;
  grade: number;
  medium: string;
  teacher: { name: string; headline: string; bio: string };
  subjects: { name: string }[];
  hasDemoVideo: boolean;
  district?: string;
  sampleFee?: number;
}

interface PublicBatch {
  id: string;
  batchName: string;
  availableSeats: number;
  schedules: { dayOfWeek: string; startTime: string; endTime: string; timeZoneId: string }[];
}

interface PublicDemo {
  id: string;
  title: string;
}

interface BatchPricing {
  isAvailable: boolean;
  currency: string | null;
  calculatedFee: number | null;
  periodStartsOn?: string | null;
  periodEndsOn?: string | null;
}

type BatchPrice = { pricing: BatchPricing };
type AvailableBatch = PublicBatch & { pricing?: BatchPricing };
type DiscoveryView = 'DS-03' | 'DS-04' | 'DS-05' | 'TR-01' | 'EN-01' | 'EN-02' | 'PY-01';

interface DiscoveryFilters {
  search: string;
  subject: string;
  medium: string;
  grade: string;
  slot: string;
  demoOnly: boolean;
  sort: 'recent' | 'title';
  district: string;
}

const defaultFilters: DiscoveryFilters = {
  search: '', subject: '', medium: '', grade: '', slot: '', demoOnly: false, sort: 'recent', district: '',
};

const sampleClasses: PublicClass[] = Object.entries(sampleTeachers).map(([id, teacher]) => ({
  id, title: teacher.subject, description: 'Sample teacher profile from the student prototype.',
  grade: 12, medium: teacher.medium, district: teacher.district, sampleFee: teacher.fee, subjects: [{ name: teacher.subject }],
  teacher: { name: teacher.name, headline: '', bio: '' }, hasDemoVideo: id === 'nirmala',
}));

const sampleBatches: PublicBatch[] = [
  { id: 'weekday', batchName: 'Weekday batch', availableSeats: 5, schedules: [
    { dayOfWeek: 'Tuesday', startTime: '17:30', endTime: '19:30', timeZoneId: 'Asia/Colombo' },
    { dayOfWeek: 'Thursday', startTime: '17:30', endTime: '19:30', timeZoneId: 'Asia/Colombo' },
  ] },
  { id: 'weekend', batchName: 'Weekend batch', availableSeats: 5, schedules: [
    { dayOfWeek: 'Saturday', startTime: '09:00', endTime: '11:00', timeZoneId: 'Asia/Colombo' },
  ] },
];

@Component({
  selector: 'ur-teacher-discovery',
  imports: [DecimalPipe, FormsModule, RouterLink],
  template: `
      <section class="discovery" [attr.data-screen-id]="view()">
        @if (view() === 'DS-04' || view() === 'DS-03' || view() === 'DS-05') {
          <nav class="discovery-nav" aria-label="Teacher discovery">
            <button type="button" [attr.aria-current]="view() === 'DS-04' ? 'page' : null" (click)="go('DS-04')">DS-04 Teacher Results</button>
            <button type="button" [attr.aria-current]="view() === 'DS-03' ? 'page' : null" (click)="go('DS-03')">DS-03 Filter &amp; Sort Sheet</button>
            <button type="button" [attr.aria-current]="view() === 'DS-05' ? 'page' : null" [disabled]="!profileClassId() && !results().length"
              (click)="go('DS-05', profileClassId() ?? results()[0]?.id)">DS-05 Teacher Profile</button>
          </nav>
        }
        @if (prototype() && view() !== 'DS-04') { <p class="prototype-label">Prototype preview · Sample teachers and batches</p> }
        @if (view() === 'DS-03') {
        <button class="btn secondary" type="button" (click)="go('DS-04')">Back to teacher results</button>
        <h1>Filter &amp; sort</h1>
        <p>Refine the published A/L classes you see.</p>
        } @else if (view() === 'DS-04') {
          <div class="surface directory">
            <strong>{{ prototype() ? 'Sample Teacher Directory' : 'Live Teacher Directory' }}</strong>
            @if (prototypeAllowed) {
              <button class="mode-switch" type="button" (click)="switchMode()">{{ prototype() ? 'Open live teacher directory' : 'Try prototype teacher flow' }}</button>
            }
          </div>
          <header class="directory-intro">
            <h1>Find your teacher</h1>
            <p>Search by teacher, subject or district across Sri Lanka.</p>
          </header>
        }
        @if (view() === 'DS-03') {
        <form #form="ngForm" (ngSubmit)="form.valid && apply()" class="surface filters">
          <label>Teacher or class name <input name="search" [(ngModel)]="draft.search" maxlength="100"></label>
            <label>Teacher’s district · Sri Lanka
              <select name="district" [(ngModel)]="draft.district">
                <option value="">All 25 districts</option>
                @for (district of districts; track district) { <option>{{ district }}</option> }
              </select>
            </label>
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
          <label>Sort results on this page
            <select name="sort" [(ngModel)]="draft.sort">
              <option value="recent">Newest published first</option><option value="title">Class title A–Z</option>
            </select>
          </label>
          <label class="demo-filter">
            <input type="checkbox" name="demoOnly" [(ngModel)]="draft.demoOnly">
            <span>Approved demo available</span>
          </label>
          <div class="actions">
            <button class="btn secondary" type="button" (click)="reset()">Reset filters</button>
            <button class="btn" type="submit" [disabled]="form.invalid">Apply filters</button>
          </div>
        </form>
        } @else if (view() === 'DS-04') {
        <form class="directory-search" (ngSubmit)="search()">
            <label for="directory-district">Teacher’s district · Sri Lanka</label>
            <div class="directory-field district-field">
              <span class="district-icon" aria-hidden="true">⌖</span>
              <select id="directory-district" name="district" [ngModel]="draft.district" (ngModelChange)="selectDistrict($event)" aria-describedby="district-help">
                <option value="">All 25 districts</option>
                @for (district of districts; track district) { <option>{{ district }}</option> }
              </select>
            </div>
            <p id="district-help" class="district-help">Find teachers based on your preferred district. Classes are online.</p>
          <div class="directory-field search-field">
            <button type="submit" aria-label="Search teachers"><span class="search-icon" aria-hidden="true"></span></button>
            <input name="search" [ngModel]="draft.search" (ngModelChange)="updateSearch($event)" maxlength="100"
              aria-label="Teacher name, subject or district" placeholder="Teacher name, subject or district…">
          </div>
        </form>
        @if (activeFilters().length) {
          <div class="actions" aria-label="Applied filters">
            @for (filter of activeFilters(); track filter.key) {
              <button class="btn secondary" type="button" (click)="removeFilter(filter.key)" [attr.aria-label]="'Remove ' + filter.label">{{ filter.label }} ×</button>
            }
          </div>
        }
        @if (loading()) {
          <p class="surface" role="status">Loading published classes…</p>
        } @else if (failed()) {
          <div class="surface" role="alert">Unable to load classes. <button class="btn secondary" type="button" (click)="loadPage(page())">Retry</button></div>
        } @else {
          <p class="result-count" role="status">{{ results().length }} {{ prototype() ? (results().length === 1 ? 'sample teacher' : 'sample teachers') + ' across Sri Lanka' : 'matching classes on this page' }}</p>
          @for (item of results(); track item.id) {
            <article class="surface teacher-card">
              <div class="teacher-card-heading">
                <span class="teacher-avatar" aria-hidden="true">{{ initials(item.teacher.name) }}</span>
                <div class="teacher-summary">
                  <h2>{{ item.teacher.name }}</h2>
                  <p>{{ item.title }} · Grade {{ item.grade }} · {{ item.medium }}</p>
                  @if (item.district) { <span class="teacher-district">{{ item.district }}</span> }
                </div>
                @if (prototype()) { <span class="online-badge">Online class</span> }
              </div>
              @if (item.sampleFee !== undefined) {
                <div class="teacher-meta"><span>LKR {{ item.sampleFee | number }} / month</span><span>Sample profile</span></div>
              }
              <button class="result-toggle" type="button" [attr.aria-label]="'View teacher & preview: ' + item.teacher.name"
                (click)="go('DS-05', item.id)">View teacher &amp; preview →</button>
              @if (!prototype()) {
                <div class="actions">
                  <a class="btn" routerLink="/student/enrollment" [queryParams]="{ classId: item.id }">View batches &amp; enroll →</a>
                  @if (item.hasDemoVideo) {
                    <a class="btn secondary" routerLink="/student/demo-videos" [queryParams]="{ classId: item.id }">Watch demo</a>
                  }
                </div>
              }
            </article>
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
        } @else {
          <button class="btn secondary" type="button" (click)="go('DS-04')">Back to teacher results</button>
          @if (selectedClass(); as item) {
            <article class="surface result">
              @if (view() === 'DS-05') {
              <h1>{{ item.teacher.name }}</h1>
              <p>{{ item.title }} · Grade {{ item.grade }} · {{ item.medium }}</p>
              @if (item.district) { <p>{{ item.district }}</p> }
              @if (item.teacher.headline) { <p>{{ item.teacher.headline }}</p> }
              @if (item.teacher.bio) { <p>{{ item.teacher.bio }}</p> }
              <p>{{ item.description }}</p>
              <div class="actions">
                @if (item.hasDemoVideo) { <button class="btn secondary" type="button" (click)="go('TR-01', item.id)">Watch teaching preview</button> }
                <button class="btn" type="button" (click)="go('EN-01', item.id)">View available batches</button>
              </div>
              } @else if (view() === 'TR-01') {
                  <h3>Optional teaching preview</h3>
                  <p>Watch a free preview or continue to a batch.</p>
                  @for (demo of demos(); track demo.id) {
                    <button class="btn secondary" type="button" (click)="playDemo(demo.id)">{{ demo.title }}</button>
                  }
                  @if (demoMessage()) { <p role="status">{{ demoMessage() }}</p> }
                  @if (demoUrl(); as url) { <video controls playsinline [src]="url" (error)="showPlaybackError()" aria-label="Teaching preview"></video> }
                  <div class="actions">
                    <button class="btn secondary" type="button" (click)="go('DS-05', item.id)">Back to teacher profile</button>
                    <button class="btn" type="button" (click)="go('EN-01', item.id)">View available batches</button>
                  </div>
              } @else if (view() === 'EN-01') {
                <h3>Available batches</h3>
                @if (batchesLoading()) { <p role="status">Loading available batches…</p> }
                @else if (batchError()) { <p role="alert">Unable to load batches. <button type="button" class="btn secondary" (click)="loadBatches(item.id)">Retry</button></p> }
                @else {
                  <fieldset>
                    <legend>Choose a batch</legend>
                    @for (batch of batches(); track batch.id) {
                      <label class="batch-option">
                        <input type="radio" name="selectedBatch" [checked]="selectedBatchId() === batch.id" (change)="selectedBatchId.set(batch.id)">
                        <span><strong>{{ batch.batchName }}</strong> · {{ batch.availableSeats }} seats available
                          @for (schedule of batch.schedules; track $index) {
                            <small>{{ schedule.dayOfWeek }} · {{ schedule.startTime.slice(0, 5) }}–{{ schedule.endTime.slice(0, 5) }} ({{ schedule.timeZoneId }})</small>
                          }
                        </span>
                      </label>
                    } @empty { <p>No available batches match these filters.</p> }
                  </fieldset>
                  @if (selectedBatchId(); as batchId) {
                    <button class="btn" type="button" (click)="go('EN-02', item.id, batchId)">Review enrollment</button>
                  }
                }
              } @else {
                <h3>{{ view() === 'PY-01' ? 'Checkout preview' : 'Review enrollment' }}</h3>
                @if (batchesLoading()) { <p role="status">Checking selected batch…</p> }
                @else if (batchError()) { <p role="alert">Unable to load the enrollment details. <button type="button" class="btn secondary" (click)="loadBatches(item.id)">Retry</button></p> }
                @else if (reviewBatch(); as batch) {
                  <p>{{ item.title }} · {{ item.teacher.name }}</p>
                  <p>{{ batch.batchName }} · {{ batch.availableSeats }} seats available</p>
                  @for (schedule of batch.schedules; track $index) {
                    <p>{{ schedule.dayOfWeek }} · {{ schedule.startTime.slice(0, 5) }}–{{ schedule.endTime.slice(0, 5) }} ({{ schedule.timeZoneId }})</p>
                  }
                  @if (batch.pricing; as pricing) {
                    @if (pricing.isAvailable && pricing.calculatedFee !== null && pricing.currency) {
                      <p><strong>Fee</strong> · {{ pricing.currency }} {{ pricing.calculatedFee }}{{ prototype() ? ' / month' : '' }}</p>
                      @if (pricing.periodStartsOn && pricing.periodEndsOn) {
                        <p><strong>Billing period</strong> · {{ pricing.periodStartsOn }} to {{ pricing.periodEndsOn }}</p>
                      }
                      @if (prototype()) {
                        @if (view() === 'PY-01') {
                          <p>This sample checkout has no payment or seat reservation.</p>
                          <button class="btn" type="button" (click)="go('DS-04')">Done</button>
                        } @else {
                          <button class="btn" type="button" (click)="go('PY-01', item.id, batch.id)">Open checkout preview</button>
                        }
                      } @else {
                        <a class="btn" routerLink="/student/payments" [queryParams]="{ screen: 'PY-01', batchId: batch.id }">Continue to checkout</a>
                      }
                    } @else { <p role="status">A fee is currently unavailable for this batch.</p> }
                  }
                } @else { <p role="status">Choose an available batch to continue.</p> }
                @if (view() === 'PY-01') {
                  <button class="btn secondary" type="button" (click)="go('EN-02', item.id, reviewBatch()?.id)">Back to enrollment review</button>
                } @else {
                  <button class="btn secondary" type="button" (click)="go('EN-01', item.id)">Back to batches</button>
                }
              }
            </article>
          } @else if (profileLoading()) { <p class="surface" role="status">Loading teacher profile…</p> }
          @else { <p class="surface" role="status">Select a published class from teacher results.</p> }
        }
      </section>
  `,
  styles: [`
    .discovery { max-width: 1084px; margin: 0 auto; padding: 24px clamp(16px, 4vw, 48px) 48px; color: #0b1b45; }
    .discovery[data-screen-id='DS-04'] { max-width: none; padding: 0 16px 48px; }
    .discovery-nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-block-end: 16px; padding: 8px 12px; background: #ffffffed; }
    [data-screen-id='DS-04'] .discovery-nav { margin-inline: -16px; }
    .discovery-nav button {
      padding: 7px 14px;
      border: 1px solid #cbd9eb;
      border-radius: 999px;
      background: #f6f9fd;
      color: #33476b;
      font: inherit;
      font-size: .82rem;
      cursor: pointer;
    }
    .discovery-nav button[aria-current] { background: #0d47ff; border-color: #0d47ff; color: #fff; font-weight: 700; }
    .discovery-nav button:disabled { opacity: .6; cursor: default; }
    h1 { margin: 0 0 8px; font-size: clamp(1.5rem, 3vw, 2rem); }
    p { color: #465b83; }
    .surface { padding: 20px; border: 1px solid #cfdef4; border-radius: 16px; background: #fffffff5; }
    .directory { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0 clamp(0px, 2vw, 24px) 14px; padding: 16px; }
    .directory strong { font-weight: 650; }
    .mode-switch { background: none; border: 0; padding: 4px; color: #064dbd; font: inherit; font-size: .85rem; cursor: pointer; }
    .mode-switch:hover { text-decoration: underline; }
    .directory-intro { min-height: 66px; margin-block-end: 14px; }
    .directory-intro h1 { font-weight: 850; }
    .directory-intro p { margin: 0; max-width: 52ch; }
    .directory-search { display: grid; gap: 8px; }
    .directory-field {
      display: flex;
      align-items: center;
      padding-inline: 12px;
      border: 1px solid #bfd6fb;
      border-radius: 12px;
      background: #fff;
    }
    .district-field { background: #f4f9fff5; }
    .district-icon { color: #0d47ff; font-size: 1.25rem; }
    .district-help { margin: 0 0 4px; font-size: .85rem; }
    .search-field button { display: grid; place-items: center; min-width: 24px; min-height: 32px; border: 0; background: none; color: #0d47ff; cursor: pointer; }
    .search-icon { position: relative; width: 10px; height: 10px; border: 2px solid currentColor; border-radius: 50%; }
    .search-icon::after { content: ''; position: absolute; width: 6px; height: 2px; background: currentColor; right: -5px; bottom: -3px; transform: rotate(45deg); }
    .result-count { margin-block: 16px 10px; font-size: .9rem; }
    .teacher-card { margin-block-end: 14px; box-shadow: 0 6px 18px #154a8d0a; }
    .teacher-card-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
    .teacher-avatar { display: grid; place-items: center; width: 54px; aspect-ratio: 1; border-radius: 16px; background: linear-gradient(135deg, #e3efff, #8bb5ff); color: #064dbd; font-size: 1.4rem; font-weight: 850; flex-shrink: 0; }
    .teacher-summary { flex: 1 1 160px; min-width: 0; overflow-wrap: anywhere; }
    .teacher-summary h2 { margin: 0 0 4px; font-size: 1.15rem; }
    .teacher-summary p { margin: 0; font-size: .88rem; }
    .teacher-district, .online-badge { display: inline-flex; padding: 3px 8px; border-radius: 999px; font-size: .75rem; font-weight: 700; }
    .teacher-district { margin-top: 6px; background: #e8f2ff; color: #064dbd; }
    .online-badge { align-self: flex-start; background: #dcf7e8; color: #076b3b; }
    .teacher-meta { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px 16px; margin-block-start: 12px; padding-block: 9px 0; border-top: 1px solid #dfebfb; color: #465b83; font-size: .82rem; }
    .result-toggle { width: 100%; margin-top: 12px; min-height: 44px; padding: 8px 12px; border: 0; border-radius: 12px; background: linear-gradient(100deg, #1269d7, #074dd4, #1669d6); color: #fff; font: inherit; font-weight: 750; cursor: pointer; }
    .result-toggle:hover { background: #064dbd; }
    .filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    label { display: grid; gap: 7px; font-weight: 700; }
    input:not([type=checkbox]), select { min-width: 0; width: 100%; min-height: 44px; padding: 8px 12px; border: 1px solid #bdcee7; border-radius: 10px; background: #fff; font: inherit; font-weight: 400; }
    .directory-field :is(input, select) { border: 0; background: transparent; color: inherit; }
    input[type=radio] { width: auto; min-height: 0; accent-color: #0d47ff; }
    .prototype-label { font-weight: 700; }
    .actions { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .demo-filter { display: flex; align-items: center; align-self: end; gap: 8px; min-height: 44px; cursor: pointer; }
    .demo-filter input { flex: none; width: 16px; height: 16px; margin: 0; accent-color: #0d47ff; }
    .result { margin-bottom: 12px; }
    .batch-option { display: flex; align-items: start; gap: 10px; padding: 10px; font-weight: 400; }
    .batch-option small { display: block; color: #465b83; }
    video { display: block; width: min(100%, 640px); margin-top: 12px; }
    @media (max-width: 560px) { .filters { grid-template-columns: 1fr; } }
  `],
})
export class TeacherDiscoveryComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly viewport = inject(ViewportScroller);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly session = inject(SessionService);
  private readonly settings = inject(APP_SETTINGS);
  private readonly localDevelopmentHost = ['localhost', '127.0.0.1', '[::1]'].includes(inject(DOCUMENT).location?.hostname ?? '');
  private request?: Subscription;
  private detailRequest?: Subscription;
  private demoRequest?: Subscription;
  private playbackRequest?: Subscription;
  private profileRequest?: Subscription;
  private resultsScroll: [number, number] = [0, 0];
  private readonly applied = signal({ ...defaultFilters });
  readonly prototypeAllowed = !this.settings.production && this.settings.previewEnabled;
  readonly prototype = signal(false);
  readonly districts = [
    'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
    'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
    'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa',
    'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
  ];
  readonly activeFilters = computed(() => {
    const filters = this.applied();
    const labels: Record<keyof DiscoveryFilters, string | false> = {
      search: filters.search.trim(), subject: filters.subject.trim(), medium: filters.medium,
      grade: filters.grade && 'Grade ' + filters.grade, slot: filters.slot,
      demoOnly: filters.demoOnly && 'Approved demo', sort: filters.sort === 'title' && 'Class title A–Z',
      district: filters.district,
    };
    return (Object.keys(labels) as (keyof DiscoveryFilters)[]).flatMap(key => {
      const label = labels[key];
      return label ? [{ key, label }] : [];
    });
  });
  readonly results = signal<PublicClass[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly view = signal<DiscoveryView>('DS-04');
  readonly selectedClass = signal<PublicClass | null>(null);
  readonly profileClassId = signal<string | null>(null);
  readonly profileLoading = signal(false);
  readonly selectedBatchId = signal<string | null>(null);
  private readonly reviewBatchId = signal<string | null>(null);
  readonly reviewBatch = computed(() => this.batches().find(batch => batch.id === this.reviewBatchId()));
  readonly batches = signal<AvailableBatch[]>([]);
  readonly batchesLoading = signal(false);
  readonly batchError = signal(false);
  readonly demos = signal<PublicDemo[]>([]);
  readonly demoMessage = signal('');
  readonly demoUrl = signal('');
  draft = { ...defaultFilters };

  ngOnInit(): void {
    let initialized = false;
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const mode = params.get('mode');
      const classId = params.get('classId');
      const signedIn = Boolean(this.session.current()?.accessToken?.trim());
      const sample = this.prototypeAllowed && (mode === 'prototype' ||
        (mode !== 'live' && (this.session.previewRole() === 'student' || (this.localDevelopmentHost && !signedIn && !classId))));
      if (!initialized || sample !== this.prototype()) {
        initialized = true;
        this.prototype.set(sample);
        this.profileClassId.set(null);
        this.reset();
        this.applied.set({ ...defaultFilters });
        this.resultsScroll = [0, 0];
        this.loadPage(1);
      }
      const previous = this.view();
      const screen = params.get('screen');
      const next = screen === 'DS-03' || screen === 'DS-05' || screen === 'TR-01' || screen === 'EN-01' || screen === 'EN-02' ||
        (screen === 'PY-01' && sample) ? screen : 'DS-04';
      if (previous === 'DS-04' && next !== 'DS-04') this.resultsScroll = this.viewport.getScrollPosition();
      if (next === 'DS-03' && previous !== 'DS-03') this.draft = { ...this.applied(), search: this.draft.search };
      else if (next === 'DS-04' && previous === 'DS-03') this.draft = { ...this.applied() };
      this.view.set(next);
      if (next !== previous) {
        afterNextRender(() => this.viewport.scrollToPosition(next === 'DS-04' ? this.resultsScroll : [0, 0]), { injector: this.injector });
      }

      this.profileRequest?.unsubscribe();
      this.profileLoading.set(false);
      this.reviewBatchId.set(params.get('batchId'));
      if (next !== 'TR-01') {
        this.demoRequest?.unsubscribe();
        this.playbackRequest?.unsubscribe();
        this.demoUrl.set('');
      }
      if (!classId || next === 'DS-03' || next === 'DS-04') {
        this.clearSelection();
        return;
      }
      const current = this.selectedClass();
      const item = current?.id === classId ? current : (sample ? sampleClasses : this.results()).find(result => result.id === classId);
      if (item) {
        this.activateClass(item, next);
        return;
      }
      this.clearSelection();
      if (sample) return;
      this.profileLoading.set(true);
      this.profileRequest = this.api.get<PublicClass>(`/classes/${encodeURIComponent(classId)}`)
        .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: result => { this.profileLoading.set(false); this.activateClass(result, next); },
          error: () => this.profileLoading.set(false),
        });
    });
  }

  reset(): void {
    this.draft = { ...defaultFilters };
  }

  initials(name: string): string {
    return name.trim().split(/\s+/).slice(-2).map(word => word.charAt(0)).join('').toUpperCase();
  }

  apply(): void {
    this.applied.set({ ...this.draft });
    this.resultsScroll = [0, 0];
    this.loadPage(1);
    this.go('DS-04');
  }

  search(): void {
    this.applied.update(filters => ({ ...filters, search: this.draft.search }));
    this.loadPage(1);
  }

  updateSearch(value: string): void {
    this.draft.search = value;
    if (this.prototype()) this.search();
  }

  selectDistrict(value: string): void {
    this.draft.district = value;
    this.applied.update(filters => ({ ...filters, district: value, search: this.draft.search }));
    this.loadPage(1);
  }

  removeFilter(key: keyof DiscoveryFilters): void {
    this.applied.update(filters => ({ ...filters, [key]: defaultFilters[key] }));
    this.draft = { ...this.applied() };
    this.loadPage(1);
  }

  switchMode(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { screen: 'DS-04', mode: this.prototype() ? 'live' : 'prototype' } });
  }

  go(screen: DiscoveryView, classId?: string, batchId?: string): void {
    const currentMode = this.route.snapshot.queryParamMap.get('mode');
    const mode = this.prototype() ? 'prototype' : currentMode ?? (this.prototypeAllowed && this.localDevelopmentHost ? 'live' : null);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { screen, classId, batchId, mode } });
  }

  loadPage(page: number): void {
    this.clearSelection();
    this.request?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.failed.set(false);

    const filters = this.applied();
    if (this.prototype()) {
      const search = filters.search.trim().toLowerCase();
      const subject = filters.subject.trim().toLowerCase();
      const items = sampleClasses.filter(item =>
        (!search || [item.teacher.name, item.title, item.district].some(value => value?.toLowerCase().includes(search))) &&
        (!subject || item.subjects.some(value => value.name.toLowerCase().includes(subject))) &&
        (!filters.medium || item.medium.split(' / ').includes(filters.medium)) &&
        (!filters.grade || String(item.grade) === filters.grade) &&
        (!filters.district || item.district === filters.district) &&
        (!filters.demoOnly || item.hasDemoVideo) &&
        (!filters.slot || this.getSampleBatches(item.id, filters.slot).length > 0));
      this.totalPages.set(1);
      this.setResults(items, filters);
      return;
    }
    const query = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (filters.grade) query.set('grade', filters.grade);
    if (filters.medium) query.set('medium', filters.medium);
    if (filters.district) query.set('district', filters.district);
    if (filters.search.trim()) query.set('search', filters.search.trim());
    const subject = filters.subject.trim().toLowerCase();

    this.request = this.api.get<{ items: PublicClass[]; totalPages: number }>(`/classes?${query}`).pipe(
      timeout(10000),
      switchMap(response => {
        this.totalPages.set(response.totalPages);
        const items = response.items.filter(item =>
          (!subject || item.subjects.some(value => value.name.toLowerCase().includes(subject))) &&
          (!filters.demoOnly || item.hasDemoVideo));
        if (!filters.slot) return of(items);

        return from(items).pipe(
          mergeMap((item, index) => this.matchingBatches(item.id, filters.slot).pipe(map(batches => ({ item, index, matches: batches.length > 0 }))), 4),
          toArray(),
          map(matches => matches.filter(entry => entry.matches).sort((a, b) => a.index - b.index).map(entry => entry.item)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: items => this.setResults(items, filters),
      error: () => { this.failed.set(true); this.loading.set(false); },
    });
  }

  private setResults(items: PublicClass[], filters: DiscoveryFilters): void {
    this.results.set(filters.sort === 'title' ? [...items].sort((a, b) => a.title.localeCompare(b.title)) : items);
    this.loading.set(false);
  }

  private activateClass(item: PublicClass, screen: DiscoveryView): void {
    if (this.selectedClass()?.id !== item.id) this.clearSelection();
    this.selectedClass.set(item);
    this.profileClassId.set(item.id);
    if (screen === 'EN-01' || screen === 'EN-02' || screen === 'PY-01') this.loadBatches(item.id);
    if (screen === 'TR-01' && this.prototype()) {
      this.demoMessage.set('This prototype illustrates the optional teaching-preview step. There is no linked sample video.');
    } else if (screen === 'TR-01' && item.hasDemoVideo) {
      this.demos.set([]);
      this.demoMessage.set('Loading approved previews…');
      this.demoRequest = this.api.get<PublicDemo[]>(`/classes/${encodeURIComponent(item.id)}/demos`)
        .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: demos => {
            this.demos.set(demos);
            this.demoMessage.set(demos.length ? '' : 'No approved preview is currently available.');
          },
          error: () => this.demoMessage.set('Preview unavailable. You can still choose a batch.'),
        });
    } else if (screen === 'TR-01') this.demoMessage.set('No approved preview is currently available.');
  }

  loadBatches(classId: string): void {
    this.detailRequest?.unsubscribe();
    this.batchError.set(false);
    this.batchesLoading.set(true);
    const slot = this.applied().slot;
    const options = this.prototype() ? of(this.getSampleBatches(classId, slot)) : this.matchingBatches(classId, slot);
    const reviewId = this.view() === 'EN-02' || this.view() === 'PY-01' ? this.reviewBatchId() : null;
    this.detailRequest = options.pipe(
      switchMap(batches => {
        const selected = batches.find(batch => batch.id === reviewId);
        if (!selected || selected.pricing) return of(batches);
        return this.api.get<BatchPrice>(`/batches/${encodeURIComponent(selected.id)}`).pipe(
          map(({ pricing }) => batches.map(batch => batch === selected ? { ...batch, pricing } : batch)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: batches => {
        this.batches.set(batches);
        if (!batches.some(batch => batch.id === this.selectedBatchId())) this.selectedBatchId.set(null);
        this.batchesLoading.set(false);
      },
      error: () => { this.batchesLoading.set(false); this.batchError.set(true); },
    });
  }

  playDemo(id: string): void {
    this.playbackRequest?.unsubscribe();
    this.demoUrl.set('');
    this.demoMessage.set('Loading preview…');
    this.playbackRequest = this.api.get<{ url: string }>(`/demos/${encodeURIComponent(id)}/playback`)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: ({ url }) => {
          if (url.startsWith(`/api/v1/demos/${encodeURIComponent(id)}/stream?`)) {
            this.demoMessage.set('');
            this.demoUrl.set(url);
          } else {
            this.showPlaybackError();
          }
        },
        error: () => this.showPlaybackError(),
      });
  }

  showPlaybackError(): void {
    this.demoUrl.set('');
    this.demoMessage.set('Preview could not play. You can retry or choose a batch.');
  }

  private clearSelection(): void {
    this.detailRequest?.unsubscribe();
    this.demoRequest?.unsubscribe();
    this.playbackRequest?.unsubscribe();
    this.selectedClass.set(null);
    this.selectedBatchId.set(null);
    this.batches.set([]);
    this.demos.set([]);
    this.demoUrl.set('');
    this.demoMessage.set('');
  }

  private getSampleBatches(classId: string, slot: string): AvailableBatch[] {
    const teacher = Object.hasOwn(sampleTeachers, classId) ? sampleTeachers[classId as keyof typeof sampleTeachers] : undefined;
    if (!teacher) return [];
    const pricing = { isAvailable: true, currency: 'LKR', calculatedFee: teacher.fee };
    return sampleBatches.filter(batch => this.matchesSlot(batch, slot)).map(batch => ({ ...batch, pricing }));
  }

  private matchesSlot(batch: PublicBatch, slot: string): boolean {
    return !slot || batch.schedules.some(schedule => {
      const hour = Number(schedule.startTime.split(':')[0]);
      return slot === (hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening');
    });
  }

  private matchingBatches(classId: string, slot: string): import('rxjs').Observable<AvailableBatch[]> {
    return this.api.get<PublicBatch[]>(`/classes/${encodeURIComponent(classId)}/batches`).pipe(
      map(batches => batches.filter(batch => batch.availableSeats > 0 && this.matchesSlot(batch, slot))),
    );
  }
}
