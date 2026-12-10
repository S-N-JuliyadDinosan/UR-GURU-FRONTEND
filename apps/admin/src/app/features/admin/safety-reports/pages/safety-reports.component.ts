import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import {
  AdminApiService,
  AdminCommunityReportItem,
  AdminSupportCaseItem,
} from '../../shared/admin-api.service';
import {
  AdminConfirmDialogComponent,
  AdminPageHeaderComponent,
  AdminPaginationComponent,
  AdminStatePanelComponent,
  AdminStatusBadgeComponent,
} from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-safety-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    AdminPageHeaderComponent,
    AdminStatePanelComponent,
    AdminStatusBadgeComponent,
    AdminPaginationComponent,
    AdminConfirmDialogComponent,
    ColomboTimePipe,
  ],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Safety Reports & Community Moderation"
        subtitle="Triage safeguarding escalations (/api/v1/admin/support/cases?caseType=Safeguarding) and moderate reported forum content (MVP-15-006)."
      >
        <button type="button" class="adm-btn" (click)="loadActiveTab()">Refresh</button>
      </ur-admin-page-header>

      <div class="tabs-bar" role="tablist" aria-label="Safety and moderation queues">
        <button type="button" role="tab" [attr.aria-selected]="tab() === 'safeguarding'" class="adm-btn" [class.primary]="tab() === 'safeguarding'" (click)="switchTab('safeguarding')">
          Safeguarding Cases
        </button>
        <button type="button" role="tab" [attr.aria-selected]="tab() === 'community'" class="adm-btn" [class.primary]="tab() === 'community'" (click)="switchTab('community')">
          Community Content Reports
        </button>
      </div>

      @if (!canMutate()) {
        <div class="adm-banner adm-banner-warning">
          Read-only mode is active. Sign in with a live Admin account to triage safeguarding cases or moderate reported content.
        </div>
      }
      @if (statusMessage()) {
        <div class="adm-banner adm-banner-success" role="status">{{ statusMessage() }}</div>
      }
      @if (errorMessage()) {
        <div class="adm-banner adm-banner-danger" role="alert">{{ errorMessage() }}</div>
      }

      @if (tab() === 'safeguarding') {
        @if (safeguardingState() !== 'ready') {
          <ur-admin-state-panel
            [mode]="safeguardingState() === 'loading' ? 'loading' : safeguardingState() === 'unavailable' ? 'unavailable' : safeguardingState() === 'forbidden' ? 'forbidden' : safeguardingState() === 'error' ? 'error' : 'empty'"
            [heading]="stateHeading()"
            [message]="stateMessage()"
            [showRetry]="safeguardingState() === 'error'"
            (retry)="loadSafeguarding()"
          />
        } @else {
          <div class="adm-stack">
            @for (item of safeguardingCases(); track item.case.id) {
              <article class="adm-card sr-card">
                <div class="sr-body">
                  <div class="sr-head">
                    <strong>{{ item.case.subject }}</strong>
                    <ur-admin-status-badge [label]="item.case.priority" [tone]="item.case.priority === 'Critical' ? 'danger' : 'warning'" />
                    <ur-admin-status-badge [label]="item.case.status" [tone]="item.case.status === 'Resolved' || item.case.status === 'Closed' ? 'success' : item.case.status === 'Escalated' ? 'danger' : 'info'" />
                  </div>
                  <p>{{ item.case.description }}</p>
                  <small>Reporter: {{ item.reporterUserId.slice(0, 8) }} · {{ item.case.createdAtUtc | colomboTime }} · Actions: {{ item.actions.length }}</small>
                </div>
                <div class="adm-actions">
                  @if (item.case.status !== 'Escalated' && item.case.status !== 'Closed' && item.case.status !== 'Resolved') {
                    <button type="button" class="adm-btn danger" [disabled]="!canMutate() || busy()" (click)="openSafeguardingDialog(item, 'Escalated')">
                      Escalate
                    </button>
                  }
                  @if (item.case.status !== 'Resolved' && item.case.status !== 'Closed') {
                    <button type="button" class="adm-btn primary" [disabled]="!canMutate() || busy()" (click)="openSafeguardingDialog(item, 'Resolved')">
                      Resolve
                    </button>
                  }
                  <a class="adm-btn" routerLink="/admin/support">Open in Support Queue</a>
                </div>
              </article>
            }
          </div>
          <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); loadSafeguarding()" />
        }
      } @else {
        <div class="adm-card filter-bar">
          <label>
            <span>Report Status</span>
            <select class="adm-select" [(ngModel)]="reportStatusFilter" name="reportStatusFilter" (change)="page.set(1); loadReports()">
              <option value="Pending">Pending</option>
              <option value="Actioned">Actioned</option>
              <option value="Dismissed">Dismissed</option>
              <option value="Reviewed">Reviewed</option>
              <option value="">All statuses</option>
            </select>
          </label>
        </div>

        @if (reportsState() !== 'ready') {
          <ur-admin-state-panel
            [mode]="reportsState() === 'loading' ? 'loading' : reportsState() === 'unavailable' ? 'unavailable' : reportsState() === 'forbidden' ? 'forbidden' : reportsState() === 'error' ? 'error' : 'empty'"
            [heading]="stateHeading()"
            [message]="stateMessage()"
            [showRetry]="reportsState() === 'error'"
            (retry)="loadReports()"
          />
        } @else {
          <div class="adm-stack">
            @for (r of reports(); track r.reportId) {
              <article class="adm-card sr-card">
                <div class="sr-body">
                  <div class="sr-head">
                    <strong>{{ r.contentType }} Report · {{ r.contentTitle || r.contentId.slice(0, 8) }}</strong>
                    <ur-admin-status-badge [label]="'Report: ' + r.reportStatus" [tone]="r.reportStatus === 'Pending' ? 'warning' : 'success'" />
                    <ur-admin-status-badge [label]="'Content: ' + r.contentStatus" [tone]="r.contentStatus === 'Active' ? 'info' : 'danger'" />
                  </div>
                  <p><strong>Report reason:</strong> {{ r.reportReason }}</p>
                  <p class="preview-quote">{{ r.contentPreview }}</p>
                  <small>Reported by {{ r.reportedByUserId.slice(0, 8) }} · {{ r.createdAtUtc | colomboTime }}</small>
                </div>
                <div class="adm-actions">
                  <button type="button" class="adm-btn" [disabled]="!canMutate() || busy() || r.contentStatus === 'Hidden' || r.contentStatus === 'Deleted'" (click)="openModerationDialog(r, 'Hidden')">
                    Hide {{ r.contentType }}
                  </button>
                  <button type="button" class="adm-btn danger" [disabled]="!canMutate() || busy() || r.contentStatus === 'Deleted'" (click)="openModerationDialog(r, 'Deleted')">
                    Delete {{ r.contentType }}
                  </button>
                </div>
              </article>
            }
          </div>
          <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); loadReports()" />
        }
      }
    </div>

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="dialogTitle()"
      [summary]="dialogSummary()"
      [confirmLabel]="dialogConfirmLabel()"
      [tone]="dialogTone()"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitDialog($event)"
    />
  `,
  styles: [`
    .tabs-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
    .filter-bar { margin-bottom: 16px; display: flex; gap: 12px; flex-wrap: wrap; }
    .filter-bar label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 200px; }
    .adm-stack { display: grid; gap: 12px; }
    .sr-card { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .sr-body { flex: 1; min-width: 260px; }
    .sr-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
    .sr-body p { margin: 6px 0; font-size: 14px; color: #334155; }
    .preview-quote { background: #f8fafc; border-left: 3px solid #cbd5e1; padding: 8px 10px; border-radius: 6px; font-size: 13px; }
    .sr-body small { font-size: 12px; color: #64748b; }
    .adm-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  `],
})
export class SafetyReportsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly tab = signal<'safeguarding' | 'community'>('safeguarding');
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);

  readonly safeguardingCases = signal<AdminSupportCaseItem[]>([]);
  readonly reports = signal<AdminCommunityReportItem[]>([]);
  readonly safeguardingState = signal<'loading' | 'ready' | 'empty' | 'error' | 'forbidden' | 'unavailable'>('loading');
  readonly reportsState = signal<'loading' | 'ready' | 'empty' | 'error' | 'forbidden' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly stateMessage = signal('');
  readonly statusMessage = signal('');
  readonly errorMessage = signal('');

  reportStatusFilter = 'Pending';

  readonly dialogOpen = signal(false);
  readonly dialogTitle = signal('');
  readonly dialogSummary = signal('');
  readonly dialogConfirmLabel = signal('Confirm');
  readonly dialogTone = signal<'primary' | 'danger'>('primary');
  readonly busy = signal(false);
  readonly dialogErr = signal('');

  private pendingAction:
    | { kind: 'safeguarding'; item: AdminSupportCaseItem; status: 'Escalated' | 'Resolved' }
    | { kind: 'community'; report: AdminCommunityReportItem; status: 'Hidden' | 'Deleted' }
    | null = null;

  readonly canMutate = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));

  ngOnInit(): void {
    this.loadActiveTab();
  }

  switchTab(next: 'safeguarding' | 'community'): void {
    this.tab.set(next);
    this.page.set(1);
    this.statusMessage.set('');
    this.errorMessage.set('');
    this.loadActiveTab();
  }

  loadActiveTab(): void {
    if (this.tab() === 'safeguarding') this.loadSafeguarding();
    else this.loadReports();
  }

  loadSafeguarding(): void {
    if (!this.canMutate()) {
      this.safeguardingState.set('unavailable');
      this.stateHeading.set('Safeguarding queue unavailable');
      this.stateMessage.set('Sign in with a live Admin account to view safeguarding reports.');
      return;
    }

    this.safeguardingState.set('loading');
    this.api.listSupportCases({ caseType: 'Safeguarding', page: this.page(), pageSize: 20 }).subscribe({
      next: (res) => {
        this.safeguardingCases.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        if (res.items.length === 0) {
          this.safeguardingState.set('empty');
          this.stateHeading.set('No safeguarding cases');
          this.stateMessage.set('There are currently no safeguarding cases in the queue.');
        } else {
          this.safeguardingState.set('ready');
        }
      },
      error: (err) => {
        this.safeguardingState.set(err?.status === 403 ? 'forbidden' : 'error');
        this.stateHeading.set(err?.status === 403 ? 'Access denied' : 'Unable to load safeguarding cases');
        this.stateMessage.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  loadReports(): void {
    if (!this.canMutate()) {
      this.reportsState.set('unavailable');
      this.stateHeading.set('Community reports unavailable');
      this.stateMessage.set('Sign in with a live Admin account to inspect reported forum content.');
      return;
    }

    this.reportsState.set('loading');
    this.api
      .listCommunityReports({ status: this.reportStatusFilter || undefined, page: this.page(), pageSize: 20 })
      .subscribe({
        next: (res) => {
          this.reports.set(res.items);
          this.totalPages.set(res.totalPages);
          this.totalCount.set(res.totalCount);
          if (res.items.length === 0) {
            this.reportsState.set('empty');
            this.stateHeading.set('No community reports');
            this.stateMessage.set('No reported forum posts or comments match the selected filter.');
          } else {
            this.reportsState.set('ready');
          }
        },
        error: (err) => {
          this.reportsState.set(err?.status === 403 ? 'forbidden' : 'error');
          this.stateHeading.set(err?.status === 403 ? 'Access denied' : 'Unable to load community reports');
          this.stateMessage.set(err?.error?.detail || 'Please retry.');
        },
      });
  }

  openSafeguardingDialog(item: AdminSupportCaseItem, status: 'Escalated' | 'Resolved'): void {
    this.pendingAction = { kind: 'safeguarding', item, status };
    this.dialogTitle.set(`${status === 'Escalated' ? 'Escalate' : 'Resolve'} Safeguarding Case`);
    this.dialogSummary.set(`Update safeguarding case "${item.case.subject}" to ${status} and record an audit note.`);
    this.dialogConfirmLabel.set(status === 'Escalated' ? 'Escalate Case' : 'Resolve Case');
    this.dialogTone.set(status === 'Escalated' ? 'danger' : 'primary');
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  openModerationDialog(report: AdminCommunityReportItem, status: 'Hidden' | 'Deleted'): void {
    this.pendingAction = { kind: 'community', report, status };
    this.dialogTitle.set(`${status === 'Deleted' ? 'Delete' : 'Hide'} Reported ${report.contentType}`);
    this.dialogSummary.set(`This sets the ${report.contentType.toLowerCase()} status to ${status}, resolves matching pending reports as Actioned, and writes an audit log.`);
    this.dialogConfirmLabel.set(`${status === 'Deleted' ? 'Delete' : 'Hide'} ${report.contentType}`);
    this.dialogTone.set(status === 'Deleted' ? 'danger' : 'primary');
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitDialog(reason: string): void {
    const action = this.pendingAction;
    if (!action) return;

    this.busy.set(true);
    this.dialogErr.set('');
    this.statusMessage.set('');
    this.errorMessage.set('');

    if (action.kind === 'safeguarding') {
      this.api
        .updateSupportCase(action.item.case.id, {
          status: action.status,
          priority: action.status === 'Escalated' ? 'Critical' : undefined,
          notes: reason,
        })
        .subscribe({
          next: () => {
            this.busy.set(false);
            this.dialogOpen.set(false);
            this.statusMessage.set(`Safeguarding case "${action.item.case.subject}" updated to ${action.status}.`);
            this.loadSafeguarding();
          },
          error: (err) => {
            this.busy.set(false);
            this.dialogErr.set(err?.error?.detail || err?.error?.title || 'Unable to update safeguarding case.');
          },
        });
      return;
    }

    const contentType = action.report.contentType === 'Post' ? 'post' : 'comment';
    this.api
      .moderateCommunityContent(action.report.contentId, contentType, action.status, reason)
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.dialogOpen.set(false);
          this.statusMessage.set(
            `${res.contentType} ${res.contentId.slice(0, 8)} set to ${res.status} (${res.actionedReportsCount} report(s) actioned).`,
          );
          this.loadReports();
        },
        error: (err) => {
          this.busy.set(false);
          this.dialogErr.set(err?.error?.detail || err?.error?.message || 'Unable to moderate content.');
        },
      });
  }
}
