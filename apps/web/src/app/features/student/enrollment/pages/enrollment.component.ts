import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiClient } from '@ur/api/http/api-client.service';

type EnrollmentStep = 'EN-01' | 'EN-02' | 'EN-03';
type BatchChoice = 'weekday' | 'weekend';

interface PublicClassDetailDto {
  id: string;
  title: string;
  description?: string | null;
  grade: number;
  medium: string;
  subjects?: readonly { name: string }[];
  teacher?: { id: string; name: string; headline?: string | null };
}

interface PublicBatchDto {
  id: string;
  batchName: string;
  status: string;
  capacity: number;
  confirmedSeats?: number;
  availableSeats?: number;
  startsOn?: string | null;
  endsOn?: string | null;
}

interface BatchPricingDto {
  id: string;
  batchName: string;
  startsOn?: string;
  sessionDates?: readonly BatchSessionDate[];
  pricing?: {
    isAvailable: boolean;
    currency: string | null;
    calculatedFee: number | null;
    hourlyRate: number | null;
    billableHours: number;
    totalSessions: number;
    periodStartsOn: string | null;
    periodEndsOn: string | null;
  };
}

interface BatchSessionDate {
  date: string;
  startTime: string;
  endTime: string;
  timeZoneId: string;
}

@Component({
  selector: 'ur-student-enrollment',
  host: { '[class.payment-enrollment-step]': "step() === 'EN-02' || step() === 'EN-03'" },
  imports: [DatePipe, RouterLink, TranslocoPipe],
  styleUrl: '../enrollment.styles.scss',
  template: `
    <div class="enrollment-page">
      <div class="a-kicker">{{ 'enrollment.kicker' | transloco }} · {{ step() }}</div>

      @switch (step()) {
        @case ('EN-01') {
          <div class="enrollment-detail">
            <div class="eb-intro">
              <h2>{{ classDetail()?.title || ('enrollment.chooseBatchTitle' | transloco) }}</h2>
              <p>{{ classDetail()?.teacher?.name ? (classDetail()!.teacher!.name + ' · ' + (classSubjects() || 'A/L')) : ('enrollment.subjectTeacherSub' | transloco) }}</p>
            </div>

            @if (loading()) {
              <p class="eb-summary" role="status">Loading class and batch availability...</p>
            } @else if (loadError()) {
              <div class="eb-summary" role="alert">
                <p>{{ loadError() }}</p>
              </div>
            }

            <section class="eb-grade">
              <span class="eb-grade-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="m2 9 10-5 10 5-10 5L2 9Z" />
                  <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
                </svg>
              </span>
              <div>
                <h3>{{ classDetail() ? ('Grade ' + classDetail()!.grade) : ('enrollment.gradeTitle' | transloco) }}</h3>
                <p>{{ classDetail() ? (classDetail()!.medium + ' Medium') : ('enrollment.gradeMedium' | transloco) }}</p>
              </div>
            </section>

            <h2 class="eb-section-title">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3" />
              </svg>
              <span>{{ 'enrollment.availableBatches' | transloco }}</span>
            </h2>

            @if (realBatches().length > 0) {
              <div class="eb-options" role="radiogroup" [attr.aria-label]="'enrollment.availableBatches' | transloco">
                @for (b of realBatches(); track b.id) {
                  <button
                    type="button"
                    class="eb-choice"
                    [class.selected]="batchIdParam() === b.id"
                    role="radio"
                    [attr.aria-checked]="batchIdParam() === b.id"
                    (click)="selectRealBatch(b.id)"
                  >
                    <span class="eb-radio" aria-hidden="true"></span>
                    <span class="eb-choice-copy">
                      <strong>{{ b.batchName }}</strong>
                      <span>{{ b.status }} · Seats: {{ b.availableSeats ?? (b.capacity - (b.confirmedSeats ?? 0)) }} / {{ b.capacity }}</span>
                      @if (b.startsOn) {
                        <span>Starts {{ (b.startsOn + 'T00:00:00Z') | date:'EEEE, d MMM y':'UTC' }}</span>
                      }
                    </span>
                  </button>
                }
              </div>
              @if (selectedBatchDetails(); as batch) {
                <section class="eb-summary batch-schedule" aria-labelledby="batch-schedule-heading">
                  <h3 id="batch-schedule-heading">Batch schedule</h3>
                  @if (batch.startsOn) {
                    <p>Start date: <strong>{{ (batch.startsOn + 'T00:00:00Z') | date:'EEEE, d MMM y':'UTC' }}</strong></p>
                  }
                  @if (selectedBatchFee(); as fee) {
                    <p>Batch tuition: <strong>{{ fee }}</strong></p>
                  }
                  <ol>
                    @for (session of batch.sessionDates ?? []; track $index) {
                      <li>
                        <strong>{{ (session.date + 'T00:00:00Z') | date:'EEEE, d MMM y':'UTC' }}</strong>
                        <span>{{ session.startTime.slice(0, 5) }}–{{ session.endTime.slice(0, 5) }} · {{ session.timeZoneId }}</span>
                      </li>
                    } @empty {
                      <li>No session dates are available for this batch.</li>
                    }
                  </ol>
                </section>
              }
            } @else if (classIdParam()) {
              @if (!loading() && !loadError()) {
                <p class="eb-summary" role="status">{{ 'enrollment.noAvailableBatches' | transloco }}</p>
              }
            } @else {
              <div class="eb-options" role="radiogroup" [attr.aria-label]="'enrollment.availableBatches' | transloco">
              <button
                type="button"
                class="eb-choice"
                [class.selected]="selectedBatch() === 'weekday'"
                role="radio"
                [attr.aria-checked]="selectedBatch() === 'weekday'"
                (click)="selectBatch('weekday')"
              >
                <span class="eb-radio" aria-hidden="true"></span>
                <span class="eb-choice-copy">
                  <strong>{{ 'enrollment.weekdayBatch' | transloco }}</strong>
                  <span>{{ 'enrollment.weekdaySchedule' | transloco }}</span>
                </span>
              </button>

              <button
                type="button"
                class="eb-choice"
                [class.selected]="selectedBatch() === 'weekend'"
                role="radio"
                [attr.aria-checked]="selectedBatch() === 'weekend'"
                (click)="selectBatch('weekend')"
              >
                <span class="eb-radio" aria-hidden="true"></span>
                <span class="eb-choice-copy">
                  <strong>{{ 'enrollment.weekendBatch' | transloco }}</strong>
                  <span>{{ 'enrollment.weekendSchedule' | transloco }}</span>
                </span>
              </button>
              </div>
            }

            <section class="eb-summary">
              <div class="eb-summary-row">
                <span class="eb-detail-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="m2 9 10-5 10 5-10 5L2 9Z" />
                    <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
                  </svg>
                </span>
                <span>{{ 'enrollment.subjectLabel' | transloco }}</span>
                <strong>{{ classIdParam() ? (classSubjects() || '—') : ('enrollment.subjectValue' | transloco) }}</strong>
              </div>
              <div class="eb-summary-row">
                <span class="eb-detail-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="4" y="4" width="16" height="13" rx="2" />
                    <path d="M2 20h20M8 17l-1 3m9-3 1 3" />
                  </svg>
                </span>
                <span>{{ 'enrollment.mediumLabel' | transloco }}</span>
                <strong>{{ classIdParam() ? (classDetail()?.medium || '—') : ('enrollment.mediumValue' | transloco) }}</strong>
              </div>
              @if (!classIdParam()) {
                <div class="eb-summary-row">
                  <span class="eb-detail-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 11v6m0-10h.01" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.availabilityLabel' | transloco }}</span>
                  <strong>{{ 'enrollment.availabilityValue' | transloco }}</strong>
                </div>
              }
            </section>

            @if (pricingError()) {
              <p class="er-error" role="alert">{{ pricingError() }}</p>
            }
            <button type="button" class="btn" [disabled]="!canContinue()" (click)="goToReview()">
              {{ 'enrollment.continueBtn' | transloco }}
            </button>
          </div>
        }

        @case ('EN-02') {
          <div class="enrollment-review">
            <button type="button" class="btn secondary small-btn" (click)="step.set('EN-01')">
              {{ 'enrollment.backToBatch' | transloco }}
            </button>

            <section class="er-intro">
              <div>
                <h2>
                  {{ 'enrollment.reviewTitlePrefix' | transloco }}
                  <span>{{ 'enrollment.reviewTitleHighlight' | transloco }}</span>
                </h2>
                <p>{{ 'enrollment.reviewSub' | transloco }}</p>
              </div>
              <span class="er-intro-art" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="5" y="4" width="14" height="17" rx="2" />
                  <path d="M9 4V2h6v2M8 9l2 2 3-3m-5 8 2 2 3-3m2-5h2m-2 7h2" />
                </svg>
              </span>
            </section>

            <section class="er-card">
              <div class="er-card-header">
                <span class="er-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="m2 9 10-5 10 5-10 5L2 9Z" />
                    <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
                  </svg>
                </span>
                <h3>{{ 'enrollment.classDetails' | transloco }}</h3>
              </div>
              <div class="er-rows">
                <div class="er-row">
                  <span class="er-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M12 6.5c-2.7-1.8-5.8-2-9-1v13c3.2-1 6.3-.8 9 1 2.7-1.8 5.8-2 9-1v-13c-3.2-1-6.3-.8-9 1Z" />
                      <path d="M12 6.5v13" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.subjectLabel' | transloco }}</span>
                  <strong>{{ classIdParam() ? (classSubjects() || '—') : ('enrollment.subjectValue' | transloco) }}</strong>
                </div>
                <div class="er-row">
                  <span class="er-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="7" r="4" />
                      <path d="M4 21v-2a8 8 0 0 1 16 0v2H4Z" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.teacherLabel' | transloco }}</span>
                  <strong>{{ classIdParam() ? (classDetail()?.teacher?.name || '—') : ('enrollment.teacherValue' | transloco) }}</strong>
                </div>
                <div class="er-row">
                  <span class="er-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.batchLabel' | transloco }}</span>
                  <strong>
                    {{ realBatch()?.batchName || ((selectedBatch() === 'weekday' ? 'enrollment.weekdayBatchFull' : 'enrollment.weekendBatchFull') | transloco) }}
                  </strong>
                </div>
                <div class="er-row">
                  <span class="er-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <rect x="4" y="4" width="16" height="13" rx="2" />
                      <path d="M2 20h20M8 17l-1 3m9-3 1 3" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.mediumLabel' | transloco }}</span>
                  <strong>{{ classIdParam() ? (classDetail()?.medium || '—') : ('enrollment.mediumValue' | transloco) }}</strong>
                </div>
              </div>
            </section>

            <section class="er-card">
              <div class="er-card-header">
                <span class="er-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <ellipse cx="9" cy="6" rx="6" ry="3" />
                    <path d="M3 6v8c0 2 3 3 6 3s6-1 6-3V6M3 10c0 2 3 3 6 3s6-1 6-3" />
                    <path d="M16 10c3 0 5 1 5 3v6c0 2-3 3-6 3-2 0-4-.5-5-1.5M15 17c3 0 6-1 6-3" />
                  </svg>
                </span>
                <h3>{{ 'enrollment.feeSummary' | transloco }}</h3>
              </div>
              <div class="er-rows">
                <div class="er-row">
                  <span class="er-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <rect x="3" y="6" width="18" height="15" rx="2" />
                      <path d="M3 9V5a2 2 0 0 1 2-2h13m3 10h-6a2 2 0 0 0 0 4h6m-6-2h.01" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.classFeeLabel' | transloco }}</span>
                  <strong>{{ classIdParam() ? selectedBatchFee() : ('enrollment.classFeeValue' | transloco) }}</strong>
                </div>
                @if (classIdParam() && selectedBatchPricing(); as price) {
                  <div class="er-row">
                    <span>Teaching time</span>
                    <strong>{{ price.totalSessions }} sessions · {{ price.billableHours }} hours · {{ price.currency || 'LKR' }} {{ price.hourlyRate }}/hour</strong>
                  </div>
                  @if (price.periodStartsOn && price.periodEndsOn) {
                    <div class="er-row">
                      <span>Covered period</span>
                      <strong>{{ price.periodStartsOn }} – {{ price.periodEndsOn }}</strong>
                    </div>
                  }
                }
                <div class="er-row">
                  <span class="er-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M3 12 12 3h8l1 1v8l-9 9L3 12Z" />
                      <circle cx="17" cy="7" r="1" />
                    </svg>
                  </span>
                  <span>{{ 'enrollment.otherFeesLabel' | transloco }}</span>
                  <strong>{{ 'enrollment.otherFeesValue' | transloco }}</strong>
                </div>
              </div>
              <div class="er-total">
                <span>{{ 'enrollment.totalEstimated' | transloco }}</span>
                <strong>{{ classIdParam() ? selectedBatchFee() : ('enrollment.totalValue' | transloco) }}</strong>
              </div>
            </section>

            <label class="er-consent">
              <input
                type="checkbox"
                [checked]="consent()"
                (change)="toggleConsent($any($event.target).checked)"
              />
              <span>{{ 'enrollment.consentText' | transloco }}</span>
            </label>

            @if (consentError()) {
              <p class="er-error" role="alert">{{ 'enrollment.consentRequired' | transloco }}</p>
            }

            <button type="button" class="btn" [disabled]="!canContinue()" (click)="confirmEnrollment()">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="M2 10h20m-6 5h3" />
              </svg>
              {{ 'enrollment.choosePaymentBtn' | transloco }}
            </button>
          </div>
        }

        @case ('EN-03') {
          <div class="ec-confirmed">
            <div class="confirm-icon" aria-hidden="true">✓</div>
            <h2>{{ 'enrollment.confirmedTitle' | transloco }}</h2>
            <p>{{ 'enrollment.confirmedSub' | transloco }}</p>

            <div class="confirm-card">
              <div class="confirm-row">
                <span>{{ 'enrollment.classLabel' | transloco }}</span>
                <strong>{{ 'enrollment.classValue' | transloco }}</strong>
              </div>
              <div class="confirm-row">
                <span>{{ 'enrollment.teacherLabel' | transloco }}</span>
                <strong>{{ 'enrollment.teacherValue' | transloco }}</strong>
              </div>
              <div class="confirm-row">
                <span>{{ 'enrollment.batchLabel' | transloco }}</span>
                <strong>
                  {{ (selectedBatch() === 'weekday' ? 'enrollment.weekdayBatchFull' : 'enrollment.weekendBatchFull') | transloco }}
                </strong>
              </div>
              <div class="confirm-row">
                <span>{{ 'enrollment.referenceLabel' | transloco }}</span>
                <strong>DEMO-EN-2401</strong>
              </div>
            </div>

            <div class="confirm-actions">
              <a class="btn" routerLink="/student/classes">
                {{ 'enrollment.goToMyClasses' | transloco }}
              </a>
              <a class="btn secondary" routerLink="/student/payments" [queryParams]="{ screen: 'PY-04' }">
                {{ 'enrollment.viewReceipt' | transloco }}
              </a>
              <a class="btn secondary" routerLink="/student/payments" [queryParams]="{ screen: 'PY-01' }">
                Checkout preview (PY-01) →
              </a>
              <button type="button" class="btn secondary" (click)="step.set('EN-01')">
                {{ 'enrollment.enrollAnother' | transloco }}
              </button>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class EnrollmentPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiClient, { optional: true });
  readonly step = signal<EnrollmentStep>('EN-01');
  readonly selectedBatch = signal<BatchChoice>('weekday');
  readonly batchIdParam = signal<string | null>(null);
  readonly classIdParam = signal<string | null>(null);
  readonly classDetail = signal<PublicClassDetailDto | null>(null);
  readonly realBatches = signal<readonly PublicBatchDto[]>([]);
  readonly classSubjects = computed(() =>
    this.classDetail()?.subjects?.map((subject) => subject.name).join(', '),
  );
  readonly realBatch = computed(() =>
    this.realBatches().find((batch) => batch.id === this.batchIdParam()),
  );
  readonly selectedBatchPricing = signal<NonNullable<BatchPricingDto['pricing']> | null>(null);
  readonly selectedBatchDetails = signal<BatchPricingDto | null>(null);
  readonly selectedBatchFee = computed(() => {
    const pricing = this.selectedBatchPricing();
    return pricing ? `${pricing.currency ?? 'LKR'} ${pricing.calculatedFee}` : null;
  });
  readonly pricingError = signal('');
  private pricingRequest = 0;
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly canContinue = computed(() =>
    !this.classIdParam() || (!this.loading() && !this.loadError() && !!this.realBatch() && !!this.selectedBatchPricing()),
  );
  readonly consent = signal<boolean>(false);
  readonly consentError = signal<boolean>(false);

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const classId = typeof params['classId'] === 'string' ? params['classId'].trim() || null : null;
      const batchId = typeof params['batchId'] === 'string' ? params['batchId'].trim() || null : null;
      const screen = params['screen'];
      this.step.set(!classId && (screen === 'EN-02' || screen === 'EN-03') ? screen : 'EN-01');
      this.classIdParam.set(classId);
      this.batchIdParam.set(batchId);
      this.classDetail.set(null);
      this.realBatches.set([]);
      this.pricingRequest++;
      this.selectedBatchPricing.set(null);
      this.selectedBatchDetails.set(null);
      this.pricingError.set('');
      this.consent.set(false);
      this.loading.set(false);
      this.loadError.set('');
      if (classId) this.loadClassAndBatches(classId);
      else if (batchId) this.loadBatchPricing(batchId);
    });
  }

  private loadClassAndBatches(classId: string): void {
    if (!this.api) {
      this.loadError.set('Could not load class details.');
      return;
    }
    this.loading.set(true);
    this.loadError.set('');
    this.api.get<PublicClassDetailDto>(`/classes/${encodeURIComponent(classId)}`).subscribe({
      next: (cls) => {
        if (this.classIdParam() !== classId) return;
        this.classDetail.set(cls);
        this.api!.get<PublicBatchDto[]>(`/classes/${encodeURIComponent(classId)}/batches`).subscribe({
          next: (batches) => {
            if (this.classIdParam() !== classId) return;
            this.loading.set(false);
            this.realBatches.set(batches ?? []);
            const batch = this.realBatch();
            if (batch) this.selectRealBatch(batch.id);
            else this.batchIdParam.set(null);
          },
          error: () => {
            if (this.classIdParam() !== classId) return;
            this.loading.set(false);
            this.loadError.set('Could not load batches for this class.');
          },
        });
      },
      error: () => {
        if (this.classIdParam() !== classId) return;
        this.loading.set(false);
        this.loadError.set('Could not load class details.');
      },
    });
  }

  selectRealBatch(batchId: string): void {
    this.consent.set(false);
    this.consentError.set(false);
    this.batchIdParam.set(batchId);
    this.loadBatchPricing(batchId);
  }

  private loadBatchPricing(batchId: string): void {
    if (!this.api) return;
    const request = ++this.pricingRequest;
    this.selectedBatchPricing.set(null);
    this.selectedBatchDetails.set(null);
    this.pricingError.set('');
    this.api.get<BatchPricingDto>(`/batches/${encodeURIComponent(batchId)}`).subscribe({
      next: (res) => {
        if (request !== this.pricingRequest) return;
        this.selectedBatchDetails.set(res ?? null);
        if (res?.pricing?.isAvailable && res.pricing.calculatedFee != null) {
          this.selectedBatchPricing.set(res.pricing);
        } else {
          this.pricingError.set('Pricing is unavailable for this batch.');
        }
      },
      error: () => {
        if (request === this.pricingRequest) this.pricingError.set('Could not load batch pricing.');
      },
    });
  }

  selectBatch(batch: BatchChoice): void {
    this.selectedBatch.set(batch);
  }

  goToReview(): void {
    if (!this.canContinue()) return;
    this.consentError.set(false);
    this.step.set('EN-02');
  }

  toggleConsent(checked: boolean): void {
    this.consent.set(checked);
    if (checked) {
      this.consentError.set(false);
    }
  }

  confirmEnrollment(): void {
    if (!this.canContinue()) return;
    if (!this.consent()) {
      this.consentError.set(true);
      return;
    }
    this.consentError.set(false);
    const liveBatchId = this.batchIdParam();
    if (liveBatchId) {
      void this.router.navigate(['/student/payments'], {
        queryParams: { screen: 'PY-01', batchId: liveBatchId },
      });
      return;
    }
    this.step.set('EN-03');
  }
}
