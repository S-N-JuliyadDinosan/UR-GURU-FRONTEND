import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminAuditLogDetail, AdminAuditLogItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Audit Activity"
      subtitle="Immutable administrative audit trail with before/after snapshots and correlation IDs."
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    <section class="adm-card filter-row">
      <label>
        <span>Entity Type</span>
        <select class="adm-select" [(ngModel)]="entityType" name="entityType" (change)="page.set(1); load()">
          <option value="">All</option>
          <option value="TeacherProfile">TeacherProfile</option>
          <option value="ClassOffering">ClassOffering</option>
          <option value="ClassBatch">ClassBatch</option>
          <option value="DemoVideo">DemoVideo</option>
          <option value="Refund">Refund</option>
          <option value="TeacherPayout">TeacherPayout</option>
          <option value="ApplicationUser">ApplicationUser</option>
        </select>
      </label>
      <label>
        <span>Action contains</span>
        <input class="adm-input" [(ngModel)]="actionType" name="actionType" placeholder="e.g. AdminRefund" (keyup.enter)="page.set(1); load()" />
      </label>
      <button type="button" class="adm-btn primary" (click)="page.set(1); load()">Filter</button>
    </section>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else {
      <div class="adm-grid-2">
        <section class="adm-card">
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Actor</th>
                  <th>Time (Asia/Colombo)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (a of items(); track a.id) {
                  <tr>
                    <td><ur-admin-status-badge [label]="a.actionType" tone="info" /></td>
                    <td>{{ a.entityType }} · {{ a.entityId.slice(0, 8) }}</td>
                    <td>{{ a.actorName }}</td>
                    <td>{{ a.createdAtUtc | colomboTime }}</td>
                    <td><button type="button" class="adm-btn" (click)="inspect(a.id)">Detail</button></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); load()" />
        </section>

        <section class="adm-card detail-box">
          <h2>Audit Detail</h2>
          @if (selected(); as d) {
            <dl class="kv-list">
              <dt>Action</dt><dd>{{ d.actionType }}</dd>
              <dt>Actor</dt><dd>{{ d.actorName }}</dd>
              <dt>Target</dt><dd>{{ d.entityType }} / <code>{{ d.entityId }}</code></dd>
              <dt>Correlation ID</dt><dd><code>{{ d.correlationId || '—' }}</code></dd>
              <dt>Time</dt><dd>{{ d.createdAtUtc | colomboTime }}</dd>
              <dt>Description</dt><dd>{{ d.description }}</dd>
            </dl>
            @if (d.beforeData) {
              <div><strong>Before:</strong><pre>{{ d.beforeData }}</pre></div>
            }
            @if (d.afterData) {
              <div><strong>After:</strong><pre>{{ d.afterData }}</pre></div>
            }
          } @else {
            <p class="muted">Select an audit entry to inspect before/after snapshots.</p>
          }
        </section>
      </div>
    }
  `,
  styles: [`
    .filter-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: end; margin-bottom: 16px; }
    .filter-row label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 180px; flex: 1; }
    .detail-box { display: grid; gap: 12px; align-content: start; }
    .detail-box h2 { margin: 0; font-size: 18px; }
    .kv-list { display: grid; grid-template-columns: 120px 1fr; gap: 8px 12px; margin: 0; font-size: 13px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; word-break: break-word; }
    pre { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; font-size: 12px; overflow-x: auto; margin: 4px 0 0; }
    .muted { color: #64748b; font-size: 13px; margin: 0; }
  `],
})
export class AuditLogsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  entityType = '';
  actionType = '';
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly items = signal<AdminAuditLogItem[]>([]);
  readonly selected = signal<AdminAuditLogDetail | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Audit activity unavailable');
      this.errorMsg.set('Sign in with a live Admin account to view audit logs.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listAuditLogs({
      entityType: this.entityType || undefined,
      actionType: this.actionType.trim() || undefined,
      page: this.page(),
      pageSize: 20,
    }).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.stateMode.set(res.items.length === 0 ? 'empty' : 'ready');
        if (res.items.length === 0) {
          this.stateHeading.set('No audit logs');
          this.errorMsg.set('No entries match your filters.');
        }
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Failed to load audit logs');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  inspect(id: string): void {
    this.api.getAuditLogDetail(id).subscribe({
      next: (d) => this.selected.set(d),
    });
  }
}
