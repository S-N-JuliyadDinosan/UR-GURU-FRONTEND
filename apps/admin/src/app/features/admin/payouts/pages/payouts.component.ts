import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminPayoutListItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-payouts',
  standalone: true,
  imports: [CommonModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Teacher Payout Instructions"
      subtitle="Manual payout instructions recorded against eligible unpaid earnings (MVP-13-011)."
    >
      @if (isLiveAdmin()) {
        <a class="adm-btn primary" routerLink="/admin/payouts/new">New Payout Instruction</a>
      }
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    <div class="info-note" role="note">
      <strong>Manual MVP workflow:</strong> Recording an instruction does not execute a bank transfer or mark earnings as Paid Out.
    </div>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else {
      <div class="adm-card">
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Created (Asia/Colombo)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (p of items(); track p.payoutId) {
                <tr>
                  <td><strong>{{ p.teacherName }}</strong></td>
                  <td>{{ p.currencyCode }} {{ p.amount | number:'1.2-2' }}</td>
                  <td><ur-admin-status-badge [label]="p.status" [tone]="p.status === 'Processed' ? 'success' : 'info'" /></td>
                  <td>{{ p.reference || '—' }}</td>
                  <td>{{ p.createdAtUtc | colomboTime }}</td>
                  <td><a class="adm-btn" [routerLink]="['/admin/payouts', p.payoutId]">View detail</a></td>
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
    .info-note { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 12px 16px; border-radius: 12px; font-size: 13px; margin-bottom: 16px; }
  `],
})
export class PayoutsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminPayoutListItem[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  isLiveAdmin(): boolean {
    return !this.session.previewRole() && this.session.hasRole(['admin']);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!this.isLiveAdmin()) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Payouts unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view payout instructions.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listPayouts(undefined, this.page(), 20).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No payout instructions');
          this.errorMsg.set('No manual payout instructions have been recorded yet.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load payouts');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }
}
