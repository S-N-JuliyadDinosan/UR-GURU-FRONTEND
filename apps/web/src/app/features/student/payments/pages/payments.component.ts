import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { PayHereCheckoutService } from '@ur/integrations/payhere/payhere-checkout';
import {
  CheckoutOrderDetailResponse,
  PaymentReceiptResponse,
  PaymentStatusResponse,
  StudentPaymentHistoryItemDto,
  StudentPaymentsApiService,
  StudentRefundItemResponse,
  extractPaymentApiError,
} from '../services/student-payments-api.service';

type PaymentTab = 'PY-01' | 'PY-02' | 'PY-04' | 'PY-05' | 'PY-06';

@Component({
  standalone: true,
  selector: 'ur-student-payments',
  imports: [CommonModule, FormsModule, RouterLink, TranslocoPipe],
  styleUrl: '../payments.styles.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="payments-page">
      <div class="a-kicker">{{ 'payments.kicker' | transloco }} · {{ step() }}</div>

      <nav class="py-tabs" aria-label="Payment screens">
        <button type="button" [class.on]="step() === 'PY-01'" (click)="selectTab('PY-01')">
          {{ 'payments.tabCheckout' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-02'" (click)="selectTab('PY-02')">
          {{ 'payments.tabStatus' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-04'" (click)="selectTab('PY-04')">
          {{ 'payments.tabReceipt' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-05'" (click)="selectTab('PY-05')">
          {{ 'payments.tabHistory' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'PY-06'" (click)="selectTab('PY-06')">
          Refunds
        </button>
      </nav>

      @if (!isLiveStudent()) {
        <div class="py-alert warn" role="status">
          <strong>Live Student session required:</strong>
          Sign in with a verified Student account to create checkout orders, pay via PayHere Sandbox, view receipts, or submit manual refund requests.
        </div>
      } @else {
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

              @if (cancelledBanner()) {
                <div class="py-alert warn" role="status">
                  PayHere Hosted Checkout was exited before payment completion. No paid access was granted. You may retry while your seat reservation remains active.
                </div>
              }

              @if (checkoutError()) {
                <div class="py-alert error" role="alert">{{ checkoutError() }}</div>
              }

              @if (loadingOrder()) {
                <div class="py-alert" role="status">Loading server price snapshot and seat reservation...</div>
              } @else if (!activeOrder()) {
                <section class="pm-card">
                  <div class="pm-card-header">
                    <h3>Create Batch Checkout Order</h3>
                  </div>
                  <div style="padding: 14px; display: grid; gap: 10px;">
                    <p style="margin: 0; font-size: 13px; color: #536784;">
                      Select a class batch from Teacher Discovery, or enter an eligible Batch ID to reserve a seat and compute the authoritative fee.
                    </p>
                    <input
                      type="text"
                      class="py-input"
                      placeholder="Batch ID (GUID)"
                      [(ngModel)]="batchIdInput"
                      aria-label="Batch ID"
                    />
                    <button
                      type="button"
                      class="btn"
                      [disabled]="creatingOrder() || !batchIdInput.trim()"
                      (click)="createCheckoutFromInput()"
                    >
                      {{ creatingOrder() ? 'Reserving seat & calculating fee...' : 'Create Checkout Order →' }}
                    </button>
                  </div>
                </section>
              } @else {
                @let ord = activeOrder()!;
                <section class="pm-card">
                  <div class="pm-card-header" style="justify-content: space-between; flex-wrap: wrap;">
                    <h3>{{ 'payments.classDetails' | transloco }}</h3>
                    <span class="py-hold-pill" [class.expired]="isHoldExpired()">
                      @if (ord.status === 'Paid') {
                        Paid · Confirmed
                      } @else if (isHoldExpired()) {
                        Seat hold expired
                      } @else {
                        Seat reserved · {{ formattedHoldRemaining() }} left
                      }
                    </span>
                  </div>

                  <div class="pm-rows">
                    <div class="pm-row">
                      <span>{{ 'payments.classLabel' | transloco }}</span>
                      <strong>{{ ord.classTitle }} ({{ ord.batchName }})</strong>
                    </div>
                    <div class="pm-row">
                      <span>Teacher / Medium</span>
                      <strong>{{ ord.teacherName || 'Verified Tutor' }} · Grade {{ ord.grade }} ({{ ord.medium }})</strong>
                    </div>
                    <div class="pm-row">
                      <span>Access Period</span>
                      <strong>{{ ord.accessStartsOn || '—' }} to {{ ord.accessEndsOn || '—' }}</strong>
                    </div>
                    @for (item of ord.lineItems; track item.description) {
                      <div class="pm-row">
                        <span>Tuition ({{ item.billableHours | number:'1.1-2' }} hrs × {{ item.currencyCode }} {{ item.hourlyRate | number:'1.2-2' }} · {{ item.totalSessions }} sessions)</span>
                        <strong>{{ item.currencyCode }} {{ item.lineAmount | number:'1.2-2' }}</strong>
                      </div>
                    }
                    <div class="pm-row">
                      <span>Platform / Gateway Fees</span>
                      <strong>{{ ord.currencyCode }} {{ ord.platformFeeAmount | number:'1.2-2' }}</strong>
                    </div>
                    <div class="pm-row">
                      <span>Applicable Taxes</span>
                      <strong>{{ ord.currencyCode }} {{ ord.taxAmount | number:'1.2-2' }}</strong>
                    </div>
                  </div>

                  <div class="pm-total">
                    <span>Total Payable ({{ ord.currencyCode }})</span>
                    <strong>{{ ord.currencyCode }} {{ ord.totalAmount | number:'1.2-2' }}</strong>
                  </div>

                  <div class="py-terms-box" role="note">
                    <strong>Refund & Cancellation Terms {{ ord.refundPolicyApproved ? '' : '(Policy Pending Sign-Off)' }}:</strong>
                    <div>{{ ord.refundTerms }}</div>
                  </div>

                  <div style="padding: 0 14px 14px; display: grid; gap: 12px;">
                    @if (ord.status === 'Pending' && !isHoldExpired()) {
                      @if (ord.localSimulationAvailable) {
                        <div class="py-demo-box" role="region" aria-label="Local demo payment simulation">
                          <div class="py-demo-head">
                            <span class="badge-pill demo">Demo payment · no money charged</span>
                            <span class="py-demo-hint">Local Development Simulator</span>
                          </div>
                          <div class="py-demo-card" aria-label="Sample masked payment card">
                            <div>
                              <small>Sample Card (Read-only)</small>
                              <strong>•••• •••• •••• 4242</strong>
                            </div>
                            <span>DEMO</span>
                          </div>
                          <button
                            type="button"
                            class="btn"
                            [disabled]="simulatingPayment() || initiatingPayment()"
                            (click)="simulateLocalPayment()"
                          >
                            {{ simulatingPayment() ? 'Simulating payment...' : 'Simulate successful payment →' }}
                          </button>
                        </div>
                      }
                      <button
                        type="button"
                        [class]="ord.localSimulationAvailable ? 'btn secondary' : 'btn'"
                        [disabled]="initiatingPayment() || simulatingPayment()"
                        (click)="proceedToPayHere()"
                      >
                        {{ initiatingPayment() ? 'Preparing PayHere Sandbox Checkout...' : 'Pay via PayHere Hosted Checkout (Sandbox) →' }}
                      </button>
                    } @else if (ord.status === 'Paid' && ord.latestPaymentId) {
                      <button type="button" class="btn secondary" (click)="openPaymentStatus(ord.latestPaymentId)">
                        View Verified Payment Status →
                      </button>
                    } @else {
                      <button
                        type="button"
                        class="btn secondary"
                        [disabled]="creatingOrder()"
                        (click)="recreateExpiredOrder(ord.batchId)"
                      >
                        Reserve New Seat & Refresh Order →
                      </button>
                    }
                  </div>
                </section>
              }
            </div>
          }

          @case ('PY-02') {
            <div class="payment-status-page">
              <div class="pm-intro">
                <h2>
                  {{ 'payments.checkingTitlePrefix' | transloco }}
                  <span>{{ 'payments.checkingTitleHighlight' | transloco }}</span>
                </h2>
                <p>Class access is granted strictly from server-verified PayHere webhook confirmation, never from browser return parameters.</p>
              </div>

              @if (statusError()) {
                <div class="py-alert error" role="alert">{{ statusError() }}</div>
              }

              @if (loadingStatus()) {
                <div class="py-alert" role="status">Checking authoritative payment state on the server...</div>
              } @else if (!paymentStatus()) {
                <div class="py-alert">
                  No payment selected yet. Open Payment History or initiate a checkout order first.
                </div>
              } @else {
                @let st = paymentStatus()!;
                @if (st.reconciliationRequired) {
                  <div class="py-alert warn" role="alert">
                    <strong>Manual Reconciliation Required:</strong>
                    {{ st.reconciliationReason || 'Payment arrived after the seat hold expired or capacity filled. Operations has been alerted.' }}
                  </div>
                } @else if (st.paymentStatus === 'Completed' && st.enrollmentActive) {
                  <div class="py-alert ok" role="status">
                    @if (st.isSimulated || st.providerName === 'LocalDemoSimulator') {
                      <strong>Simulated Payment & Enrollment Confirmed:</strong>
                      Demo payment completed (no money charged). Your batch seat is confirmed and class access is active.
                    } @else {
                      <strong>Verified Paid & Enrolled:</strong> Your batch seat is confirmed and class access is active.
                    }
                  </div>
                } @else if (st.paymentStatus === 'Pending') {
                  <div class="py-alert warn" role="status">
                    <strong>Awaiting PayHere Webhook Verification:</strong> Browser return alone does not activate enrollment. Click Refresh Status once PayHere notifies the server.
                  </div>
                } @else {
                  <div class="py-alert error" role="status">
                    <strong>Payment {{ st.paymentStatus }}:</strong> No class access was granted ({{ st.orderStatus }}).
                  </div>
                }

                <section class="ps-summary">
                  <div class="ps-summary-header">
                    <h3>{{ 'payments.txSummary' | transloco }}</h3>
                  </div>
                  <div class="ps-summary-rows">
                    <div class="ps-row">
                      <span>Class / Batch</span>
                      <strong>{{ st.classTitle }} · {{ st.batchName }}</strong>
                    </div>
                    <div class="ps-row">
                      <span>Payment Status</span>
                      <strong>{{ st.paymentStatus }} (Order: {{ st.orderStatus }})</strong>
                    </div>
                    <div class="ps-row">
                      <span>Enrollment Active</span>
                      <strong>{{ st.enrollmentActive ? 'Yes' : 'No' }}</strong>
                    </div>
                    <div class="ps-row">
                      <span>{{ 'payments.amountLabel' | transloco }}</span>
                      <strong>{{ st.currencyCode }} {{ st.amount | number:'1.2-2' }}</strong>
                    </div>
                    <div class="ps-row">
                      <span>Provider Reference</span>
                      <strong>{{ st.providerName }} · {{ st.providerTransactionId }}</strong>
                    </div>
                  </div>
                </section>

                <div class="py-inline-actions">
                  <button type="button" class="btn secondary" (click)="openPaymentStatus(st.paymentId)">
                    Refresh Status
                  </button>
                  @if (st.paymentStatus === 'Completed' || st.paymentStatus === 'Refunded') {
                    <button type="button" class="btn" (click)="openReceipt(st.paymentId)">
                      {{ 'payments.viewReceiptBtn' | transloco }}
                    </button>
                  }
                  @if (st.enrollmentActive) {
                    <a class="btn secondary" routerLink="/student/classes">
                      Go to My Classes →
                    </a>
                  }
                </div>
              }
            </div>
          }

          @case ('PY-04') {
            <div>
              <div class="pm-intro">
                <h2>{{ 'payments.receiptTitle' | transloco }}</h2>
                <p>{{ 'payments.receiptSub' | transloco }}</p>
              </div>

              @if (receiptError()) {
                <div class="py-alert error" role="alert">{{ receiptError() }}</div>
              }

              @if (loadingReceipt()) {
                <div class="py-alert" role="status">Loading verified transaction receipt...</div>
              } @else if (!receipt()) {
                <div class="py-alert">Select a completed payment from Payment History to view its receipt.</div>
              } @else {
                @let rc = receipt()!;
                <section class="receipt-card">
                  <div class="receipt-head">
                    <h3>{{ 'payments.receiptTitle' | transloco }}</h3>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">
                      @if (rc.isSimulated || rc.providerName === 'LocalDemoSimulator') {
                        <span class="badge-pill demo">Simulated (Demo)</span>
                      }
                      <span class="badge-pill green">{{ rc.paymentStatus }}</span>
                    </div>
                  </div>
                  @if (rc.isSimulated || rc.providerName === 'LocalDemoSimulator') {
                    <div class="py-alert warn" role="note" style="margin: 10px 14px 0;">
                      Demo payment · no money charged. Recorded for local Development walkthroughs.
                    </div>
                  }
                  <div class="pr-row">
                    <span>{{ 'payments.receiptNoLabel' | transloco }}</span>
                    <strong>{{ rc.receiptNumber }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>Student</span>
                    <strong>{{ rc.studentName }} ({{ rc.studentEmail }})</strong>
                  </div>
                  <div class="pr-row">
                    <span>{{ 'payments.courseLabel' | transloco }}</span>
                    <strong>{{ rc.classTitle }} · {{ rc.batchName }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>{{ 'payments.periodLabel' | transloco }}</span>
                    <strong>{{ rc.accessStartsOn || '—' }} to {{ rc.accessEndsOn || '—' }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>{{ 'payments.methodLabel' | transloco }}</span>
                    <strong>{{ rc.providerName }}{{ rc.providerMethod ? ' (' + rc.providerMethod + ')' : '' }} · {{ rc.providerTransactionId }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>Billable Tuition ({{ rc.billableHours | number:'1.1-2' }} hrs × {{ rc.currencyCode }} {{ rc.hourlyRate | number:'1.2-2' }})</span>
                    <strong>{{ rc.currencyCode }} {{ rc.subtotalAmount | number:'1.2-2' }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>Platform Fee / Tax</span>
                    <strong>{{ rc.currencyCode }} {{ rc.platformFeeAmount + rc.taxAmount | number:'1.2-2' }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>{{ 'payments.totalLabel' | transloco }}</span>
                    <strong>{{ rc.currencyCode }} {{ rc.totalAmount | number:'1.2-2' }}</strong>
                  </div>
                  <div class="pr-row">
                    <span>Paid At (UTC)</span>
                    <strong>{{ rc.paidAtUtc | date:'medium':'UTC' }} UTC</strong>
                  </div>
                </section>
                @if (receiptEnrollmentActive() || rc.paymentStatus === 'Completed') {
                  <a class="btn secondary" routerLink="/student/classes">Go to My Classes →</a>
                }
              }
            </div>
          }

          @case ('PY-05') {
            <div>
              <div class="pm-intro">
                <h2>{{ 'payments.historyTitle' | transloco }}</h2>
                <p>{{ 'payments.historySub' | transloco }}</p>
              </div>

              @if (historyError()) {
                <div class="py-alert error" role="alert">{{ historyError() }}</div>
              }
              @if (refundSuccessNote()) {
                <div class="py-alert ok" role="status">{{ refundSuccessNote() }}</div>
              }

              @if (loadingHistory()) {
                <div class="py-alert" role="status">Loading your order and payment history...</div>
              } @else if (historyItems().length === 0) {
                <div class="py-alert">No checkout orders or payments found yet.</div>
              } @else {
                @for (item of historyItems(); track item.orderId) {
                  <article class="history-card">
                    <div class="history-top">
                      <div>
                        <b>{{ item.classTitle }} · {{ item.batchName }}</b>
                        <small>
                          Order {{ item.orderId.slice(0, 8) }}
                          @if (item.providerTransactionId) {
                            · Ref {{ item.providerTransactionId }}
                          }
                        </small>
                      </div>
                      <span class="badge-pill" [class.green]="item.orderStatus === 'Paid'" [class.warn]="item.orderStatus !== 'Paid'">
                        {{ item.orderStatus }}{{ item.paymentStatus ? ' / ' + item.paymentStatus : '' }}
                      </span>
                    </div>

                    <div class="pr-row">
                      <span>{{ 'payments.amountLabel' | transloco }}</span>
                      <strong>{{ item.currencyCode }} {{ item.amount | number:'1.2-2' }}</strong>
                    </div>

                    @if (item.activeRefundStatus) {
                      <div class="pr-row">
                        <span>Manual Refund Status</span>
                        <strong>{{ item.activeRefundStatus }}</strong>
                      </div>
                    }

                    <div class="py-inline-actions">
                      @if (item.orderStatus === 'Pending') {
                        <button type="button" class="btn secondary" (click)="loadOrderById(item.orderId)">
                          Resume Checkout
                        </button>
                      }
                      @if (item.paymentId) {
                        <button type="button" class="btn secondary" (click)="openPaymentStatus(item.paymentId)">
                          Check Status
                        </button>
                      }
                      @if (item.receiptAvailable && item.paymentId) {
                        <button type="button" class="btn secondary" (click)="openReceipt(item.paymentId)">
                          {{ 'payments.viewReceiptBtn' | transloco }}
                        </button>
                      }
                      @if (item.canRequestRefund && item.paymentId) {
                        <button type="button" class="btn secondary" (click)="openRefundPrompt(item.paymentId)">
                          Request Manual Refund
                        </button>
                      }
                    </div>

                    @if (refundTargetPaymentId() === item.paymentId && item.paymentId) {
                      <div class="py-refund-box">
                        <strong>Request Full Manual Refund ({{ item.currencyCode }} {{ item.amount | number:'1.2-2' }})</strong>
                        <small style="color: #475569;">
                          Submitting a request records a case for Finance/Admin review. It does not automatically send money back.
                        </small>
                        <textarea
                          class="py-textarea"
                          [(ngModel)]="refundReasonInput"
                          placeholder="Explain why you are requesting a manual refund (5–500 characters)..."
                          aria-label="Refund reason"
                        ></textarea>
                        @if (refundSubmitError()) {
                          <div class="py-alert error" role="alert">{{ refundSubmitError() }}</div>
                        }
                        <div class="py-inline-actions">
                          <button
                            type="button"
                            class="btn"
                            [disabled]="submittingRefund() || refundReasonInput.trim().length < 5"
                            (click)="submitRefundRequest(item.paymentId)"
                          >
                            {{ submittingRefund() ? 'Submitting...' : 'Submit Refund Request' }}
                          </button>
                          <button type="button" class="btn secondary" [disabled]="submittingRefund()" (click)="cancelRefundPrompt()">
                            Cancel
                          </button>
                        </div>
                      </div>
                    }
                  </article>
                }
              }
            </div>
          }

          @case ('PY-06') {
            <div>
              <div class="pm-intro">
                <h2>My Refund Requests</h2>
                <p>Track manual refund requests and Finance review outcomes.</p>
              </div>

              @if (refundsListError()) {
                <div class="py-alert error" role="alert">{{ refundsListError() }}</div>
              }

              @if (loadingRefunds()) {
                <div class="py-alert" role="status">Loading your manual refund requests...</div>
              } @else if (refundItems().length === 0) {
                <div class="py-alert">You have not submitted any manual refund requests.</div>
              } @else {
                @for (rf of refundItems(); track rf.refundId) {
                  <article class="history-card">
                    <div class="history-top">
                      <div>
                        <b>{{ rf.classTitle }} · {{ rf.batchName }}</b>
                        <small>Requested {{ rf.createdAtUtc | date:'mediumDate' }}</small>
                      </div>
                      <span class="badge-pill" [class.green]="rf.status === 'Processed'" [class.warn]="rf.status !== 'Processed'">
                        {{ rf.status }}
                      </span>
                    </div>
                    <div class="pr-row">
                      <span>Amount</span>
                      <strong>{{ rf.currencyCode }} {{ rf.amount | number:'1.2-2' }}</strong>
                    </div>
                    <div class="pr-row">
                      <span>Your Reason</span>
                      <strong>{{ rf.reason }}</strong>
                    </div>
                    @if (rf.reviewReason) {
                      <div class="pr-row">
                        <span>Admin Decision Note</span>
                        <strong>{{ rf.reviewReason }}</strong>
                      </div>
                    }
                    @if (rf.externalReference) {
                      <div class="pr-row">
                        <span>Settlement Reference</span>
                        <strong>{{ rf.externalReference }}</strong>
                      </div>
                    }
                    <small style="display: block; margin-top: 8px; color: #64748b;">{{ rf.processingNote }}</small>
                  </article>
                }
              }
            </div>
          }
        }
      }
    </div>
  `,
})
export class PaymentsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(StudentPaymentsApiService);
  private readonly payhere = inject(PayHereCheckoutService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly step = signal<PaymentTab>('PY-01');

  // Checkout state
  batchIdInput = '';
  readonly loadingOrder = signal(false);
  readonly creatingOrder = signal(false);
  readonly initiatingPayment = signal(false);
  readonly simulatingPayment = signal(false);
  readonly checkoutError = signal<string | null>(null);
  readonly cancelledBanner = signal(false);
  readonly activeOrder = signal<CheckoutOrderDetailResponse | null>(null);
  readonly remainingHoldSeconds = signal(0);

  // Status state
  readonly loadingStatus = signal(false);
  readonly statusError = signal<string | null>(null);
  readonly paymentStatus = signal<PaymentStatusResponse | null>(null);

  // Receipt state
  readonly loadingReceipt = signal(false);
  readonly receiptError = signal<string | null>(null);
  readonly receipt = signal<PaymentReceiptResponse | null>(null);

  // History & refund request state
  readonly loadingHistory = signal(false);
  readonly historyError = signal<string | null>(null);
  readonly historyItems = signal<readonly StudentPaymentHistoryItemDto[]>([]);
  readonly refundTargetPaymentId = signal<string | null>(null);
  refundReasonInput = '';
  readonly submittingRefund = signal(false);
  readonly refundSubmitError = signal<string | null>(null);
  readonly refundSuccessNote = signal<string | null>(null);

  // Refunds list state
  readonly loadingRefunds = signal(false);
  readonly refundsListError = signal<string | null>(null);
  readonly refundItems = signal<readonly StudentRefundItemResponse[]>([]);

  private holdTimer: ReturnType<typeof setInterval> | null = null;
  private pendingOrderClientKey: string | null = null;

  readonly isHoldExpired = computed(() => {
    const ord = this.activeOrder();
    if (!ord) return false;
    if (ord.status === 'Paid') return false;
    return ord.status !== 'Pending' || this.remainingHoldSeconds() <= 0;
  });

  readonly formattedHoldRemaining = computed(() => {
    const total = Math.max(0, this.remainingHoldSeconds());
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.clearHoldTimer());
  }

  isLiveStudent(): boolean {
    if (this.session.previewRole()) return false;
    const cur = this.session.current();
    return Boolean(cur && cur.role === 'student');
  }

  receiptEnrollmentActive(): boolean {
    const status = this.paymentStatus();
    return !!status?.enrollmentActive && status.paymentId === this.receipt()?.paymentId;
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const screen = params['screen'];
      const gatewayStatus = params['status'];
      if (gatewayStatus === 'return' || gatewayStatus === 'cancel') {
        this.step.set('PY-02');
      } else if (screen === 'PY-01' || screen === 'PY-02' || screen === 'PY-04' || screen === 'PY-05' || screen === 'PY-06') {
        this.step.set(screen);
      } else if (screen === 'PY-03') {
        // Never display a static success screen from query params; always verify on PY-02
        this.step.set('PY-02');
      }

      this.cancelledBanner.set(gatewayStatus === 'cancel' || params['cancelled'] === '1' || params['cancelled'] === 'true');

      if (!this.isLiveStudent()) return;

      const paymentIdParam = typeof params['paymentId'] === 'string' ? params['paymentId'].trim() : '';
      const orderIdParam = typeof params['orderId'] === 'string' ? params['orderId'].trim() : '';
      const batchIdParam = typeof params['batchId'] === 'string' ? params['batchId'].trim() : '';

      if (this.step() === 'PY-02') {
        if (paymentIdParam) {
          this.openPaymentStatus(paymentIdParam);
        } else if (orderIdParam) {
          this.resolveStatusFromOrder(orderIdParam);
        } else {
          const storedPaymentId = this.readSessionValue('urguru_last_payment_id');
          if (storedPaymentId) this.openPaymentStatus(storedPaymentId);
        }
        return;
      }

      if (this.step() === 'PY-04' && paymentIdParam) {
        this.openReceipt(paymentIdParam);
        return;
      }

      if (this.step() === 'PY-05') {
        this.loadHistory();
        return;
      }

      if (this.step() === 'PY-06') {
        this.loadRefunds();
        return;
      }

      if (orderIdParam) {
        this.loadOrderById(orderIdParam);
      } else if (batchIdParam) {
        this.batchIdInput = batchIdParam;
        this.createOrderForBatch(batchIdParam);
      }
    });
  }

  selectTab(tab: PaymentTab): void {
    this.step.set(tab);
    if (!this.isLiveStudent()) return;
    if (tab === 'PY-05') this.loadHistory();
    if (tab === 'PY-06') this.loadRefunds();
  }

  createCheckoutFromInput(): void {
    const id = this.batchIdInput.trim();
    if (!id) return;
    this.createOrderForBatch(id);
  }

  recreateExpiredOrder(batchId: string): void {
    this.pendingOrderClientKey = null;
    this.createOrderForBatch(batchId);
  }

  private createOrderForBatch(batchId: string): void {
    if (this.creatingOrder()) return;
    this.creatingOrder.set(true);
    this.checkoutError.set(null);

    if (!this.pendingOrderClientKey) {
      this.pendingOrderClientKey = `ord-${batchId}-${Date.now()}`;
    }

    this.api.createOrder(batchId, this.pendingOrderClientKey).subscribe({
      next: (order) => {
        this.creatingOrder.set(false);
        this.pendingOrderClientKey = null;
        this.applyOrder(order);
      },
      error: (err) => {
        this.creatingOrder.set(false);
        this.checkoutError.set(extractPaymentApiError(err, 'Could not create checkout order.'));
      },
    });
  }

  loadOrderById(orderId: string): void {
    this.step.set('PY-01');
    this.loadingOrder.set(true);
    this.checkoutError.set(null);

    this.api.getOrder(orderId).subscribe({
      next: (order) => {
        this.loadingOrder.set(false);
        this.applyOrder(order);
      },
      error: (err) => {
        this.loadingOrder.set(false);
        this.checkoutError.set(extractPaymentApiError(err, 'Could not load checkout order details.'));
      },
    });
  }

  private applyOrder(order: CheckoutOrderDetailResponse): void {
    this.activeOrder.set(order);
    this.writeSessionValue('urguru_last_order_id', order.orderId);
    if (order.latestPaymentId) {
      this.writeSessionValue('urguru_last_payment_id', order.latestPaymentId);
    }

    this.clearHoldTimer();
    this.remainingHoldSeconds.set(Math.max(0, order.remainingReservationSeconds));

    if (order.status === 'Pending' && order.reservationExpiresAtUtc) {
      const expMs = Date.parse(order.reservationExpiresAtUtc);
      if (!Number.isNaN(expMs)) {
        this.holdTimer = setInterval(() => {
          const left = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
          this.remainingHoldSeconds.set(left);
          if (left <= 0) {
            this.clearHoldTimer();
          }
        }, 1000);
      }
    }
  }

  proceedToPayHere(): void {
    const order = this.activeOrder();
    if (!order || this.initiatingPayment() || this.simulatingPayment() || this.isHoldExpired()) return;

    this.initiatingPayment.set(true);
    this.checkoutError.set(null);

    this.api.initiatePayment(order.orderId, { idempotencyKey: `init-${order.orderId}` }).subscribe({
      next: (res) => {
        this.initiatingPayment.set(false);
        this.writeSessionValue('urguru_last_payment_id', res.paymentId);
        this.writeSessionValue('urguru_last_order_id', res.orderId);
        try {
          this.payhere.submitHostedCheckout(res.checkoutUrl, res.formFields);
        } catch (e) {
          this.checkoutError.set(e instanceof Error ? e.message : 'Hosted checkout launch failed.');
        }
      },
      error: (err) => {
        this.initiatingPayment.set(false);
        this.checkoutError.set(extractPaymentApiError(err, 'Could not initiate PayHere checkout.'));
      },
    });
  }

  simulateLocalPayment(): void {
    const order = this.activeOrder();
    if (!order || this.simulatingPayment() || this.initiatingPayment() || this.isHoldExpired()) return;

    this.simulatingPayment.set(true);
    this.checkoutError.set(null);

    this.api.simulateLocalPayment(order.orderId).subscribe({
      next: (status) => {
        this.simulatingPayment.set(false);
        this.clearHoldTimer();
        this.paymentStatus.set(status);
        this.statusError.set(null);
        this.writeSessionValue('urguru_last_payment_id', status.paymentId);
        this.writeSessionValue('urguru_last_order_id', status.orderId);
        this.activeOrder.update((current) =>
          current
            ? {
                ...current,
                status: status.orderStatus,
                latestPaymentId: status.paymentId,
                latestPaymentStatus: status.paymentStatus,
              }
            : current,
        );
        this.step.set('PY-02');
      },
      error: (err) => {
        this.simulatingPayment.set(false);
        this.checkoutError.set(extractPaymentApiError(err, 'Could not complete simulated payment.'));
      },
    });
  }

  private resolveStatusFromOrder(orderId: string): void {
    this.paymentStatus.set(null);
    this.loadingStatus.set(true);
    this.statusError.set(null);
    this.api.getOrder(orderId).subscribe({
      next: (order) => {
        if (order.latestPaymentId) {
          this.openPaymentStatus(order.latestPaymentId);
        } else {
          this.loadingStatus.set(false);
          this.statusError.set(`Order status is '${order.status}' with no initiated payment attempt yet.`);
        }
      },
      error: (err) => {
        this.loadingStatus.set(false);
        this.statusError.set(extractPaymentApiError(err, 'Could not verify order payment status.'));
      },
    });
  }

  openPaymentStatus(paymentId: string): void {
    this.step.set('PY-02');
    this.paymentStatus.set(null);
    this.loadingStatus.set(true);
    this.statusError.set(null);

    this.api.getPaymentStatus(paymentId).subscribe({
      next: (st) => {
        this.paymentStatus.set(st);
        this.loadingStatus.set(false);
      },
      error: (err) => {
        this.loadingStatus.set(false);
        this.statusError.set(extractPaymentApiError(err, 'Could not load payment status.'));
      },
    });
  }

  openReceipt(paymentId: string): void {
    this.step.set('PY-04');
    this.loadingReceipt.set(true);
    this.receiptError.set(null);

    this.api.getReceipt(paymentId).subscribe({
      next: (rc) => {
        this.receipt.set(rc);
        this.loadingReceipt.set(false);
      },
      error: (err) => {
        this.loadingReceipt.set(false);
        this.receiptError.set(extractPaymentApiError(err, 'Could not load payment receipt.'));
      },
    });
  }

  loadHistory(): void {
    this.loadingHistory.set(true);
    this.historyError.set(null);

    this.api.listMyPayments(1, 20).subscribe({
      next: (page) => {
        this.historyItems.set(page.items);
        this.loadingHistory.set(false);
      },
      error: (err) => {
        this.loadingHistory.set(false);
        this.historyError.set(extractPaymentApiError(err, 'Could not load payment history.'));
      },
    });
  }

  openRefundPrompt(paymentId: string): void {
    this.refundTargetPaymentId.set(paymentId);
    this.refundReasonInput = '';
    this.refundSubmitError.set(null);
    this.refundSuccessNote.set(null);
  }

  cancelRefundPrompt(): void {
    this.refundTargetPaymentId.set(null);
    this.refundReasonInput = '';
    this.refundSubmitError.set(null);
  }

  submitRefundRequest(paymentId: string): void {
    const reason = this.refundReasonInput.trim();
    if (this.submittingRefund() || reason.length < 5) return;

    this.submittingRefund.set(true);
    this.refundSubmitError.set(null);

    this.api.requestRefund(paymentId, reason).subscribe({
      next: (res) => {
        this.submittingRefund.set(false);
        this.refundTargetPaymentId.set(null);
        this.refundReasonInput = '';
        this.refundSuccessNote.set(`Refund request submitted (Status: ${res.status}). ${res.processingNote}`);
        this.loadHistory();
      },
      error: (err) => {
        this.submittingRefund.set(false);
        this.refundSubmitError.set(extractPaymentApiError(err, 'Could not submit manual refund request.'));
      },
    });
  }

  loadRefunds(): void {
    this.loadingRefunds.set(true);
    this.refundsListError.set(null);

    this.api.listMyRefunds(1, 20).subscribe({
      next: (page) => {
        this.refundItems.set(page.items);
        this.loadingRefunds.set(false);
      },
      error: (err) => {
        this.loadingRefunds.set(false);
        this.refundsListError.set(extractPaymentApiError(err, 'Could not load refund requests.'));
      },
    });
  }

  private clearHoldTimer(): void {
    if (this.holdTimer !== null) {
      clearInterval(this.holdTimer);
      this.holdTimer = null;
    }
  }

  private writeSessionValue(key: string, val: string): void {
    try {
      sessionStorage.setItem(key, val);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  private readSessionValue(key: string): string {
    try {
      return sessionStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  }
}
