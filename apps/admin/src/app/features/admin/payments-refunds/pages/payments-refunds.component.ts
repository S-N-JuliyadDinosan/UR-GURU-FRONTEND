import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminRefundListItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-payments-refunds',
  standalone: true,
  imports: [CommonModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Manual Refunds Queue"
      subtitle="Review manual refund requests (MVP-13-009) and record external bank completion (MVP-13-010)."
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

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
  `,
  styles: [`
    .tabs-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .sub { font-size: 12px; color: #64748b; }
  `],
})
export class PaymentsRefundsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly statuses = ['', 'Requested', 'Approved', 'Rejected', 'Processed'];
  readonly statusFilter = signal('');
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminRefundListItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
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
}
