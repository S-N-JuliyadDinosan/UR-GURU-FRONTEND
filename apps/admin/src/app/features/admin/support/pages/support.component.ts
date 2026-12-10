import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminSupportCaseItem } from '../../shared/admin-api.service';
import {
  AdminPageHeaderComponent,
  AdminPaginationComponent,
  AdminStatePanelComponent,
  AdminStatusBadgeComponent,
  AdminTimelineComponent,
  TimelineEntry,
} from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-support',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminPageHeaderComponent,
    AdminStatePanelComponent,
    AdminStatusBadgeComponent,
    AdminPaginationComponent,
    AdminTimelineComponent,
    ColomboTimePipe,
  ],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Support Cases"
        subtitle="Review, triage, escalate, and resolve learner and teacher support cases (/api/v1/admin/support/cases)."
      >
        <button type="button" class="adm-btn" (click)="load()" [disabled]="stateMode() === 'loading'">Refresh</button>
      </ur-admin-page-header>

      <section class="adm-card filter-bar" aria-label="Support case filters">
        <label>
          <span>Case Type</span>
          <select class="adm-select" [(ngModel)]="caseTypeFilter" name="caseTypeFilter" (change)="onFilterChange()">
            <option value="">All types</option>
            <option value="HelpRequest">HelpRequest</option>
            <option value="Complaint">Complaint</option>
            <option value="Safeguarding">Safeguarding</option>
          </select>
        </label>
        <label>
          <span>Priority</span>
          <select class="adm-select" [(ngModel)]="priorityFilter" name="priorityFilter" (change)="onFilterChange()">
            <option value="">All priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </label>
        <label>
          <span>Status</span>
          <select class="adm-select" [(ngModel)]="statusFilter" name="statusFilter" (change)="onFilterChange()">
            <option value="">All statuses</option>
            <option value="Open">Open</option>
            <option value="UnderReview">UnderReview</option>
            <option value="Escalated">Escalated</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        </label>
      </section>

      @if (stateMode() !== 'ready') {
        <ur-admin-state-panel
          [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'forbidden' ? 'forbidden' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'"
          [heading]="stateHeading()"
          [message]="errorMsg()"
          [showRetry]="stateMode() === 'error'"
          (retry)="load()"
        />
      } @else {
        <div class="support-layout">
          <section class="adm-card queue-col" aria-label="Support case queue">
            <div class="adm-table-wrap">
              <table class="adm-table">
                <thead>
                  <tr>
                    <th>Subject &amp; Type</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Created (Asia/Colombo)</th>
                    <th>Case</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of items(); track item.case.id) {
                    <tr [class.selected-row]="selectedCase()?.case?.id === item.case.id">
                      <td>
                        <strong>{{ item.case.subject }}</strong>
                        <div class="sub">{{ item.case.caseType }} · {{ item.case.id.slice(0, 8) }}</div>
                      </td>
                      <td>
                        <ur-admin-status-badge [label]="item.case.priority" [tone]="priorityTone(item.case.priority)" />
                      </td>
                      <td>
                        <ur-admin-status-badge [label]="item.case.status" [tone]="statusTone(item.case.status)" />
                      </td>
                      <td>{{ item.case.createdAtUtc | colomboTime }}</td>
                      <td>
                        <button type="button" class="adm-btn" (click)="selectCase(item)">
                          {{ selectedCase()?.case?.id === item.case.id ? 'Selected' : 'Inspect' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <ur-admin-pagination
              [page]="page()"
              [totalPages]="totalPages()"
              [totalCount]="totalCount()"
              (pageChange)="page.set($event); load()"
            />
          </section>

          <section class="adm-card detail-col" aria-label="Selected support case">
            @if (selectedCase(); as c) {
              <div class="case-head">
                <div>
                  <span class="eyebrow">{{ c.case.caseType }} · {{ c.case.id }}</span>
                  <h2>{{ c.case.subject }}</h2>
                </div>
                <div class="badges">
                  <ur-admin-status-badge [label]="c.case.priority" [tone]="priorityTone(c.case.priority)" />
                  <ur-admin-status-badge [label]="c.case.status" [tone]="statusTone(c.case.status)" />
                </div>
              </div>

              <p class="case-desc">{{ c.case.description }}</p>

              <dl class="kv-list">
                <dt>Reporter ID</dt><dd><code>{{ c.reporterUserId }}</code></dd>
                <dt>Assigned Admin</dt><dd><code>{{ c.assignedAdminId || 'Unassigned' }}</code></dd>
                <dt>Created</dt><dd>{{ c.case.createdAtUtc | colomboTime }}</dd>
                <dt>Updated</dt><dd>{{ c.case.updatedAtUtc | colomboTime }}</dd>
                @if (c.case.resolvedAtUtc) {
                  <dt>Resolved</dt><dd>{{ c.case.resolvedAtUtc | colomboTime }}</dd>
                }
              </dl>

              @if (c.case.status === 'Closed') {
                <div class="info-note" role="status">
                  This case is Closed and immutable per safeguarding audit policy.
                </div>
              } @else if (isLiveAdmin()) {
                <form class="update-form" (ngSubmit)="submitUpdate()">
                  <h3>Update Case &amp; Record Internal Audit Note</h3>
                  <div class="form-row">
                    <label>
                      <span>Status</span>
                      <select class="adm-select" [(ngModel)]="editStatus" name="editStatus">
                        <option value="Open">Open</option>
                        <option value="UnderReview">UnderReview</option>
                        <option value="Escalated">Escalated</option>
                        <option value="Resolved">Resolved</option>
                        @if (c.case.status === 'Resolved') {
                          <option value="Closed">Closed</option>
                        }
                      </select>
                    </label>
                    <label>
                      <span>Priority</span>
                      <select class="adm-select" [(ngModel)]="editPriority" name="editPriority">
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </label>
                  </div>

                  <label>
                    <span>Assigned Admin ID (optional UUID)</span>
                    <div class="assign-row">
                      <input class="adm-input" [(ngModel)]="editAssignedAdminId" name="editAssignedAdminId" placeholder="Leave blank to keep unchanged" />
                      @if (currentUserId()) {
                        <button type="button" class="adm-btn" (click)="assignToMe()">Assign to me</button>
                      }
                    </div>
                  </label>

                  <label>
                    <span>Internal Audit Notes (required, 1–2000 chars)</span>
                    <textarea class="adm-textarea" [(ngModel)]="editNotes" name="editNotes" required maxlength="2000" placeholder="Document triage decision, escalation reason, or resolution summary..."></textarea>
                  </label>

                  @if (updateErr()) {
                    <p class="err" role="alert">{{ updateErr() }}</p>
                  }
                  @if (updateOk()) {
                    <p class="ok" role="status">{{ updateOk() }}</p>
                  }

                  <button type="submit" class="adm-btn primary" [disabled]="busy() || !canSubmitUpdate()">
                    {{ busy() ? 'Saving...' : 'Save Case Update' }}
                  </button>
                </form>
              } @else {
                <div class="info-note">Read-only mode: sign in with a live Admin account to update support cases.</div>
              }

              <div class="history-section">
                <h3>Internal Action History ({{ c.actions.length }})</h3>
                <ur-admin-timeline [items]="timelineEntries()" />
              </div>
            } @else {
              <p class="muted">Select a support case from the queue to inspect its description, audit history, and update controls.</p>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: [`
    .filter-bar { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
    .filter-bar label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 180px; }
    .support-layout { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 16px; align-items: start; }
    .selected-row { background: #eff6ff; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .detail-col { display: grid; gap: 14px; }
    .case-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; }
    .case-head h2 { margin: 4px 0 0; font-size: 18px; color: #0f172a; }
    .eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; }
    .badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .case-desc { margin: 0; font-size: 14px; line-height: 1.55; color: #1e293b; white-space: pre-wrap; background: #f8fafc; padding: 12px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .kv-list { display: grid; grid-template-columns: 130px 1fr; gap: 6px 12px; margin: 0; font-size: 13px; }
    .kv-list dt { font-weight: 600; color: #475569; }
    .kv-list dd { margin: 0; word-break: break-all; }
    .update-form { display: grid; gap: 12px; border-top: 1px solid #e2e8f0; padding-top: 14px; }
    .update-form h3, .history-section h3 { margin: 0; font-size: 15px; color: #0f172a; }
    .update-form label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .assign-row { display: flex; gap: 8px; flex-wrap: wrap; }
    .assign-row .adm-input { flex: 1; min-width: 180px; }
    .info-note { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 10px 12px; border-radius: 10px; font-size: 13px; }
    .err { margin: 0; color: #b91c1c; font-size: 13px; }
    .ok { margin: 0; color: #065f46; font-size: 13px; font-weight: 600; }
    .muted { margin: 0; font-size: 14px; color: #64748b; }
    .history-section { border-top: 1px solid #e2e8f0; padding-top: 14px; display: grid; gap: 10px; }
    @media (max-width: 1024px) { .support-layout { grid-template-columns: 1fr; } }
  `],
})
export class SupportPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);

  readonly items = signal<AdminSupportCaseItem[]>([]);
  readonly selectedCase = signal<AdminSupportCaseItem | null>(null);
  readonly currentUserId = signal<string | null>(null);
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'forbidden' | 'unavailable'>('loading');
  readonly stateHeading = signal('Support Cases');
  readonly errorMsg = signal('');
  readonly busy = signal(false);
  readonly updateErr = signal('');
  readonly updateOk = signal('');

  caseTypeFilter = '';
  priorityFilter = '';
  statusFilter = '';

  editStatus = '';
  editPriority = '';
  editAssignedAdminId = '';
  editNotes = '';

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));

  readonly timelineEntries = computed<TimelineEntry[]>(() => {
    const c = this.selectedCase();
    if (!c) return [];
    return c.actions.map((a) => ({
      title: a.actionType,
      actor: a.actorUserId.slice(0, 8),
      atUtc: a.createdAtUtc,
      detail: a.notes,
    }));
  });

  ngOnInit(): void {
    if (this.isLiveAdmin()) {
      const existingId = this.session.current()?.user?.userId;
      if (existingId) {
        this.currentUserId.set(existingId);
      } else {
        this.auth.getMe().subscribe({
          next: (me) => this.currentUserId.set(me.userId ?? null),
        });
      }
    }
    this.load();
  }

  onFilterChange(): void {
    this.page.set(1);
    this.load();
  }

  load(): void {
    if (!this.isLiveAdmin()) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Support queue unavailable');
      this.errorMsg.set('Sign in with a live Admin account to inspect and update support cases.');
      return;
    }

    this.stateMode.set('loading');
    this.api
      .listSupportCases({
        page: this.page(),
        pageSize: 20,
        status: this.statusFilter || undefined,
        caseType: this.caseTypeFilter || undefined,
        priority: this.priorityFilter || undefined,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items);
          this.totalPages.set(res.totalPages);
          this.totalCount.set(res.totalCount);
          const currentId = this.selectedCase()?.case.id;
          const refreshedSelection = currentId ? res.items.find((i) => i.case.id === currentId) ?? res.items[0] ?? null : res.items[0] ?? null;
          if (refreshedSelection) {
            this.selectCase(refreshedSelection);
          } else {
            this.selectedCase.set(null);
          }
          if (res.items.length === 0) {
            this.stateMode.set('empty');
            this.stateHeading.set('No support cases found');
            this.errorMsg.set('No support cases match your current filters.');
          } else {
            this.stateMode.set('ready');
          }
        },
        error: (err) => {
          this.stateMode.set(err?.status === 403 ? 'forbidden' : 'error');
          this.stateHeading.set(err?.status === 403 ? 'Access denied' : 'Unable to load support cases');
          this.errorMsg.set(err?.error?.detail || 'Please retry.');
        },
      });
  }

  selectCase(item: AdminSupportCaseItem): void {
    this.selectedCase.set(item);
    this.editStatus = item.case.status;
    this.editPriority = item.case.priority;
    this.editAssignedAdminId = '';
    this.editNotes = '';
    this.updateErr.set('');
    this.updateOk.set('');
  }

  assignToMe(): void {
    const id = this.currentUserId();
    if (id) this.editAssignedAdminId = id;
  }

  canSubmitUpdate(): boolean {
    const c = this.selectedCase();
    if (!c || c.case.status === 'Closed' || !this.editNotes.trim()) return false;
    const statusChanged = this.editStatus !== c.case.status;
    const priorityChanged = this.editPriority !== c.case.priority;
    const assignedTrimmed = this.editAssignedAdminId.trim();
    const assignedChanged = assignedTrimmed.length > 0 && assignedTrimmed !== (c.assignedAdminId ?? '');
    return statusChanged || priorityChanged || assignedChanged;
  }

  submitUpdate(): void {
    const c = this.selectedCase();
    if (!c || !this.canSubmitUpdate()) return;

    this.busy.set(true);
    this.updateErr.set('');
    this.updateOk.set('');
    const assignedTrimmed = this.editAssignedAdminId.trim();

    this.api
      .updateSupportCase(c.case.id, {
        status: this.editStatus !== c.case.status ? this.editStatus : undefined,
        priority: this.editPriority !== c.case.priority ? this.editPriority : undefined,
        assignedAdminId: assignedTrimmed ? assignedTrimmed : undefined,
        notes: this.editNotes.trim(),
      })
      .subscribe({
        next: (updated) => {
          this.busy.set(false);
          this.updateOk.set('Support case updated and audit note recorded.');
          this.items.update((list) => list.map((item) => (item.case.id === updated.case.id ? updated : item)));
          this.selectCase(updated);
          this.updateOk.set('Support case updated and audit note recorded.');
        },
        error: (err) => {
          this.busy.set(false);
          this.updateErr.set(err?.error?.detail || err?.error?.title || 'Unable to update support case.');
        },
      });
  }

  priorityTone(priority: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
    if (priority === 'Critical') return 'danger';
    if (priority === 'High') return 'warning';
    if (priority === 'Medium') return 'info';
    return 'neutral';
  }

  statusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
    if (status === 'Resolved' || status === 'Closed') return 'success';
    if (status === 'Escalated') return 'danger';
    if (status === 'UnderReview') return 'info';
    return 'warning';
  }
}
