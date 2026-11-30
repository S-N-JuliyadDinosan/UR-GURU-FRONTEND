import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

interface PrecheckQueueItem {
  teacherProfileId: string;
  fullName: string;
  submittedAtUtc: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
}

interface FinalReviewItem {
  teacherProfileId: string;
  fullName: string;
  stage: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
  submittedAtUtc: string;
}

interface InterviewQueueItem {
  teacherProfileId: string;
  fullName: string;
  stage: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
}

interface PrecheckDetail {
  teacherProfileId: string;
  stage: string;
  fullName: string;
  email: string;
  nicNumber: string;
  contactNumber: string;
  districtCity: string;
  nicCheckStatus: string;
  possibleNicDuplicate: boolean;
  currentOccupation: string;
  experienceMonths: number;
  teachingMedium: string;
}

@Component({
  selector: 'ur-admin-teacher-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page">
      <header class="head">
        <div>
          <h1>Teacher Approvals &amp; HR Review</h1>
          <p>Review precheck queues, HR interview queues, and final approval decisions.</p>
        </div>
        <button type="button" class="btn" (click)="loadAll()" [disabled]="isPreviewMode()">Refresh</button>
      </header>

      @if (isPreviewMode()) {
        <div class="notice">Preview mode is active. Sign in with an Admin or Operations account to load live teacher applications.</div>
      }
      @if (errorMessage()) {
        <div class="error">{{ errorMessage() }}</div>
      }
      @if (statusMessage()) {
        <div class="ok">{{ statusMessage() }}</div>
      }

      <div class="tabs">
        <button type="button" [class.active]="tab() === 'precheck'" (click)="tab.set('precheck')">
          Precheck ({{ precheckQueue().length }})
        </button>
        <button type="button" [class.active]="tab() === 'hr'" (click)="tab.set('hr')">
          HR Interviews ({{ hrQueue().length }})
        </button>
        <button type="button" [class.active]="tab() === 'final'" (click)="tab.set('final')">
          Final Review ({{ finalQueue().length }})
        </button>
      </div>

      <div class="grid">
        <div class="list-panel">
          @if (tab() === 'precheck') {
            @for (item of precheckQueue(); track item.teacherProfileId) {
              <button type="button" class="row-card" (click)="selectTeacher(item.teacherProfileId)">
                <strong>{{ item.fullName }}</strong>
                <span>NIC: {{ item.nicCheckStatus }} {{ item.possibleNicDuplicate ? '· Possible duplicate' : '' }}</span>
              </button>
            } @empty {
              <p class="muted">No applications waiting in precheck.</p>
            }
          } @else if (tab() === 'hr') {
            @for (item of hrQueue(); track item.teacherProfileId) {
              <button type="button" class="row-card" (click)="selectTeacher(item.teacherProfileId)">
                <strong>{{ item.fullName }}</strong>
                <span>Stage: {{ item.stage }}</span>
              </button>
            } @empty {
              <p class="muted">No applications waiting in HR interview queue.</p>
            }
          } @else {
            @for (item of finalQueue(); track item.teacherProfileId) {
              <button type="button" class="row-card" (click)="selectTeacher(item.teacherProfileId)">
                <strong>{{ item.fullName }}</strong>
                <span>Stage: {{ item.stage }}</span>
              </button>
            } @empty {
              <p class="muted">No applications waiting in final review.</p>
            }
          }
        </div>

        <div class="detail-panel">
          @if (selectedDetail(); as d) {
            <h2>{{ d.fullName }}</h2>
            <dl class="meta">
              <dt>Stage</dt><dd>{{ d.stage }}</dd>
              <dt>Email</dt><dd>{{ d.email }}</dd>
              <dt>NIC</dt><dd>{{ d.nicNumber }} ({{ d.nicCheckStatus }})</dd>
              <dt>District</dt><dd>{{ d.districtCity }}</dd>
              <dt>Occupation</dt><dd>{{ d.currentOccupation }} ({{ d.experienceMonths }} months)</dd>
              <dt>Medium</dt><dd>{{ d.teachingMedium }}</dd>
            </dl>

            <div class="decision-box">
              <label>
                <span>Decision</span>
                <select [(ngModel)]="decision" name="decision">
                  <option value="Approve">Approve</option>
                  <option value="RequestInfo">Request Info</option>
                  <option value="Reject">Reject</option>
                </select>
              </label>
              <label>
                <span>Reason / Notes</span>
                <textarea [(ngModel)]="reason" name="reason" rows="2" placeholder="Provide review rationale..."></textarea>
              </label>
              <div class="actions">
                @if (tab() === 'precheck') {
                  <button type="button" class="btn primary" (click)="submitPrecheck(d.teacherProfileId)">Submit Precheck</button>
                }
                @if (tab() === 'final') {
                  <button type="button" class="btn primary" (click)="submitFinalReview(d.teacherProfileId)">Submit Final Decision</button>
                }
              </div>
            </div>
          } @else {
            <p class="muted">Select an applicant from the queue to inspect details and submit a decision.</p>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    .page { padding: 20px; display: grid; gap: 16px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .head h1 { margin: 0 0 4px; font-size: 22px; color: #0f172a; }
    .head p { margin: 0; font-size: 13px; color: #475569; }
    .tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .tabs button { padding: 7px 14px; border: 1px solid #cbd5e1; border-radius: 999px; background: #fff; font-weight: 600; font-size: 13px; cursor: pointer; }
    .tabs button.active { background: #0d47ff; color: #fff; border-color: #0d47ff; }
    .grid { display: grid; grid-template-columns: 320px 1fr; gap: 16px; align-items: start; }
    .list-panel, .detail-panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; display: grid; gap: 10px; }
    .row-card { text-align: left; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; display: grid; gap: 4px; cursor: pointer; }
    .meta { display: grid; grid-template-columns: 120px 1fr; gap: 6px 12px; font-size: 13px; margin: 0; }
    .meta dt { font-weight: 600; color: #475569; }
    .meta dd { margin: 0; color: #0f172a; }
    .decision-box { display: grid; gap: 10px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    .decision-box label { display: grid; gap: 4px; font-size: 12px; font-weight: 600; color: #334155; }
    .decision-box select, .decision-box textarea { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
    .btn { padding: 8px 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-weight: 600; cursor: pointer; }
    .btn.primary { background: #0d47ff; color: #fff; border-color: #0d47ff; }
    .notice { background: #fef3c7; color: #92400e; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .error { background: #fef2f2; color: #b91c1c; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .ok { background: #f0fdf4; color: #166534; padding: 10px 12px; border-radius: 8px; font-size: 13px; }
    .muted { color: #64748b; font-size: 13px; margin: 0; }
    @media (max-width: 840px) { .grid { grid-template-columns: 1fr; } }
  `],
})
export class TeacherApprovalsPageComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly tab = signal<'precheck' | 'hr' | 'final'>('precheck');
  readonly precheckQueue = signal<PrecheckQueueItem[]>([]);
  readonly hrQueue = signal<InterviewQueueItem[]>([]);
  readonly finalQueue = signal<FinalReviewItem[]>([]);
  readonly selectedDetail = signal<PrecheckDetail | null>(null);
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');

  decision = 'Approve';
  reason = '';

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    if (!this.isPreviewMode()) {
      this.loadAll();
    }
  }

  loadAll(): void {
    this.errorMessage.set('');
    this.api.get<PrecheckQueueItem[]>('/admin/teacher-applications').subscribe({
      next: (items) => this.precheckQueue.set(items ?? []),
      error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to load precheck queue.'),
    });
    this.api.get<InterviewQueueItem[]>('/hr/teacher-applications?page=1&pageSize=20').subscribe({
      next: (items) => this.hrQueue.set(items ?? []),
    });
    this.api.get<FinalReviewItem[]>('/admin/teacher-applications/final-review').subscribe({
      next: (items) => this.finalQueue.set(items ?? []),
    });
  }

  selectTeacher(teacherId: string): void {
    this.api.get<PrecheckDetail>(`/admin/teacher-applications/${teacherId}`).subscribe({
      next: (detail) => this.selectedDetail.set(detail),
      error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to load teacher details.'),
    });
  }

  submitPrecheck(teacherId: string): void {
    this.statusMessage.set('');
    this.errorMessage.set('');
    this.api.post(`/admin/teacher-applications/${teacherId}/precheck`, { decision: this.decision, reason: this.reason }).subscribe({
      next: () => {
        this.statusMessage.set('Precheck decision submitted.');
        this.reason = '';
        this.loadAll();
      },
      error: (err) => this.errorMessage.set(err?.error?.message || 'Precheck submission failed.'),
    });
  }

  submitFinalReview(teacherId: string): void {
    this.statusMessage.set('');
    this.errorMessage.set('');
    this.api.post(`/admin/teacher-applications/${teacherId}/final-review`, { decision: this.decision, reason: this.reason }).subscribe({
      next: () => {
        this.statusMessage.set('Final review decision submitted.');
        this.reason = '';
        this.loadAll();
      },
      error: (err) => this.errorMessage.set(err?.error?.message || 'Final review submission failed.'),
    });
  }
}
