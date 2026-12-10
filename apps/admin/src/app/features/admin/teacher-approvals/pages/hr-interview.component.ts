import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { AdminApiService, StaffInterview } from '../../shared/admin-api.service';
import { AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent } from '../../shared/admin-ui.components';
import { ColomboTimePipe, colomboLocalToUtcIso } from '../../shared/colombo-time.pipe';

@Component({
  selector: 'ur-hr-interview-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageHeaderComponent, AdminStatePanelComponent, AdminStatusBadgeComponent, ColomboTimePipe],
  template: `
    <ur-admin-page-header
      title="HR Interview Workspace"
      subtitle="Schedule Google Meet interviews (Asia/Colombo) and record live screening outcomes."
      backRoute="/admin/teacher-approvals"
      backLabel="Back to teacher queue"
    >
      <button type="button" class="adm-btn" (click)="load()">Refresh</button>
    </ur-admin-page-header>

    <div class="disclaimer-box" role="note">
      Manual HR screening compares the applicant with their physical NIC during the call. It does not constitute official government/DRP verification.
    </div>

    @if (stateMode() !== 'ready') {
      <ur-admin-state-panel [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'forbidden' ? 'forbidden' : stateMode() === 'not-found' ? 'not-found' : 'error'" [heading]="stateHeading()" [message]="errorMsg()" [showRetry]="stateMode() === 'error'" (retry)="load()" />
    } @else {
      <div class="adm-grid-2">
        <section class="adm-card form-panel">
          <h2>Schedule Google Meet Interview</h2>
          <form class="form-grid" (ngSubmit)="schedule()">
            <label>
              <span>Interview Date &amp; Time (Asia/Colombo)</span>
              <input class="adm-input" type="datetime-local" [(ngModel)]="scheduledLocal" name="scheduledLocal" required />
            </label>
            <label>
              <span>Google Meet Link</span>
              <input class="adm-input" type="url" [(ngModel)]="meetLink" name="meetLink" required placeholder="https://meet.google.com/xxx-xxxx-xxx" />
            </label>
            @if (formErr()) {
              <p class="err" role="alert">{{ formErr() }}</p>
            }
            @if (formOk()) {
              <p class="ok" role="status">{{ formOk() }}</p>
            }
            <button type="submit" class="adm-btn primary" [disabled]="busy()">
              {{ busy() ? 'Scheduling...' : 'Schedule Interview' }}
            </button>
          </form>
        </section>

        <section class="adm-card form-panel">
          <h2>Interviews &amp; Outcomes</h2>
          @if (outcomeError()) {
            <p class="err" role="alert">{{ outcomeError() }}</p>
          }
          @if (outcomeSuccess()) {
            <p class="ok" role="status">{{ outcomeSuccess() }}</p>
          }
          @for (iv of interviews(); track iv.id) {
            <article class="iv-card">
              <div class="iv-head">
                <strong>{{ iv.scheduledAtUtc | colomboTime }}</strong>
                <ur-admin-status-badge [label]="iv.result" [tone]="iv.result === 'Passed' ? 'success' : iv.result === 'Failed' ? 'danger' : 'info'" />
              </div>
              <div class="iv-meta">Meet link: <a [href]="iv.meetLink" target="_blank" rel="noopener noreferrer">{{ iv.meetLink }}</a></div>
              <div class="iv-meta">Notification: {{ iv.notificationStatus }}</div>
              @if (iv.notificationStatus === 'Failed') {
                <div>
                  <button type="button" class="adm-btn" [disabled]="busy()" (click)="retryNotification(iv.id)">Retry Notification</button>
                </div>
              }
              @if (iv.reason) {
                <p class="iv-reason">{{ iv.reason }}</p>
              }
              @if (iv.result === 'Scheduled') {
                <div class="outcome-form">
                  <label>
                    <span>Outcome Reason (required)</span>
                    <input class="adm-input" [(ngModel)]="outcomeReason" [name]="'reason-' + iv.id" placeholder="Notes from live verification..." />
                  </label>
                  <div class="outcome-btns">
                    <button type="button" class="adm-btn success" [disabled]="busy() || outcomeReason.trim().length < 3" (click)="recordOutcome(iv.id, 'Passed')">Pass</button>
                    <button type="button" class="adm-btn" [disabled]="busy() || outcomeReason.trim().length < 3" (click)="recordOutcome(iv.id, 'MoreInformation')">More Info</button>
                    <button type="button" class="adm-btn danger" [disabled]="busy() || outcomeReason.trim().length < 3" (click)="recordOutcome(iv.id, 'Failed')">Fail</button>
                  </div>
                </div>
              }
            </article>
          } @empty {
            <p class="muted">No interviews scheduled yet for this teacher.</p>
          }
        </section>
      </div>
    }
  `,
  styles: [`
    .disclaimer-box { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 12px 16px; border-radius: 12px; font-size: 13px; font-weight: 600; margin-bottom: 16px; }
    .form-panel { display: grid; gap: 14px; align-content: start; }
    .form-panel h2 { margin: 0; font-size: 18px; }
    .form-grid { display: grid; gap: 12px; }
    .form-grid label, .outcome-form label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .iv-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; display: grid; gap: 8px; background: #f8fafc; }
    .iv-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .iv-meta { font-size: 13px; color: #475569; word-break: break-all; }
    .iv-reason { margin: 0; font-size: 13px; color: #0f172a; }
    .outcome-form { display: grid; gap: 8px; border-top: 1px solid #e2e8f0; padding-top: 10px; }
    .outcome-btns { display: flex; gap: 8px; flex-wrap: wrap; }
    .err { margin: 0; color: #b91c1c; font-size: 13px; }
    .ok { margin: 0; color: #065f46; font-size: 13px; font-weight: 600; }
    .muted { color: #64748b; font-size: 14px; margin: 0; }
  `],
})
export class HrInterviewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly interviews = signal<StaffInterview[]>([]);
  readonly stateMode = signal<'loading' | 'ready' | 'error' | 'forbidden' | 'not-found'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');
  readonly busy = signal(false);
  readonly formErr = signal('');
  readonly formOk = signal('');
  readonly outcomeError = signal('');
  readonly outcomeSuccess = signal('');

  scheduledLocal = '';
  meetLink = '';
  outcomeReason = '';
  private teacherId = '';

  ngOnInit(): void {
    this.teacherId = this.route.snapshot.paramMap.get('teacherId') ?? '';
    this.load();
  }

  load(): void {
    if (this.session.previewRole() || !this.session.hasRole(['admin', 'hr'])) {
      this.stateMode.set('forbidden');
      this.stateHeading.set(this.session.previewRole() ? 'Unavailable in preview mode' : 'Admin or HR role required');
      this.errorMsg.set(
        this.session.previewRole()
          ? 'Sign in with an Admin or HR account to schedule or record interviews.'
          : 'Scheduling interviews and recording outcomes requires an Admin or HR role.',
      );
      return;
    }
    this.stateMode.set('loading');
    this.api.listHrInterviews(this.teacherId).subscribe({
      next: (rows) => {
        this.interviews.set(rows);
        this.stateMode.set('ready');
      },
      error: (err) => {
        this.stateMode.set(err?.status === 403 ? 'forbidden' : err?.status === 404 ? 'not-found' : 'error');
        this.stateHeading.set(err?.status === 403 ? 'Interview access denied' : 'Unable to load HR interviews');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  schedule(): void {
    const utcIso = colomboLocalToUtcIso(this.scheduledLocal);
    if (!utcIso || !this.meetLink.trim()) {
      this.formErr.set('Valid Asia/Colombo date/time and Google Meet link are required.');
      return;
    }
    this.busy.set(true);
    this.formErr.set('');
    this.formOk.set('');
    this.api.scheduleHrInterview(this.teacherId, utcIso, this.meetLink.trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.formOk.set('Interview scheduled and notification dispatched.');
        this.scheduledLocal = '';
        this.meetLink = '';
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.formErr.set(err?.error?.detail || 'Unable to schedule interview.');
      },
    });
  }

  recordOutcome(interviewId: string, result: 'Passed' | 'Failed' | 'MoreInformation'): void {
    this.busy.set(true);
    this.outcomeError.set('');
    this.outcomeSuccess.set('');
    this.api.recordHrOutcome(this.teacherId, interviewId, result, this.outcomeReason.trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.outcomeSuccess.set(`Interview outcome recorded: ${result}.`);
        this.outcomeReason = '';
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.outcomeError.set(err?.error?.detail || err?.error?.error || 'Unable to record outcome.');
      },
    });
  }

  retryNotification(interviewId: string): void {
    this.busy.set(true);
    this.formErr.set('');
    this.formOk.set('');
    this.api.retryHrInterviewNotification(this.teacherId, interviewId).subscribe({
      next: () => {
        this.busy.set(false);
        this.formOk.set('Interview notification retried successfully.');
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.formErr.set(err?.error?.detail || 'Notification retry failed.');
      },
    });
  }
}
