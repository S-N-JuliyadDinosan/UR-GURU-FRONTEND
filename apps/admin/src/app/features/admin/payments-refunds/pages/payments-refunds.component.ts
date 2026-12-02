import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import {
  AdminApiService,
  AdminFinanceLedgerEntry,
  AdminFinanceSummary,
  AdminRefundListItem,
} from '../../shared/admin-api.service';
import {
  AdminPageHeaderComponent,
  AdminPaginationComponent,
  AdminStatePanelComponent,
  AdminStatusBadgeComponent,
} from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

type FinanceSection = 'refunds' | 'summary' | 'ledger';

@Component({
  selector: 'ur-admin-payments-refunds',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    AdminPageHeaderComponent,
    AdminStatePanelComponent,
    AdminStatusBadgeComponent,
    AdminPaginationComponent,
    ColomboTimePipe,
  ],
  template: `
    <ur-admin-page-header
      title="Payments, Refunds & Financial Ledger"
      subtitle="Review manual refund requests (MVP-13-009/010), GMV vs. platform revenue summary (MVP-07-012), and immutable ledger postings (MVP-07-013)."
    >
      <button type="button" class="adm-btn" (click)="refreshCurrent()">Refresh</button>
    </ur-admin-page-header>

    <div class="section-bar" role="tablist" aria-label="Finance views">
      <button type="button" role="tab" [attr.aria-selected]="section() === 'refunds'" class="adm-btn" [class.primary]="section() === 'refunds'" (click)="switchSection('refunds')">
        Manual Refunds Queue
      </button>
      <button type="button" role="tab" [attr.aria-selected]="section() === 'summary'" class="adm-btn" [class.primary]="section() === 'summary'" (click)="switchSection('summary')">
        Finance Summary (GMV vs Revenue)
      </button>
      <button type="button" role="tab" [attr.aria-selected]="section() === 'ledger'" class="adm-btn" [class.primary]="section() === 'ledger'" (click)="switchSection('ledger')">
        Immutable Financial Ledger
      </button>
    </div>

    @if (section() === 'refunds') {
      <div class="tabs-bar" role="tablist">
        @for (st of statuses; track st) {
          <button type="button" role="tab" [attr.aria-selected]="statusFilter() === st" class="adm-btn" [class.primary]="statusFilter() === st" (click)="statusFilter.set(st); page.set(1); load()">
            {{ st || 'All' }}
          </button>
        }
      </div>

      @if (stateMode() !== 'ready') {
        <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
      } @else {
        <div class="adm-card">
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Amount / Payment</th>
                  <th>Status</th>
                  <th>Requested (Asia/Colombo)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @for (r of items(); track r.refundId) {
                  <tr>
                    <td><strong>{{ r.studentName }}</strong><div class="sub">Order: {{ r.orderId.slice(0, 8) }} · Pay: {{ r.paymentId.slice(0, 8) }}</div></td>
                    <td>{{ r.currencyCode }} {{ r.amount | number:'1.2-2' }} <span class="sub">/ {{ r.paymentAmount | number:'1.2-2' }}</span></td>
                    <td><ur-admin-status-badge [label]="r.status" [tone]="r.status === 'Processed' ? 'success' : r.status === 'Rejected' ? 'danger' : r.status === 'Approved' ? 'info' : 'warning'" /></td>
                    <td>{{ r.createdAtUtc | colomboTime }}</td>
                    <td><a class="adm-btn primary" [routerLink]="['/admin/payments-refunds', r.refundId]">Open case</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); load()" />
        </div>
      }
    }

    @if (section() === 'summary') {
      @if (summaryState() !== 'ready') {
        <ur-admin-state-panel [mode]="summaryState() === 'loading' ? 'loading' : summaryState() === 'unavailable' ? 'unavailable' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="summaryState() === 'error'" (retry)="loadSummary()" />
      } @else if (summary(); as s) {
        <div class="policy-note" role="note">
          <strong>Revenue Recognition Policy:</strong> {{ s.policyStatusNote }}
        </div>

        <div class="kpi-grid">
          <div class="adm-card kpi">
            <span class="kpi-label">Gross Tuition GMV (Custodial)</span>
            <strong>{{ s.currencyCode }} {{ s.grossMerchandiseVolumeGmv | number:'1.2-2' }}</strong>
            <span class="sub">Completed: {{ s.completedPaymentsCount }} ({{ s.currencyCode }} {{ s.completedPaymentsTotal | number:'1.2-2' }})</span>
          </div>

          <div class="adm-card kpi">
            <span class="kpi-label">Recognized Platform Commission Revenue</span>
            @if (s.recognizedPlatformCommissionRevenue !== null) {
              <strong>{{ s.currencyCode }} {{ s.recognizedPlatformCommissionRevenue | number:'1.2-2' }}</strong>
            } @else {
              <strong>Pending OD-03 Policy</strong>
            }
            <span class="sub">Unallocated GMV Liability: {{ s.currencyCode }} {{ s.unallocatedCustodialGmvLiability | number:'1.2-2' }}</span>
          </div>

          <div class="adm-card kpi">
            <span class="kpi-label">Net Cash After Refunds & Chargebacks</span>
            <strong>{{ s.currencyCode }} {{ s.netCashCollectedAfterRefundsAndChargebacks | number:'1.2-2' }}</strong>
            <span class="sub">Processed Refunds: {{ s.processedRefundsCount }} ({{ s.currencyCode }} {{ s.processedRefundsTotal | number:'1.2-2' }})</span>
          </div>

          <div class="adm-card kpi">
            <span class="kpi-label">Reconciliation & Chargebacks</span>
            <strong>{{ s.reconciliationRequiredCount }} recon · {{ s.chargedbackCount }} chargebacks</strong>
            <span class="sub">Recon Liability: {{ s.currencyCode }} {{ s.unallocatedReconciliationLiability | number:'1.2-2' }}</span>
          </div>

          <div class="adm-card kpi">
            <span class="kpi-label">Manual Refunds Queue</span>
            <strong>{{ s.requestedRefundsCount }} requested · {{ s.approvedRefundsPendingCompletionCount }} approved</strong>
            <span class="sub">Requested Total: {{ s.currencyCode }} {{ s.requestedRefundsTotal | number:'1.2-2' }}</span>
          </div>

          <div class="adm-card kpi">
            <span class="kpi-label">Teacher Earnings & Payouts</span>
            <strong>{{ s.currencyCode }} {{ s.eligibleUnheldTeacherEarningsNet | number:'1.2-2' }} eligible</strong>
            <span class="sub">Instructions: {{ s.recordedPayoutInstructionsCount }} ({{ s.currencyCode }} {{ s.recordedPayoutInstructionsTotal | number:'1.2-2' }}) · Paid: {{ s.currencyCode }} {{ s.processedPayoutsTotal | number:'1.2-2' }}</span>
          </div>
        </div>
      }
    }

    @if (section() === 'ledger') {
      <div class="adm-card filter-bar">
        <input class="adm-input" placeholder="Account code (e.g. CASH_CLEARING)" [(ngModel)]="ledgerAccountFilter" />
        <select class="adm-select" [(ngModel)]="ledgerSourceFilter">
          <option value="">All source types</option>
          <option value="Payment">Payment</option>
          <option value="Refund">Refund</option>
          <option value="Chargeback">Chargeback</option>
          <option value="Payout">Payout</option>
        </select>
        <select class="adm-select" [(ngModel)]="ledgerEntryTypeFilter">
          <option value="">Debit & Credit</option>
          <option value="Debit">Debit</option>
          <option value="Credit">Credit</option>
        </select>
        <button type="button" class="adm-btn primary" (click)="ledgerPage.set(1); loadLedger()">Apply filters</button>
      </div>

      @if (ledgerState() !== 'ready') {
        <ur-admin-state-panel [mode]="ledgerState() === 'loading' ? 'loading' : ledgerState() === 'unavailable' ? 'unavailable' : ledgerState() === 'error' ? 'error' : 'empty'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="ledgerState() === 'error'" (retry)="loadLedger()" />
      } @else {
        <div class="adm-card">
          <div class="ledger-totals">
            <span>Filter Debits: <strong>LKR {{ ledgerDebits() | number:'1.2-2' }}</strong></span>
            <span>Filter Credits: <strong>LKR {{ ledgerCredits() | number:'1.2-2' }}</strong></span>
            <ur-admin-status-badge [label]="ledgerBalanced() ? 'Balanced' : 'Filtered Subset'" [tone]="ledgerBalanced() ? 'success' : 'info'" />
          </div>
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th>Posted (Asia/Colombo)</th>
                  <th>Tx Group</th>
                  <th>Account</th>
                  <th>Source</th>
                  <th>Debit</th>
                  <th>Credit</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (entry of ledgerItems(); track entry.entryId) {
                  <tr>
                    <td>{{ entry.createdAtUtc | colomboTime }}</td>
                    <td>
                      <code>{{ entry.transactionGroupId.slice(0, 8) }}</code>
                      @if (entry.relatedTransactionGroupId) {
                        <div class="sub">Reverses {{ entry.relatedTransactionGroupId.slice(0, 8) }}</div>
                      }
                    </td>
                    <td><strong>{{ entry.accountCode }}</strong></td>
                    <td>{{ entry.sourceType }} <span class="sub">{{ entry.sourceId.slice(0, 8) }}</span></td>
                    <td>{{ entry.debitAmount > 0 ? (entry.currencyCode + ' ' + (entry.debitAmount | number:'1.2-2')) : '—' }}</td>
                    <td>{{ entry.creditAmount > 0 ? (entry.currencyCode + ' ' + (entry.creditAmount | number:'1.2-2')) : '—' }}</td>
                    <td>{{ entry.description || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <ur-admin-pagination [page]="ledgerPage()" [totalPages]="ledgerTotalPages()" [totalCount]="ledgerTotalCount()" (pageChange)="ledgerPage.set($event); loadLedger()" />
        </div>
      }
    }
  `,
  styles: [`
    .section-bar, .tabs-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .sub { font-size: 12px; color: #64748b; }
    .policy-note { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 12px 16px; border-radius: 12px; font-size: 13px; margin-bottom: 16px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
    .kpi { display: grid; gap: 6px; padding: 16px; }
    .kpi-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; }
    .kpi strong { font-size: 20px; color: #0f172a; }
    .filter-bar { display: flex; gap: 10px; flex-wrap: wrap; padding: 14px; margin-bottom: 16px; align-items: center; }
    .adm-input, .adm-select { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; font-size: 13px; }
    .ledger-totals { display: flex; gap: 16px; flex-wrap: wrap; align-items: center; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
  `],
})
export class PaymentsRefundsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly section = signal<FinanceSection>('refunds');

  readonly statuses = ['', 'Requested', 'Approved', 'Rejected', 'Processed'];
  readonly statusFilter = signal('');
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminRefundListItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  // Summary state (MVP-07-012)
  readonly summaryState = signal<'loading' | 'ready' | 'error' | 'unavailable'>('loading');
  readonly summary = signal<AdminFinanceSummary | null>(null);

  // Ledger state (MVP-07-013)
  ledgerAccountFilter = '';
  ledgerSourceFilter = '';
  ledgerEntryTypeFilter = '';
  readonly ledgerPage = signal(1);
  readonly ledgerTotalPages = signal(0);
  readonly ledgerTotalCount = signal(0);
  readonly ledgerDebits = signal(0);
  readonly ledgerCredits = signal(0);
  readonly ledgerBalanced = signal(true);
  readonly ledgerItems = signal<AdminFinanceLedgerEntry[]>([]);
  readonly ledgerState = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');

  ngOnInit(): void {
    this.load();
  }

  private hasLiveAdminAccess(): boolean {
    return !this.session.previewRole() && this.session.hasRole(['admin']);
  }

  switchSection(next: FinanceSection): void {
    this.section.set(next);
    this.refreshCurrent();
  }

  refreshCurrent(): void {
    const cur = this.section();
    if (cur === 'refunds') this.load();
    else if (cur === 'summary') this.loadSummary();
    else this.loadLedger();
  }

  load(): void {
    if (!this.hasLiveAdminAccess()) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Refunds queue unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view refund requests.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listRefunds(this.statusFilter() || undefined, this.page(), 20).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No refund requests');
          this.errorMsg.set('No refunds match this filter.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load refunds');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  loadSummary(): void {
    if (!this.hasLiveAdminAccess()) {
      this.summaryState.set('unavailable');
      this.stateHeading.set('Finance summary unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view GMV, revenue, and payout totals.');
      return;
    }
    this.summaryState.set('loading');
    this.api.getFinanceSummary().subscribe({
      next: (res) => {
        this.summary.set(res);
        this.summaryState.set('ready');
      },
      error: (err) => {
        this.summaryState.set('error');
        this.stateHeading.set('Failed to load finance summary');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  loadLedger(): void {
    if (!this.hasLiveAdminAccess()) {
      this.ledgerState.set('unavailable');
      this.stateHeading.set('Financial ledger unavailable');
      this.errorMsg.set('Sign in with a live Admin account to inspect immutable ledger postings.');
      return;
    }
    this.ledgerState.set('loading');
    this.api.getFinanceLedger({
      page: this.ledgerPage(),
      pageSize: 25,
      accountCode: this.ledgerAccountFilter.trim() || undefined,
      sourceType: this.ledgerSourceFilter || undefined,
      entryType: this.ledgerEntryTypeFilter || undefined,
    }).subscribe({
      next: (res) => {
        this.ledgerItems.set(res.items);
        this.ledgerTotalPages.set(res.totalPages);
        this.ledgerTotalCount.set(res.totalCount);
        this.ledgerDebits.set(res.totalDebitsInFilter);
        this.ledgerCredits.set(res.totalCreditsInFilter);
        this.ledgerBalanced.set(res.isBalanced);
        this.ledgerState.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No ledger postings');
          this.errorMsg.set('No immutable ledger entries match the selected filters.');
        }
      },
      error: (err) => {
        this.ledgerState.set('error');
        this.stateHeading.set('Failed to load financial ledger');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
