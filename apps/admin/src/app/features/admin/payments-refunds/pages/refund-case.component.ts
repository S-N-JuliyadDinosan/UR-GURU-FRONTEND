import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService, AdminRefundDetail } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe, colomboLocalToUtcIso } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-refund-case',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Refund Case &amp; Completion"
      subtitle="Manual refund review (MVP-13-009) and external completion recording (MVP-13-010)."
      backRoute="/admin/payments-refunds"
      backLabel="Back to refund queue"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (refund(); as r) {
      <div class="adm-grid-2">
        <section class="adm-card stack">
          <div class="head-row">
            <h2>{{ r.studentName }}</h2>
            <ur-admin-status-badge [label]="r.status" [tone]="r.status === 'Processed' ? 'success' : r.status === 'Rejected' ? 'danger' : r.status === 'Approved' ? 'info' : 'warning'" />
          </div>

          <dl class="kv-list">
            <dt>Requested Amount</dt><dd>{{ r.paymentCurrencyCode }} {{ r.amount | number:'1.2-2' }}</dd>
            <dt>Original Payment</dt><dd>{{ r.paymentCurrencyCode }} {{ r.paymentAmount | number:'1.2-2' }} ({{ r.paymentStatus }})</dd>
            <dt>Order Status</dt><dd>{{ r.orderStatus }} ({{ r.paymentCurrencyCode }} {{ r.orderAmount | number:'1.2-2' }})</dd>
            <dt>Provider Tx</dt><dd>{{ r.providerName }} · {{ r.providerTransactionId }}</dd>
            <dt>Request Reason</dt><dd>{{ r.reason }}</dd>
            <dt>Requested At</dt><dd>{{ r.createdAtUtc | colomboTime }}</dd>
            @if (r.reviewedAtUtc) {
              <dt>Decision Reason</dt><dd>{{ r.reviewReason || '—' }} ({{ r.reviewedAtUtc | colomboTime }})</dd>
            }
            @if (r.externalReference) {
              <dt>External Ref</dt><dd>{{ r.externalReference }} ({{ r.currencyCode }} {{ r.actualRefundedAmount | number:'1.2-2' }})</dd>
            }
          </dl>

          @if (isPartial()) {
            <div class="warn-box" role="note">
              Partial refund ({{ r.amount }} vs payment {{ r.paymentAmount }}): backend policy supports full refunds only. Approval is blocked; you may reject this request with an audit reason.
            </div>
          }
          @if (actionMsg()) {
            <p class="ok-msg" role="status">{{ actionMsg() }}</p>
          }

          @if (r.status === 'Requested') {
            <div class="action-row">
              <button type="button" class="adm-btn primary" [disabled]="isPartial()" (click)="openDecision('Approve')">Approve Manual Refund</button>
              <button type="button" class="adm-btn danger" (click)="openDecision('Reject')">Reject Refund</button>
            </div>
          }
        </section>

        <section class="adm-card stack">
          <h2>Record External Refund Completion (MVP-13-010)</h2>
          @if (r.status === 'Approved' && !isPartial()) {
            <p class="muted">Approving does not move money. Record completion only after completing the bank/gateway refund outside UR GURU.</p>
            <form class="stack" (ngSubmit)="submitCompletion()">
              <label>
                <span>External Reference</span>
                <input class="adm-input" [(ngModel)]="externalReference" name="externalReference" required minlength="2" maxlength="100" placeholder="BANK-REF-12345" />
              </label>
              <label>
                <span>Actual Refunded Amount ({{ r.paymentCurrencyCode }})</span>
                <input class="adm-input" type="number" step="0.01" [(ngModel)]="actualAmount" name="actualAmount" required />
              </label>
              <label>
                <span>Currency</span>
                <input class="adm-input" [(ngModel)]="currencyCode" name="currencyCode" required />
              </label>
              <label>
                <span>Completed Date &amp; Time (Asia/Colombo)</span>
                <input class="adm-input" type="datetime-local" [(ngModel)]="completedLocal" name="completedLocal" required />
              </label>
              <label>
                <span>Audit Reason</span>
                <textarea class="adm-textarea" [(ngModel)]="completionReason" name="completionReason" required minlength="3" maxlength="500"></textarea>
              </label>
              <label class="check-row">
                <input type="checkbox" [(ngModel)]="verifiedExternal" name="verifiedExternal" />
                <span>I have verified this refund was completed outside UR GURU.</span>
              </label>
              @if (compErr()) {
                <p class="err" role="alert">{{ compErr() }}</p>
              }
              <button type="submit" class="adm-btn success" [disabled]="busy() || !canSubmitCompletion()">
                {{ busy() ? 'Recording...' : 'Record Completion' }}
              </button>
            </form>
          } @else if (r.status === 'Processed') {
            <p class="ok-msg">External refund completion has been recorded ({{ r.externalReference }}) on {{ r.completedAtUtc | colomboTime }}.</p>
          } @else {
            <p class="muted">Completion recording is available only for an Approved full-amount refund.</p>
          }
        </section>
      </div>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="pendingDecision() === 'Approve' ? 'Approve Manual Refund' : 'Reject Refund Request'"
      [summary]="pendingDecision() === 'Approve' ? 'Approves this refund for external manual execution. No money is transferred by this step.' : 'Rejects this refund request and logs the audit reason.'"
      [confirmLabel]="pendingDecision()"
      [tone]="pendingDecision() === 'Reject' ? 'danger' : 'primary'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitDecision($event)"
    />
  `,
  styles: [`
    .stack { display: grid; gap: 12px; align-content: start; }
    .head-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .head-row h2 { margin: 0; font-size: 19px; }
    .kv-list { display: grid; grid-template-columns: 145px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; word-break: break-word; }
    .stack label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .check-row { display: flex !important; align-items: center; gap: 8px; font-size: 13px; }
    .check-row input { width: 18px; height: 18px; }
    .action-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .warn-box { padding: 10px 12px; border-radius: 10px; background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; font-size: 13px; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
    .err { margin: 0; color: #b91c1c; font-size: 13px; }
    .muted { margin: 0; font-size: 13px; color: #64748b; }
  `],
})
export class RefundCaseComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);

  readonly refund = signal<AdminRefundDetail | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');

  readonly dialogOpen = signal(false);
  readonly pendingDecision = signal<'Approve' | 'Reject'>('Approve');
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  externalReference = '';
  actualAmount = 0;
  currencyCode = 'LKR';
  completedLocal = '';
  completionReason = '';
  verifiedExternal = false;
  readonly compErr = signal('');

  readonly isPartial = computed(() => {
    const r = this.refund();
    return !!r && r.amount !== r.paymentAmount;
  });

  private refundId = '';

  ngOnInit(): void {
    this.refundId = this.route.snapshot.paramMap.get('refundId') ?? '';
    this.load();
  }

  load(): void {
    this.stateMode.set('loading');
    this.api.getRefundDetail(this.refundId).subscribe({
      next: (r) => {
        this.refund.set(r);
        this.actualAmount = r.amount;
        this.currencyCode = r.paymentCurrencyCode;
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Refund not found' : 'Unable to load refund');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openDecision(decision: 'Approve' | 'Reject'): void {
    this.pendingDecision.set(decision);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitDecision(reason: string): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.decideRefund(this.refundId, this.pendingDecision(), reason).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(`Refund ${r.status.toLowerCase()}.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || 'Failed to record refund decision.');
      },
    });
  }

  canSubmitCompletion(): boolean {
    return (
      this.verifiedExternal &&
      this.externalReference.trim().length >= 2 &&
      this.actualAmount > 0 &&
      !!this.completedLocal &&
      this.completionReason.trim().length >= 3
    );
  }

  submitCompletion(): void {
    const completedAtUtc = colomboLocalToUtcIso(this.completedLocal);
    if (!completedAtUtc) {
      this.compErr.set('Valid completion date/time is required.');
      return;
    }
    this.busy.set(true);
    this.compErr.set('');
    this.api.recordRefundCompletion(this.refundId, {
      externalReference: this.externalReference.trim(),
      actualAmount: Number(this.actualAmount),
      currencyCode: this.currencyCode.trim().toUpperCase(),
      completedAtUtc,
      reason: this.completionReason.trim(),
    }).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.actionMsg.set(`Completion recorded (${r.externalReference}). Status: ${r.status}.`);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.compErr.set(err?.error?.detail || (err?.status === 409 ? 'Conflict: refund already processed or amount mismatch.' : 'Failed to record completion.'));
      },
    });
  }
}
