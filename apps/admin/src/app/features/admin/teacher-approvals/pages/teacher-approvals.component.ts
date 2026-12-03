import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, HrQueueItem, PendingTeacherVerificationItem, PrecheckQueueItem } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminPaginationComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-admin-teacher-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminPaginationComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="Teacher Verification Queue"
      subtitle="Administrative precheck, HR interviews, and final verification decisions (MVP-13-001)."
    >
      <button type="button" class="adm-btn" (click)="loadActiveTab()">Refresh</button>
    </ur-admin-page-header>

    <div class="tabs-bar" role="tablist" aria-label="Teacher verification stages">
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'pending'" class="adm-btn" [class.primary]="tab() === 'pending'" (click)="switchTab('pending')">
        Admin Pending Queue (MVP-13-001)
      </button>
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'precheck'" class="adm-btn" [class.primary]="tab() === 'precheck'" (click)="switchTab('precheck')">
        Precheck Queue
      </button>
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'hr'" class="adm-btn" [class.primary]="tab() === 'hr'" (click)="switchTab('hr')">
        HR Interview Queue
      </button>
    </div>

    @if (tab() === 'pending') {
      <div class="adm-card filter-bar">
        <label>
          <span>Filter by stage</span>
          <select class="adm-select" [(ngModel)]="stageFilter" name="stageFilter" (change)="page.set(1); loadPending()">
            <option value="">All pending stages</option>
            <option value="Submitted">Submitted</option>
            <option value="Prechecked">Prechecked</option>
            <option value="MoreInformation">MoreInformation</option>
            <option value="InterviewScheduled">InterviewScheduled</option>
            <option value="InterviewPassed">InterviewPassed</option>
            <option value="InterviewFailed">InterviewFailed</option>
            <option value="FinalMoreInformation">FinalMoreInformation</option>
            <option value="Reopened">Reopened</option>
          </select>
        </label>
      </div>
    }

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel
        [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'forbidden' ? 'forbidden' : stateMode() === 'error' ? 'error' : 'empty'"
        [heading]="stateHeading()"
        [message]="errorMsg()"
        [showRetry]="stateMode() === 'error'"
        (retry)="loadActiveTab()"
      />
    } @else {
      <div class="adm-card">
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Stage</th>
                <th>NIC Check</th>
                <th>Submitted (Asia/Colombo)</th>
                <th>Case</th>
              </tr>
            </thead>
            <tbody>
              @if (tab() === 'pending') {
                @for (item of pendingItems(); track item.teacherProfileId) {
                  <tr>
                    <td><strong>{{ item.fullName }}</strong></td>
                    <td><ur-admin-status-badge [label]="item.applicationStage" [tone]="stageTone(item.applicationStage)" /></td>
                    <td>
                      <ur-admin-status-badge [label]="item.nicCheckStatus" [tone]="item.nicCheckStatus === 'Matched' ? 'success' : 'warning'" />
                      @if (item.possibleNicDuplicate) {
                        <ur-admin-status-badge label="Duplicate NIC Flag" tone="danger" />
                      }
                    </td>
                    <td>{{ item.applicationSubmittedAtUtc | colomboTime }}</td>
                    <td>
                      <a class="adm-btn" [routerLink]="['/admin/teacher-approvals/final', item.teacherProfileId]">Open final case</a>
                    </td>
                  </tr>
                }
              } @else if (tab() === 'precheck') {
                @for (item of precheckItems(); track item.teacherProfileId) {
                  <tr>
                    <td><strong>{{ item.fullName }}</strong></td>
                    <td><ur-admin-status-badge label="Submitted" tone="info" /></td>
                    <td>
                      <ur-admin-status-badge [label]="item.nicCheckStatus" [tone]="item.nicCheckStatus === 'Matched' ? 'success' : 'warning'" />
                      @if (item.possibleNicDuplicate) {
                        <ur-admin-status-badge label="Duplicate NIC Flag" tone="danger" />
                      }
                    </td>
                    <td>{{ item.submittedAtUtc | colomboTime }}</td>
                    <td>
                      <a class="adm-btn primary" [routerLink]="['/admin/teacher-approvals/precheck', item.teacherProfileId]">Open precheck</a>
                    </td>
                  </tr>
                }
              } @else {
                @for (item of hrItems(); track item.teacherProfileId) {
                  <tr>
                    <td><strong>{{ item.fullName }}</strong></td>
                    <td><ur-admin-status-badge [label]="item.stage" tone="info" /></td>
                    <td>
                      <ur-admin-status-badge [label]="item.nicCheckStatus" [tone]="item.nicCheckStatus === 'Matched' ? 'success' : 'warning'" />
                    </td>
                    <td>{{ item.precheckedAtUtc | colomboTime }}</td>
                    <td>
                      <a class="adm-btn primary" [routerLink]="['/admin/teacher-approvals/hr', item.teacherProfileId]">Open HR workspace</a>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        @if (tab() === 'pending') {
          <ur-admin-pagination [page]="page()" [totalPages]="totalPages()" [totalCount]="totalCount()" (pageChange)="page.set($event); loadPending()" />
        }
      </div>
    }
  `,
  styles: [`
    .tabs-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
    .filter-bar { margin-bottom: 16px; display: flex; gap: 12px; flex-wrap: wrap; }
    .filter-bar label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 220px; }
  `],
})
export class TeacherApprovalsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly tab = signal<'pending' | 'precheck' | 'hr'>('pending');
  readonly page = signal(1);
  readonly totalPages = signal(0);
  readonly totalCount = signal(0);
  stageFilter = '';

  readonly pendingItems = signal<PendingTeacherVerificationItem[]>([]);
  readonly precheckItems = signal<PrecheckQueueItem[]>([]);
  readonly hrItems = signal<HrQueueItem[]>([]);

  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'forbidden' | 'unavailable'>('loading');
  readonly stateHeading = signal('Teacher Queue');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    if (!this.session.hasRole(['admin']) && this.session.hasRole(['hr'])) {
      this.tab.set('hr');
    }
    this.loadActiveTab();
  }

  switchTab(next: 'pending' | 'precheck' | 'hr'): void {
    this.tab.set(next);
    this.page.set(1);
    this.loadActiveTab();
  }

  loadActiveTab(): void {
    if (this.tab() === 'pending') this.loadPending();
    else if (this.tab() === 'precheck') this.loadPrecheck();
    else this.loadHr();
  }

  loadPending(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.setUnavailable('Sign in with a live Admin account to access the MVP-13-001 teacher verification queue.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listPendingTeachers(this.page(), 20, this.stageFilter || undefined).subscribe({
      next: (res) => {
        this.pendingItems.set(res.items);
        this.totalPages.set(res.totalPages);
        this.totalCount.set(res.totalCount);
        this.setListState(res.items.length, 'No pending teacher applications match your filter.');
      },
      error: (err) => this.handleError(err),
    });
  }

  loadPrecheck(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin'])) {
      this.setUnavailable('Sign in with a live Admin account to access the Precheck queue.');
      return;
    }
    this.stateMode.set('loading');
    this.api.listPrecheckQueue(1, 20).subscribe({
      next: (items) => {
        this.precheckItems.set(items);
        this.setListState(items.length, 'No applications are waiting for administrative precheck.');
      },
      error: (err) => this.handleError(err),
    });
  }

  loadHr(): void {
    if (this.session.previewRole() || !this.session.hasRole(['hr'])) {
      this.setUnavailable(
        this.session.previewRole()
          ? 'Sign in with an authorized HR account to access the HR interview queue.'
          : 'HR role required: backend /api/v1/hr/teacher-applications enforces the HrOnly policy. Admins can view interview history inside each Final Teacher Case.',
      );
      return;
    }
    this.stateMode.set('loading');
    this.api.listHrQueue(1, 20).subscribe({
      next: (items) => {
        this.hrItems.set(items);
        this.setListState(items.length, 'No applications are waiting for HR interview.');
      },
      error: (err) => this.handleError(err),
    });
  }

  private setListState(count: number, emptyText: string): void {
    if (count === 0) {
      this.stateMode.set('empty');
      this.stateHeading.set('Queue is empty');
      this.errorMsg.set(emptyText);
    } else {
      this.stateMode.set('ready');
    }
  }

  private setUnavailable(msg: string): void {
    this.stateMode.set('unavailable');
    this.stateHeading.set('Queue unavailable');
    this.errorMsg.set(msg);
  }

  private handleError(err: { status?: number; error?: { detail?: string } }): void {
    if (err?.status === 403) {
      this.stateMode.set('forbidden');
      this.stateHeading.set('Access denied');
      this.errorMsg.set('Your current role is not authorized to view this queue.');
    } else {
      this.stateMode.set('error');
      this.stateHeading.set('Failed to load queue');
      this.errorMsg.set(err?.error?.detail || 'Please retry.');
    }
  }

  stageTone(stage: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
    if (stage === 'InterviewPassed') return 'success';
    if (stage === 'InterviewFailed') return 'danger';
    if (stage.includes('MoreInformation')) return 'warning';
    return 'info';
  }
}
