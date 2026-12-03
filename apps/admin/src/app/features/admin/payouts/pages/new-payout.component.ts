import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiService, AdminTeacherDirectoryItem, AdminTeacherPayoutEligibility } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-new-payout',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageHeaderComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="New Manual Payout Instruction"
      subtitle="Record a payout instruction against verified unheld eligible teacher earnings (MVP-13-011)."
      backRoute="/admin/payouts"
      backLabel="Back to payouts"
    />

    <div class="adm-grid-2">
      <section class="adm-card stack">
        <h2>Select Teacher &amp; Instruction Details</h2>
        <label>
          <span>Teacher</span>
          <select class="adm-select" [(ngModel)]="teacherProfileId" name="teacherProfileId" (change)="loadEligibility()">
            <option value="">-- Select teacher --</option>
            @for (t of teachers(); track t.teacherProfileId) {
              <option [value]="t.teacherProfileId">{{ t.fullName }} ({{ t.verificationStatus }})</option>
            }
          </select>
        </label>

        @if (eligibility(); as el) {
          <div class="elig-box">
            <div><strong>Available for Instruction:</strong> {{ el.currencyCode }} {{ el.availableForInstruction | number:'1.2-2' }}</div>
            <div class="sub">Unheld eligible: {{ el.eligibleUnheldEarnings | number:'1.2-2' }} · Refund holds: {{ el.refundHeldEarnings | number:'1.2-2' }} · Pending instructions: {{ el.pendingPayoutInstructions | number:'1.2-2' }}</div>
          </div>
        }

        <label>
          <span>Amount (LKR)</span>
          <input class="adm-input" type="number" step="0.01" min="0.01" [(ngModel)]="amount" name="amount" required />
        </label>
        <label>
          <span>Reference (optional)</span>
          <input class="adm-input" [(ngModel)]="reference" name="reference" maxlength="100" placeholder="INST-2026-11-001" />
        </label>
        <label>
          <span>Reason (required)</span>
          <textarea class="adm-textarea" [(ngModel)]="reason" name="reason" required minlength="3" maxlength="500" placeholder="Monthly settlement instruction..."></textarea>
        </label>

        @if (createdResult(); as res) {
          <div class="ok-box" role="status">
            <ur-admin-status-badge [label]="res.status" tone="info" />
            <span>Payout ID: <code>{{ res.payoutId }}</code> · {{ res.currencyCode }} {{ res.amount | number:'1.2-2' }} · {{ res.createdAtUtc | colomboTime }}</span>
          </div>
        }

        <button type="button" class="adm-btn primary" [disabled]="!canSubmit()" (click)="dialogOpen.set(true)">
          Review &amp; Record Instruction
        </button>
      </section>
    </div>

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      title="Confirm Payout Instruction"
      [summary]="'Record manual payout instruction of LKR ' + amount + '. This does NOT transfer funds or mark the payout as externally paid.'"
      confirmLabel="Record Instruction"
      [requireReason]="false"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submit()"
    />
  `,
  styles: [`
    .stack { display: grid; gap: 12px; align-content: start; }
    .stack h2 { margin: 0; font-size: 18px; }
    .stack label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .elig-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; font-size: 14px; }
    .sub { font-size: 12px; color: #64748b; }
    .ok-box { padding: 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; font-size: 13px; }
  `],
})
export class NewPayoutComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly teachers = signal<AdminTeacherDirectoryItem[]>([]);
  readonly eligibility = signal<AdminTeacherPayoutEligibility | null>(null);
  readonly idempotencyKey = signal(crypto.randomUUID());
  readonly createdResult = signal<{ payoutId: string; status: string; amount: number; currencyCode: string; createdAtUtc: string } | null>(null);

  teacherProfileId = '';
  amount = 0;
  reference = '';
  reason = '';

  readonly dialogOpen = signal(false);
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  ngOnInit(): void {
    this.api.listTeachers({ page: 1, pageSize: 50 }).subscribe({
      next: (res) => this.teachers.set(res.items),
    });
  }

  loadEligibility(): void {
    this.eligibility.set(null);
    if (!this.teacherProfileId) return;
    this.api.getTeacherPayoutEligibility(this.teacherProfileId).subscribe({
      next: (el) => this.eligibility.set(el),
    });
  }

  canSubmit(): boolean {
    return !!this.teacherProfileId && this.amount > 0 && this.reason.trim().length >= 3;
  }

  submit(): void {
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.createManualPayout({
      teacherProfileId: this.teacherProfileId,
      amount: Number(this.amount),
      currencyCode: 'LKR',
      reference: this.reference.trim() || undefined,
      reason: this.reason.trim(),
      idempotencyKey: this.idempotencyKey(),
    }).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.createdResult.set(res);
        this.loadEligibility();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || 'Failed to record payout instruction.');
      },
    });
  }
}
