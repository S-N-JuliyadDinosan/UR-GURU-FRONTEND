import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService, AdminPayoutListItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-payout-detail',
  standalone: true,
  imports: [CommonModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Payout Instruction Detail"
      subtitle="Audit context for recorded manual payout instruction."
      backRoute="/admin/payouts"
      backLabel="Back to payouts"
    />

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" />
    } @else if (payout(); as p) {
      <section class="adm-card stack">
        <div class="head-row">
          <h2>{{ p.teacherName }}</h2>
          <ur-admin-status-badge [label]="p.status" tone="info" />
        </div>
        <dl class="kv-list">
          <dt>Payout ID</dt><dd><code>{{ p.payoutId }}</code></dd>
          <dt>Amount</dt><dd>{{ p.currencyCode }} {{ p.amount | number:'1.2-2' }}</dd>
          <dt>Reference</dt><dd>{{ p.reference || '—' }}</dd>
          <dt>Reason</dt><dd>{{ p.reason || '—' }}</dd>
          <dt>Recorded By</dt><dd>{{ p.approvedByAdminId || '—' }}</dd>
          <dt>Created At</dt><dd>{{ p.createdAtUtc | colomboTime }}</dd>
          <dt>External Settlement</dt><dd>{{ p.processedAtUtc ? (p.processedAtUtc | colomboTime) : 'Not settled (external payout completion workflow not implemented)' }}</dd>
        </dl>
      </section>
    }
  `,
  styles: [`
    .stack { display: grid; gap: 14px; max-width: 720px; }
    .head-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .head-row h2 { margin: 0; font-size: 20px; }
    .kv-list { display: grid; grid-template-columns: 160px 1fr; gap: 8px 12px; margin: 0; font-size: 14px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; word-break: break-all; }
  `],
})
export class PayoutDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);

  readonly payout = signal<AdminPayoutListItem | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('payoutId') ?? '';
    this.api.getPayoutDetail(id).subscribe({
      next: (p) => {
        this.payout.set(p);
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Payout not found' : 'Unable to load payout');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
