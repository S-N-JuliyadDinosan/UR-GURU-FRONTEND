import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

export type PaymentStep =
  | 'PY-01'
  | 'PY-02'
  | 'PY-03'
  | 'PY-04'
  | 'PY-05'
  | 'PY-06'
  | 'RG-01'
  | 'RG-02'
  | 'RG-03';
type PaymentMethod = 'card' | 'bank' | 'wallet';

const VALID_STEPS: readonly PaymentStep[] = [
  'PY-01',
  'PY-02',
  'PY-03',
  'PY-04',
  'PY-05',
  'PY-06',
  'RG-01',
  'RG-02',
  'RG-03',
];

@Component({
  selector: 'ur-student-payments',
  imports: [FormsModule, RouterLink, TranslocoPipe],
  styleUrl: '../payments.styles.scss',
  template: `
    <div class="payments-page">
      <div class="a-kicker">{{ 'payments.kicker' | transloco }} · {{ step() }}</div>

      <nav class="py-tabs" aria-label="Payment screens">
        <button type="button" [class.on]="step() === 'PY-01'" (click)="step.set('PY-01')">
          {{ 'payments.tabCheckout' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-02'" (click)="step.set('PY-02')">
          {{ 'payments.tabStatus' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-04'" (click)="step.set('PY-04')">
          {{ 'payments.tabReceipt' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-05'" (click)="step.set('PY-05')">
          {{ 'payments.tabHistory' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-06'" (click)="step.set('PY-06')">
          Billing (PY-06)
        </button>
        <button
          type="button"
          [class.on]="step() === 'RG-01' || step() === 'RG-02' || step() === 'RG-03'"
          (click)="step.set('RG-01')"
        >
          Change / Refund (RG)
        </button>
      </nav>

      @switch (step()) {
        @case ('PY-01') {
          <div class="payment-method-page">
            <div class="pm-intro">
              <h2>
                {{ 'payments.chooseMethodPrefix' | transloco }}
                <span>{{ 'payments.chooseMethodHighlight' | transloco }}</span>
              </h2>
              <p>{{ 'payments.chooseMethodSub' | transloco }}</p>
            </div>

            <div class="pm-notice">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6m0-10h.01" />
              </svg>
              <p>{{ 'payments.demoNotice' | transloco }}</p>
            </div>

            <section class="pm-card">
              <div class="pm-card-header">
                <span class="pm-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="m2 9 10-5 10 5-10 5L2 9Z" />
                    <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
                  </svg>
                </span>
                <h3>{{ 'payments.classDetails' | transloco }}</h3>
              </div>
              <div class="pm-rows">
                <div class="pm-row">
                  <span class="pm-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M12 6.5c-2.7-1.8-5.8-2-9-1v13c3.2-1 6.3-.8 9 1 2.7-1.8 5.8-2 9-1v-13c-3.2-1-6.3-.8-9 1Z" />
                      <path d="M12 6.5v13" />
                    </svg>
                  </span>
                  <span>{{ 'payments.classLabel' | transloco }}</span>
                  <strong>{{ 'payments.classValue' | transloco }}</strong>
                </div>
                <div class="pm-row">
                  <span class="pm-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3" />
                    </svg>
                  </span>
                  <span>{{ 'payments.feePeriodLabel' | transloco }}</span>
                  <strong>{{ 'payments.feePeriodValue' | transloco }}</strong>
                </div>
                <div class="pm-row">
                  <span class="pm-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <rect x="3" y="6" width="18" height="15" rx="2" />
                      <path d="M3 9V5a2 2 0 0 1 2-2h13m3 10h-6a2 2 0 0 0 0 4h6m-6-2h.01" />
                    </svg>
                  </span>
                  <span>{{ 'payments.subtotalLabel' | transloco }}</span>
                  <strong>LKR 1,500</strong>
                </div>
                <div class="pm-row">
                  <span class="pm-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v10M7 12h10" />
                    </svg>
                  </span>
                  <span>{{ 'payments.additionalFeesLabel' | transloco }}</span>
                  <strong>{{ 'payments.additionalFeesValue' | transloco }}</strong>
                </div>
              </div>
              <div class="pm-total">
                <span class="pm-total-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <ellipse cx="9" cy="6" rx="6" ry="3" />
                    <path d="M3 6v8c0 2 3 3 6 3s6-1 6-3V6M3 10c0 2 3 3 6 3s6-1 6-3" />
                  </svg>
                </span>
                <span>{{ 'payments.exampleTotal' | transloco }}</span>
                <strong>LKR 1,500</strong>
              </div>
            </section>

            <section class="pm-card">
              <div class="pm-card-header">
                <span class="pm-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M2 10h20m-6 5h3" />
                  </svg>
                </span>
                <h3>{{ 'payments.paymentOptions' | transloco }}</h3>
              </div>
              <div class="pm-options-body">
                <div class="pm-choice-group" role="radiogroup" [attr.aria-label]="'payments.paymentOptions' | transloco">
                  <button
                    type="button"
                    class="pm-choice"
                    [class.on]="selectedMethod() === 'card'"
                    role="radio"
                    [attr.aria-checked]="selectedMethod() === 'card'"
                    (click)="selectedMethod.set('card')"
                  >
                    <span class="pm-radio" aria-hidden="true"></span>
                    <span class="pm-choice-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <path d="M2 10h20m-6 5h3" />
                      </svg>
                    </span>
                    <span class="pm-choice-copy">
                      <strong>{{ 'payments.cardTitle' | transloco }}</strong>
                      <span>{{ 'payments.cardDesc' | transloco }}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    class="pm-choice"
                    [class.on]="selectedMethod() === 'bank'"
                    role="radio"
                    [attr.aria-checked]="selectedMethod() === 'bank'"
                    (click)="selectedMethod.set('bank')"
                  >
                    <span class="pm-radio" aria-hidden="true"></span>
                    <span class="pm-choice-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="m2 9 10-6 10 6H2Zm2 12h16M5 10v9m5-9v9m4-9v9m5-9v9" />
                      </svg>
                    </span>
                    <span class="pm-choice-copy">
                      <strong>{{ 'payments.bankTitle' | transloco }}</strong>
                      <span>{{ 'payments.bankDesc' | transloco }}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    class="pm-choice"
                    [class.on]="selectedMethod() === 'wallet'"
                    role="radio"
                    [attr.aria-checked]="selectedMethod() === 'wallet'"
                    (click)="selectedMethod.set('wallet')"
                  >
                    <span class="pm-radio" aria-hidden="true"></span>
                    <span class="pm-choice-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <rect x="3" y="6" width="18" height="15" rx="2" />
                        <path d="M3 9V5a2 2 0 0 1 2-2h13m3 10h-6a2 2 0 0 0 0 4h6m-6-2h.01" />
                      </svg>
                    </span>
                    <span class="pm-choice-copy">
                      <strong>{{ 'payments.walletTitle' | transloco }}</strong>
                      <span>{{ 'payments.walletDesc' | transloco }}</span>
                    </span>
                  </button>
                </div>

                <button type="button" class="btn" (click)="step.set('PY-02')">
                  {{ 'payments.proceedBtn' | transloco }}
                </button>
              </div>
            </section>
          </div>
        }

        @case ('PY-02') {
          <div class="payment-status-page">
            <section class="ps-hero">
              <div class="ps-visual" aria-hidden="true">
                <svg class="ps-card-art" viewBox="0 0 150 100">
                  <defs>
                    <linearGradient id="psCard" x2="1" y2="1">
                      <stop stop-color="#89c9ff" />
                      <stop offset="1" stop-color="#3376ed" />
                    </linearGradient>
                  </defs>
                  <rect x="10" y="11" width="130" height="78" rx="13" fill="url(#psCard)" />
                  <path d="M10 32h130v13H10z" fill="#126de8" />
                  <rect x="23" y="59" width="38" height="12" rx="4" fill="#d8edff" />
                  <rect x="23" y="78" width="57" height="5" rx="2.5" fill="#b5d8ff" opacity=".8" />
                </svg>
                <span class="ps-visual-spinner"></span>
              </div>
              <h2>
                {{ 'payments.checkingTitlePrefix' | transloco }}
                <span>{{ 'payments.checkingTitleHighlight' | transloco }}</span>
              </h2>
              <p>{{ 'payments.checkingSub' | transloco }}</p>
            </section>

            <div class="ps-notice">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6m0-10h.01" />
              </svg>
              <p>{{ 'payments.gatewayNotice' | transloco }}</p>
            </div>

            <div class="ps-awaiting" role="status">
              <span class="ps-mini-spinner" aria-hidden="true"></span>
              <span>{{ 'payments.awaitingConfirm' | transloco }}</span>
            </div>

            <section class="ps-summary">
              <div class="ps-summary-header">
                <span class="ps-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 3h11l3 3v15l-3-2-3 2-3-2-3 2-2-2V3Z" />
                    <path d="M15 3v5h4M8 10h8m-8 4h8" />
                  </svg>
                </span>
                <h3>{{ 'payments.txSummary' | transloco }}</h3>
              </div>
              <div class="ps-summary-rows">
                <div class="ps-row">
                  <span class="ps-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                  </span>
                  <span>{{ 'payments.statusLabel' | transloco }}</span>
                  <strong class="ps-state">{{ 'payments.statusPending' | transloco }}</strong>
                </div>
                <div class="ps-row">
                  <span class="ps-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <ellipse cx="9" cy="6" rx="6" ry="3" />
                      <path d="M3 6v8c0 2 3 3 6 3s6-1 6-3V6" />
                    </svg>
                  </span>
                  <span>{{ 'payments.amountLabel' | transloco }}</span>
                  <strong>LKR 1,500</strong>
                </div>
                <div class="ps-row">
                  <span class="ps-row-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M3 12 12 3h8l1 1v8l-9 9L3 12Z" />
                      <circle cx="17" cy="7" r="1" />
                    </svg>
                  </span>
                  <span>{{ 'payments.refLabel' | transloco }}</span>
                  <strong>DEMO-PY-5631</strong>
                </div>
              </div>
            </section>

            <div class="stack-actions">
              <button type="button" class="btn" (click)="step.set('PY-03')">
                {{ 'payments.checkResultBtn' | transloco }}
              </button>
              <button type="button" class="btn secondary" (click)="step.set('PY-01')">
                {{ 'payments.backToMethod' | transloco }}
              </button>
            </div>
            <p class="ps-disclaimer">{{ 'payments.disclaimer' | transloco }}</p>
          </div>
        }

        @case ('PY-03') {
          <div class="payment-result-page">
            <section class="pr-hero">
              <div class="pr-success-art" aria-hidden="true">
                <svg viewBox="0 0 90 90">
                  <path d="M20 46 38 63 71 27" />
                </svg>
                <span class="pr-spark pr-spark-one"></span>
                <span class="pr-spark pr-spark-two"></span>
                <span class="pr-spark pr-spark-three"></span>
              </div>
              <h2>{{ 'payments.successTitle' | transloco }}</h2>
            </section>

            <section class="pr-summary">
              <span class="pr-example-badge">{{ 'payments.exampleVerified' | transloco }}</span>
              <div class="pr-row">
                <span>{{ 'payments.classLabel' | transloco }}</span>
                <strong>{{ 'payments.classValue' | transloco }}</strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.paidAmountLabel' | transloco }}</span>
                <strong>LKR 1,500</strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.paymentRefLabel' | transloco }}</span>
                <strong>DEMO-PY-5631</strong>
              </div>
            </section>

            <div class="pr-actions">
              <a class="btn" routerLink="/student/classes/cls-math-12-active">
                {{ 'payments.openClassBtn' | transloco }}
              </a>
              <button type="button" class="btn secondary" (click)="step.set('PY-04')">
                {{ 'payments.viewReceiptBtn' | transloco }}
              </button>
            </div>
          </div>
        }

        @case ('PY-04') {
          <div>
            <div class="pm-intro">
              <h2>{{ 'payments.receiptTitle' | transloco }}</h2>
              <p>{{ 'payments.receiptSub' | transloco }}</p>
            </div>

            <section class="receipt-card">
              <div class="receipt-head">
                <img src="/assets/ur-guru-logo-clean.png" alt="UR GURU" />
                <h3>{{ 'payments.receiptTitle' | transloco }}</h3>
                <span class="badge-pill">{{ 'payments.demoReceiptBadge' | transloco }}</span>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.receiptNoLabel' | transloco }}</span>
                <strong>DEMO-RC-2401</strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.courseLabel' | transloco }}</span>
                <strong>{{ 'payments.classValue' | transloco }}</strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.periodLabel' | transloco }}</span>
                <strong>{{ 'payments.feePeriodValue' | transloco }}</strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.methodLabel' | transloco }}</span>
                <strong>
                  {{ (selectedMethod() === 'card' ? 'payments.cardTitle' : selectedMethod() === 'bank' ? 'payments.bankTitle' : 'payments.walletTitle') | transloco }}
                </strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.classFeeLabel' | transloco }}</span>
                <strong>LKR 1,500</strong>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.totalLabel' | transloco }}</span>
                <strong>LKR 1,500</strong>
              </div>
            </section>

            <button type="button" class="btn secondary" (click)="step.set('PY-05')">
              {{ 'payments.paymentHistoryBtn' | transloco }}
            </button>
          </div>
        }

        @case ('PY-05') {
          <div>
            <div class="pm-intro">
              <h2>{{ 'payments.historyTitle' | transloco }}</h2>
              <p>{{ 'payments.historySub' | transloco }}</p>
            </div>

            <article class="history-card">
              <div class="history-top">
                <div>
                  <b>{{ 'payments.classValue' | transloco }} · {{ 'payments.feePeriodValue' | transloco }}</b>
                  <small>Demo reference: 5631</small>
                </div>
                <span class="badge-pill green">{{ 'payments.statusCompleted' | transloco }}</span>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.amountLabel' | transloco }}</span>
                <strong>LKR 1,500</strong>
              </div>
              <button type="button" class="link-btn" (click)="step.set('PY-04')">
                {{ 'payments.viewReceiptBtn' | transloco }} →
              </button>
            </article>

            <article class="history-card">
              <div class="history-top">
                <div>
                  <b>Biology · Grade 12 Trial</b>
                  <small>Demo reference: 5632</small>
                </div>
                <span class="badge-pill warn">{{ 'payments.statusPending' | transloco }}</span>
              </div>
              <div class="pr-row">
                <span>{{ 'payments.amountLabel' | transloco }}</span>
                <strong>LKR 0</strong>
              </div>
            </article>

            <button type="button" class="btn secondary" (click)="step.set('PY-06')">
              Billing &amp; renewal (PY-06) →
            </button>
          </div>
        }

        @case ('PY-06') {
          <div>
            <div class="pm-intro">
              <h2>Class <span>billing</span></h2>
              <p>Understand the current fee period, renewal options, and cancellation rules.</p>
            </div>

            <section class="receipt-card">
              <div class="pr-row">
                <span>Class</span>
                <strong>{{ 'payments.classValue' | transloco }}</strong>
              </div>
              <div class="pr-row">
                <span>Billing model</span>
                <strong>Pay per course / class</strong>
              </div>
              <div class="pr-row">
                <span>Current period</span>
                <strong>Monthly · Sample</strong>
              </div>
              <div class="pr-row">
                <span>Next payment</span>
                <strong>Student confirmation required</strong>
              </div>
            </section>

            <div class="pm-notice">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6m0-10h.01" />
              </svg>
              <p>Next-period fees and refund terms are always shown clearly before any new charge.</p>
            </div>

            <div class="stack-actions">
              <a class="btn" routerLink="/student/continuation" [queryParams]="{ screen: 'CM-01' }">
                Review continuation →
              </a>
              <button type="button" class="btn secondary" (click)="step.set('RG-01')">
                Change or cancel class →
              </button>
              <button type="button" class="btn secondary" (click)="step.set('PY-05')">
                Payment history
              </button>
            </div>
          </div>
        }

        @case ('RG-01') {
          <div>
            <div class="pm-intro">
              <h2>Change or <span>cancel class</span></h2>
              <p>Review your active enrollment and choose how you would like to proceed.</p>
            </div>

            <section class="receipt-card">
              <div class="pr-row">
                <span>Class</span>
                <strong>{{ 'payments.classValue' | transloco }}</strong>
              </div>
              <div class="pr-row">
                <span>Teacher</span>
                <strong>Ms. Nirmala S.</strong>
              </div>
              <div class="pr-row">
                <span>Status</span>
                <strong>Active · Sample</strong>
              </div>
            </section>

            <h3 class="rg-section-title">What would you like to do?</h3>
            <div class="pm-choice-group" role="radiogroup" aria-label="Change or cancel action">
              <button
                type="button"
                role="radio"
                class="pm-choice"
                [class.on]="changeAction() === 'switch'"
                [attr.aria-checked]="changeAction() === 'switch'"
                (click)="changeAction.set('switch')"
              >
                <span class="pm-radio" aria-hidden="true"></span>
                <span class="pm-choice-copy">
                  <strong>Switch teacher or batch</strong>
                  <span>Subject to seat availability and transfer policy</span>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                class="pm-choice"
                [class.on]="changeAction() === 'cancel'"
                [attr.aria-checked]="changeAction() === 'cancel'"
                (click)="changeAction.set('cancel')"
              >
                <span class="pm-radio" aria-hidden="true"></span>
                <span class="pm-choice-copy">
                  <strong>Cancel future enrollment</strong>
                  <span>Stops upcoming renewals; refund eligibility follows policy</span>
                </span>
              </button>
            </div>

            <div class="pm-notice">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6m0-10h.01" />
              </svg>
              <p>Timing, refund eligibility, and teacher-switch conditions are evaluated against platform policy.</p>
            </div>

            <div class="stack-actions">
              <button type="button" class="btn" (click)="goToRefundForm()">
                Continue request →
              </button>
              <button type="button" class="btn secondary" (click)="step.set('PY-06')">
                Back to billing
              </button>
            </div>
          </div>
        }

        @case ('RG-02') {
          <div>
            <div class="pm-intro">
              <h2>Refund / <span>cancellation request</span></h2>
              <p>Provide the details required for operations review.</p>
            </div>

            <section class="receipt-card">
              <div class="pr-row">
                <span>Enrollment</span>
                <strong>DEMO-EN-2401</strong>
              </div>
              <div class="pr-row">
                <span>Payment reference</span>
                <strong>DEMO-PY-5631</strong>
              </div>
              <div class="pr-row">
                <span>Refund eligibility</span>
                <strong>Requires policy evaluation</strong>
              </div>
            </section>

            <h3 class="rg-section-title">Select a reason *</h3>
            <div class="pm-choice-group" role="radiogroup" aria-label="Refund or cancellation reason">
              @for (reason of refundReasons; track reason) {
                <button
                  type="button"
                  role="radio"
                  class="pm-choice"
                  [class.on]="refundReason() === reason"
                  [attr.aria-checked]="refundReason() === reason"
                  (click)="selectRefundReason(reason)"
                >
                  <span class="pm-radio" aria-hidden="true"></span>
                  <span class="pm-choice-copy">
                    <strong>{{ reason }}</strong>
                  </span>
                </button>
              }
            </div>

            <label class="rg-section-title" for="rgNotes" style="display:block;">
              Additional information
            </label>
            <textarea
              id="rgNotes"
              class="rg-textarea"
              rows="3"
              placeholder="Explain why you are requesting a change or refund…"
              [(ngModel)]="refundNote"
            ></textarea>

            @if (refundError()) {
              <p class="rg-error" role="alert">{{ refundError() }}</p>
            }

            <p class="ps-disclaimer" style="margin-bottom: 12px;">
              Submitting a request does not trigger an automatic reversal; all requests undergo operations review.
            </p>

            <div class="stack-actions">
              <button type="button" class="btn" (click)="submitRefundRequest()">
                Submit request →
              </button>
              <button type="button" class="btn secondary" (click)="step.set('RG-01')">
                ← Back
              </button>
            </div>
          </div>
        }

        @case ('RG-03') {
          <div>
            <div class="pm-intro">
              <h2>Request <span>status</span></h2>
              <p>Track your change, cancellation, or refund request.</p>
            </div>

            <section class="receipt-card">
              <span class="badge-pill warn" style="margin-bottom: 10px;">Under review</span>
              <div class="pr-row">
                <span>Request ID</span>
                <strong>DEMO-RG-0392</strong>
              </div>
              <div class="pr-row">
                <span>Enrollment</span>
                <strong>{{ 'payments.classValue' | transloco }}</strong>
              </div>
              <div class="pr-row">
                <span>Reason</span>
                <strong>{{ refundReason() || 'Teacher / schedule change' }}</strong>
              </div>
              <div class="pr-row">
                <span>Next step</span>
                <strong>Operations review</strong>
              </div>
            </section>

            <h3 class="rg-section-title">Status history</h3>
            <div class="rg-timeline">
              <div class="rg-timeitem">
                <span class="rg-dot" aria-hidden="true"></span>
                <div>
                  <b>Request submitted</b>
                  <small>Recorded for review</small>
                </div>
              </div>
              <div class="rg-timeitem">
                <span class="rg-dot" aria-hidden="true"></span>
                <div>
                  <b>Awaiting operations evaluation</b>
                  <small>Final outcome depends on verified attendance and refund policy.</small>
                </div>
              </div>
            </div>

            <div class="stack-actions">
              <a class="btn secondary" routerLink="/student/support" [queryParams]="{ screen: 'SP-02' }">
                Contact support
              </a>
              <button type="button" class="btn secondary" (click)="step.set('PY-05')">
                Back to payment history
              </button>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class PaymentsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);

  readonly step = signal<PaymentStep>('PY-01');
  readonly selectedMethod = signal<PaymentMethod>('card');
  readonly changeAction = signal<'switch' | 'cancel'>('switch');
  readonly refundReasons = ['Teacher / schedule change', 'Unable to attend', 'Other reason'];
  readonly refundReason = signal<string>('');
  readonly refundError = signal<string>('');
  refundNote = '';

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen') as PaymentStep | null;
      if (sc && VALID_STEPS.includes(sc)) {
        this.step.set(sc);
      }
    });
  }

  goToRefundForm(): void {
    this.refundError.set('');
    this.step.set('RG-02');
  }

  selectRefundReason(reason: string): void {
    this.refundReason.set(reason);
    this.refundError.set('');
  }

  submitRefundRequest(): void {
    if (!this.refundReason()) {
      this.refundError.set('Select a reason for the request.');
      return;
    }
    this.refundError.set('');
    this.step.set('RG-03');
  }
}
