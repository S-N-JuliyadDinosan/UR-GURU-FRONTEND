import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, AdminClassDetail } from '../../shared/admin-api.service';
import { AdminConfirmDialogComponent, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-class-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, AdminConfirmDialogComponent],
  template: `
    <ur-admin-page-header
      title="Class Detail & Publication"
      subtitle="Manage class offering publication (MVP-13-005) and inspect batch seat capacities."
      backRoute="/admin/class-management"
      backLabel="Back to classes"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else if (detail(); as c) {
      <section class="adm-card class-head-card">
        <div class="head-row">
          <div>
            <h2>{{ c.title }}</h2>
            <p class="sub">Teacher: {{ c.teacherName }} · Grade {{ c.grade }} · {{ c.medium }}</p>
          </div>
          <ur-admin-status-badge [label]="c.status" [tone]="c.status === 'Published' ? 'success' : c.status === 'Archived' ? 'neutral' : 'warning'" />
        </div>
        <p class="desc">{{ c.description }}</p>
        <dl class="kv-row">
          <div><dt>Subjects</dt><dd>{{ c.subjects.join(', ') || 'None' }}</dd></div>
          <div><dt>Active Enrollments (Preserved)</dt><dd>{{ c.totalActiveEnrollments }}</dd></div>
          <div><dt>Teacher Eligible</dt><dd>{{ c.teacherApproved && c.teacherPublished && c.teacherActive ? 'Yes' : 'No (unapproved, hidden, or suspended)' }}</dd></div>
          <div><dt>Tutor’s proposed hourly rate</dt><dd>{{ rateLabel() ?? 'No valid rate saved' }}</dd></div>
        </dl>
        @if (!rateLabel() && c.status === 'Draft') {
          <p class="desc">Ask the tutor to save a rate between LKR 100 and LKR 500 before publishing.</p>
        }

        @if (actionMsg()) {
          <p class="ok-msg" role="status">{{ actionMsg() }}</p>
        }

        @if (isLiveAdmin() && c.status !== 'Archived') {
          <div class="actions">
            @if (c.status === 'Published') {
              <button type="button" class="adm-btn danger" (click)="openPubDialog(false)">Hide Class from Discovery</button>
            } @else {
              <button type="button" class="adm-btn primary" [disabled]="!canPublish()" (click)="openPubDialog(true)">Publish Class</button>
            }
          </div>
        }
      </section>

      <section class="adm-card" style="margin-top: 16px;">
        <h2>Batches &amp; Seat Capacities</h2>
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Dates</th>
                <th>Capacity</th>
                <th>Confirmed</th>
                <th>Reserved</th>
                <th>Remaining</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (b of c.batches; track b.batchId) {
                <tr>
                  <td><strong>{{ b.batchName }}</strong> <ur-admin-status-badge [label]="b.status" tone="info" /></td>
                  <td>{{ b.startsOn }} – {{ b.endsOn }}</td>
                  <td>{{ b.capacity }}</td>
                  <td>{{ b.confirmedSeats }}</td>
                  <td>{{ b.activeReservations }}</td>
                  <td>{{ b.remainingSeats }}</td>
                  <td><a class="adm-btn" [routerLink]="['/admin/class-management', c.classId, 'batches', b.batchId]">Adjust capacity</a></td>
                </tr>
              } @empty {
                <tr><td colspan="7">No batches created for this class.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }

    <ur-admin-confirm-dialog
      [open]="dialogOpen()"
      [title]="targetPublish() ? 'Publish Class Offering' : 'Hide Class Offering'"
      [summary]="targetPublish() ? 'Confirm the tutor’s proposed rate of ' + dialogRateLabel() + ' and publish this class to public discovery.' : 'Hide this class from public discovery without affecting existing student enrollments.'"
      [confirmLabel]="targetPublish() ? 'Confirm rate and publish' : 'Hide'"
      [tone]="targetPublish() ? 'primary' : 'danger'"
      [busy]="busy()"
      [errorText]="dialogErr()"
      (cancel)="dialogOpen.set(false)"
      (confirm)="submitPub($event)"
    />
  `,
  styles: [`
    .class-head-card { display: grid; gap: 14px; }
    .head-row { display: flex; justify-content: space-between; align-items: start; gap: 12px; flex-wrap: wrap; }
    .head-row h2 { margin: 0; font-size: 20px; }
    .sub { margin: 4px 0 0; font-size: 13px; color: #475569; }
    .desc { margin: 0; font-size: 14px; color: #1e293b; }
    .kv-row { display: flex; gap: 24px; flex-wrap: wrap; margin: 0; font-size: 14px; }
    .kv-row dt { font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; }
    .kv-row dd { margin: 2px 0 0; font-weight: 600; }
    .ok-msg { margin: 0; padding: 10px 12px; border-radius: 10px; background: #ecfdf5; color: #065f46; font-size: 13px; font-weight: 600; }
    .actions { display: flex; gap: 10px; }
  `],
})
export class ClassDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly detail = signal<AdminClassDetail | null>(null);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly actionMsg = signal('');

  readonly dialogOpen = signal(false);
  readonly targetPublish = signal(false);
  readonly busy = signal(false);
  readonly dialogErr = signal('');
  private readonly reviewedRate = signal<number | undefined>(undefined);
  readonly dialogRateLabel = computed(() => this.formatRate(this.reviewedRate()));
  readonly rateLabel = computed(() => {
    const rate = this.detail()?.proposedHourlyRate;
    return typeof rate === 'number' && Number.isInteger(rate) && rate >= 100 && rate <= 500
      ? this.formatRate(rate)
      : null;
  });

  readonly isLiveAdmin = computed(() => !this.session.previewRole() && this.session.hasRole(['admin']));
  readonly canPublish = computed(() => {
    const c = this.detail();
    return !!c && c.status === 'Draft' && !!this.rateLabel() && c.teacherApproved && c.teacherPublished && c.teacherActive && c.subjects.length > 0;
  });

  private formatRate(rate: number | undefined): string {
    return rate === undefined ? '' : `LKR ${rate} per hour, per student`;
  }

  private classId = '';

  ngOnInit(): void {
    this.classId = this.route.snapshot.paramMap.get('classId') ?? '';
    this.load();
  }

  load(): void {
    this.stateMode.set('loading');
    this.api.getClassDetail(this.classId).subscribe({
      next: (c) => {
        this.detail.set(c);
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 404 ? 'Class not found' : 'Unable to load class');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  openPubDialog(publish: boolean): void {
    if (!this.isLiveAdmin() || (publish && !this.canPublish())) return;
    this.reviewedRate.set(publish ? this.detail()?.proposedHourlyRate ?? undefined : undefined);
    this.targetPublish.set(publish);
    this.dialogErr.set('');
    this.dialogOpen.set(true);
  }

  submitPub(reason: string): void {
    if (!this.dialogOpen() || this.busy() || !this.isLiveAdmin()) return;
    this.busy.set(true);
    this.dialogErr.set('');
    this.api.setClassPublication(this.classId, this.targetPublish(), reason, this.reviewedRate()).subscribe({
      next: () => {
        this.busy.set(false);
        this.dialogOpen.set(false);
        this.actionMsg.set(this.targetPublish() ? 'Class published.' : 'Class hidden from public discovery.');
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.dialogErr.set(err?.error?.detail || 'Failed to update class publication.');
      },
    });
  }
}
