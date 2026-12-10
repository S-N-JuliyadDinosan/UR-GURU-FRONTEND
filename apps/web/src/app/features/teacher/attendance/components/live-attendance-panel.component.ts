import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import {
  ClassBatchSummaryDto,
  LiveSessionDto,
  LiveSessionsApiService,
  StudentLiveAttendanceSummaryDto,
  TeacherClassSummaryDto,
} from '../../live-sessions-api.service';

@Component({
  selector: 'ur-teacher-live-attendance-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (!isPreviewMode()) {
      <section class="att-panel" aria-label="Official live session attendance">
        <div class="att-head">
          <div>
            <h2>Official Webhook-Backed Attendance</h2>
            <p>Fetched directly from GET /api/v1/teacher/sessions/{{ '{' }}sessionId{{ '}' }}/attendance.</p>
          </div>
          <button type="button" class="att-btn" (click)="loadClasses()">Refresh</button>
        </div>

        <div class="att-selectors">
          <select [(ngModel)]="selectedClassId" name="attClassId" (change)="onClassChange()">
            <option value="">Select class</option>
            @for (c of classes(); track c.id) {
              <option [value]="c.id">{{ c.title }}</option>
            }
          </select>
          <select [(ngModel)]="selectedBatchId" name="attBatchId" (change)="onBatchChange()" [disabled]="!selectedClassId">
            <option value="">Select batch</option>
            @for (b of batches(); track b.id) {
              <option [value]="b.id">{{ b.batchName }}</option>
            }
          </select>
          <select [(ngModel)]="selectedSessionId" name="attSessionId" (change)="loadAttendance()" [disabled]="!selectedBatchId">
            <option value="">Select session</option>
            @for (s of sessions(); track s.id) {
              <option [value]="s.id">{{ s.title }} ({{ s.status }})</option>
            }
          </select>
        </div>

        @if (errorMessage()) {
          <div class="att-error">{{ errorMessage() }}</div>
        }

        @if (records().length > 0) {
          <div class="att-list">
            @for (r of records(); track r.studentId) {
              <article class="att-row">
                <div>
                  <strong>{{ r.studentName }}</strong>
                  <small>Total attended: {{ r.totalAttendedSeconds }}s · {{ r.intervals.length }} interval(s)</small>
                </div>
                <div class="att-intervals">
                  @for (iv of r.intervals; track iv.id) {
                    <span>
                      {{ iv.joinedAtUtc | date: 'shortTime' }} – {{ iv.leftAtUtc ? (iv.leftAtUtc | date: 'shortTime') : 'Active' }}
                      ({{ iv.durationSeconds }}s{{ iv.isReconciled ? ', reconciled' : '' }})
                    </span>
                  }
                </div>
              </article>
            }
          </div>
        } @else if (selectedSessionId && !loading()) {
          <p class="att-muted">No official attendance intervals recorded for this session yet.</p>
        }
      </section>
    }
  `,
  styles: [`
    .att-panel { background: #fff; border: 1px solid #dbe4f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; display: grid; gap: 12px; }
    .att-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .att-head h2 { margin: 0 0 4px; font-size: 16px; color: #0f172a; }
    .att-head p { margin: 0; font-size: 12px; color: #475569; }
    .att-selectors { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
    .att-selectors select { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
    .att-btn { padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-size: 12px; font-weight: 600; cursor: pointer; }
    .att-list { display: grid; gap: 8px; }
    .att-row { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; display: grid; gap: 6px; }
    .att-row small { display: block; font-size: 12px; color: #475569; }
    .att-intervals { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; color: #1e293b; }
    .att-error { background: #fef2f2; color: #b91c1c; padding: 8px 10px; border-radius: 8px; font-size: 13px; }
    .att-muted { color: #64748b; font-size: 13px; margin: 0; }
  `],
})
export class TeacherLiveAttendancePanelComponent implements OnInit {
  private readonly liveApi = inject(LiveSessionsApiService);
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);

  readonly classes = signal<TeacherClassSummaryDto[]>([]);
  readonly batches = signal<ClassBatchSummaryDto[]>([]);
  readonly sessions = signal<LiveSessionDto[]>([]);
  readonly records = signal<StudentLiveAttendanceSummaryDto[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  selectedClassId = '';
  selectedBatchId = '';
  selectedSessionId = '';

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    if (this.isPreviewMode()) return;
    const qp = this.route.snapshot.queryParamMap;
    this.selectedClassId = qp.get('classId') ?? '';
    this.selectedBatchId = qp.get('batchId') ?? '';
    this.selectedSessionId = qp.get('session') ?? '';
    this.loadClasses();
    if (this.selectedSessionId) {
      this.loadAttendance();
    }
  }

  loadClasses(): void {
    this.liveApi.listTeacherClasses().subscribe({
      next: (res) => {
        this.classes.set(res.items ?? []);
        if (this.selectedClassId) this.onClassChange();
      },
    });
  }

  onClassChange(): void {
    if (!this.selectedClassId) return;
    this.liveApi.listClassBatches(this.selectedClassId).subscribe({
      next: (list) => {
        this.batches.set(list ?? []);
        if (this.selectedBatchId) this.onBatchChange();
      },
    });
  }

  onBatchChange(): void {
    if (!this.selectedBatchId) return;
    this.liveApi.listBatchSessions(this.selectedBatchId).subscribe({
      next: (res) => this.sessions.set(res.items ?? []),
    });
  }

  loadAttendance(): void {
    if (!this.selectedSessionId) return;
    this.loading.set(true);
    this.errorMessage.set('');
    this.liveApi.getSessionAttendance(this.selectedSessionId).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.records.set(res.items ?? []);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to load attendance.');
      },
    });
  }
}
