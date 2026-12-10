import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { LiveKitService } from '@ur/integrations/livekit/livekit.service';
import { Room, RoomEvent } from 'livekit-client';
import {
  ClassBatchSummaryDto,
  LiveSessionDto,
  LiveSessionsApiService,
  StudentLiveAttendanceSummaryDto,
  mapPublishSources,
  TeacherClassSummaryDto,
} from '../../live-sessions-api.service';
import { TEACHER_LIVE_CONFIG, providerUrl } from '../../live-classroom.model';
import { LiveMeetingRoomComponent } from '../../../shared/live-classroom/live-meeting-room.component';

interface BatchStudentDto {
  studentId: string;
  displayName: string;
  status: string;
}

@Component({
  selector: 'ur-teacher-live-manage',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LiveMeetingRoomComponent],
  template: `
    @if (!isPreviewMode()) {
      @if (activeRoom(); as room) {
        <div class="lm-meeting-wrap">
          <ur-live-meeting-room
            [room]="room"
            role="teacher"
            [sessionId]="connectedSessionId() || ''"
            [sessionTitle]="activeSession()?.title || 'Live Session'"
            [classTitle]="activeClassTitle()"
            [batchName]="activeBatchName()"
            [actualStartAtUtc]="activeSession()?.actualStartAtUtc || null"
            [cameraAllowed]="mediaPermissions().camera"
            [microphoneAllowed]="mediaPermissions().microphone"
            [screenAllowed]="mediaPermissions().screenShare"
            [enrolledStudents]="batchStudents()"
            [attendanceRows]="attendanceRows()"
            [attendanceLoading]="attendanceLoading()"
            [moderationBusy]="busy()"
            [statusBanner]="errorMessage() || statusMessage()"
            (leaveRoom)="leaveRoom()"
            (endClass)="endActiveSession()"
            (muteParticipant)="muteStudent(connectedSessionId() || '', $event.studentId)"
            (removeParticipant)="removeStudent(connectedSessionId() || '', $event.studentId)"
            (toggleScreenShare)="toggleScreenShare(connectedSessionId() || '', $event.studentId, $event.canScreenShare)"
            (refreshAttendance)="loadAttendance(connectedSessionId() || '')"
          />
        </div>
      } @else {
        <section class="live-manage-panel" aria-label="Backend live session management">
          <div class="lm-head">
            <div>
              <h2>Authorized Batch Sessions &amp; LiveKit</h2>
              <p>Schedule, manage, start/join, moderate, and end live sessions backed by UR GURU API.</p>
            </div>
            <button type="button" class="lm-btn" (click)="loadClasses()" [disabled]="busy()">Refresh</button>
          </div>

          <div class="lm-selectors">
            <label>
              <span>Class</span>
              <select [(ngModel)]="selectedClassId" name="selectedClassId" (change)="onClassChange()">
                <option value="">Select class</option>
                @for (c of classes(); track c.id) {
                  <option [value]="c.id">{{ c.title }} ({{ c.status }})</option>
                }
              </select>
            </label>
            <label>
              <span>Batch</span>
              <select [(ngModel)]="selectedBatchId" name="selectedBatchId" (change)="onBatchChange()" [disabled]="!selectedClassId">
                <option value="">Select batch</option>
                @for (b of batches(); track b.id) {
                  <option [value]="b.id">{{ b.batchName }} ({{ b.status }})</option>
                }
              </select>
            </label>
          </div>

          @if (errorMessage()) {
            <div class="lm-alert error" role="alert">{{ errorMessage() }}</div>
          }
          @if (statusMessage()) {
            <div class="lm-alert ok" role="status">{{ statusMessage() }}</div>
          }

          @if (selectedBatchId) {
            <form class="lm-schedule-form" (ngSubmit)="scheduleSession()">
              <h3>Schedule New Session</h3>
              <div class="lm-form-grid">
                <input type="text" [(ngModel)]="newTitle" name="newTitle" placeholder="Session title" required />
                <input type="text" [(ngModel)]="newDescription" name="newDescription" placeholder="Description (optional)" />
                <input type="datetime-local" [(ngModel)]="newStartLocal" name="newStartLocal" required />
                <input type="datetime-local" [(ngModel)]="newEndLocal" name="newEndLocal" required />
              </div>
              <button type="submit" class="lm-btn primary" [disabled]="busy()">Schedule Session</button>
            </form>

            <div class="lm-sessions-list">
              @for (s of sessions(); track s.id) {
                <article class="lm-session-card">
                  <div class="lm-session-info">
                    <div class="lm-title-row">
                      <strong>{{ s.title }}</strong>
                      <span class="lm-badge">{{ s.status }}</span>
                      <span class="lm-badge" [class.joinable]="s.canJoinNow">
                        {{ s.canJoinNow ? 'CanJoinNow: Yes' : 'CanJoinNow: No' }}
                      </span>
                    </div>
                    <small>{{ s.scheduledStartAtUtc | date: 'medium' }} – {{ s.scheduledEndAtUtc | date: 'shortTime' }}</small>
                    @if (s.cancellationReason) {
                      <small class="lm-muted">Reason: {{ s.cancellationReason }}</small>
                    }
                  </div>
                  <div class="lm-actions">
                    <button
                      type="button"
                      class="lm-btn primary"
                      [disabled]="busy() || !s.canJoinNow || connectedSessionId() === s.id"
                      (click)="joinSession(s)"
                    >
                      {{ connectedSessionId() === s.id ? 'Connected' : s.status === 'Scheduled' ? 'Start & Join' : 'Join LiveKit' }}
                    </button>
                    @if (s.status === 'Scheduled') {
                      <button type="button" class="lm-btn" [disabled]="busy()" (click)="rescheduleQuick(s)">+15 min</button>
                      <button type="button" class="lm-btn danger" [disabled]="busy()" (click)="cancelSession(s)">Cancel</button>
                    }
                    @if (s.status === 'Active') {
                      <button type="button" class="lm-btn danger" [disabled]="busy()" (click)="endSession(s)">End Session</button>
                    }
                    <a class="lm-btn" routerLink="/teacher/attendance" [queryParams]="{ session: s.id, classId: selectedClassId, batchId: selectedBatchId }">
                      Attendance
                    </a>
                  </div>
                </article>
              } @empty {
                <p class="lm-muted">No sessions scheduled for this batch yet.</p>
              }
            </div>
          }
        </section>
      }
    }
  `,
  styles: [`
    .live-manage-panel { background: #fff; border: 1px solid #dbe4f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; display: grid; gap: 14px; }
    .lm-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .lm-head h2 { margin: 0 0 4px; font-size: 17px; color: #0f172a; }
    .lm-head p { margin: 0; font-size: 13px; color: #475569; }
    .lm-selectors, .lm-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
    .lm-selectors label { display: grid; gap: 4px; font-size: 12px; font-weight: 600; color: #334155; }
    .lm-selectors select, .lm-form-grid input { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
    .lm-schedule-form { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; display: grid; gap: 10px; }
    .lm-schedule-form h3, .lm-moderation h3 { margin: 0; font-size: 14px; color: #0f172a; }
    .lm-sessions-list { display: grid; gap: 10px; }
    .lm-session-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .lm-session-info { display: grid; gap: 4px; }
    .lm-title-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .lm-badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: #e2e8f0; color: #334155; }
    .lm-badge.joinable { background: #dcfce7; color: #166534; }
    .lm-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .lm-btn { padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-size: 12px; font-weight: 600; color: #0f172a; cursor: pointer; text-decoration: none; }
    .lm-btn.primary { background: #0d47ff; border-color: #0d47ff; color: #fff; }
    .lm-btn.danger { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
    .lm-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .lm-alert { padding: 9px 12px; border-radius: 8px; font-size: 13px; }
    .lm-alert.error { background: #fef2f2; color: #b91c1c; }
    .lm-alert.ok { background: #f0fdf4; color: #166534; }
    .lm-room-bar { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .lm-room-bar span { display: block; font-size: 12px; color: #1e40af; }
    .lm-moderation { border-top: 1px solid #e2e8f0; padding-top: 12px; display: grid; gap: 8px; }
    .lm-student-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px; background: #f8fafc; border-radius: 8px; font-size: 13px; }
    .lm-muted { color: #64748b; font-size: 12px; margin: 0; }
  `],
})
export class TeacherLiveManageComponent implements OnInit, OnDestroy {
  private readonly liveApi = inject(LiveSessionsApiService);
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);
  private readonly livekit = inject(LiveKitService);
  private readonly config = inject(TEACHER_LIVE_CONFIG);

  readonly classes = signal<TeacherClassSummaryDto[]>([]);
  readonly batches = signal<ClassBatchSummaryDto[]>([]);
  readonly sessions = signal<LiveSessionDto[]>([]);
  readonly batchStudents = signal<BatchStudentDto[]>([]);
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');
  readonly connectedSessionId = signal<string | null>(null);
  readonly connectedRoomName = signal('');
  readonly connectedIdentity = signal('');

  selectedClassId = '';
  selectedBatchId = '';
  newTitle = '';
  newDescription = '';
  newStartLocal = '';
  newEndLocal = '';

  readonly activeRoom = signal<Room | null>(null);
  readonly activeSession = signal<LiveSessionDto | null>(null);
  readonly attendanceRows = signal<StudentLiveAttendanceSummaryDto[]>([]);
  readonly attendanceLoading = signal(false);
  readonly mediaPermissions = signal(mapPublishSources([]));

  activeClassTitle(): string {
    return this.classes().find((c) => c.id === this.selectedClassId)?.title ?? 'Class';
  }

  activeBatchName(): string {
    return this.batches().find((b) => b.id === this.selectedBatchId)?.batchName ?? 'Batch';
  }

  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        void this.leaveRoom();
      });
  }

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    if (!this.isPreviewMode()) {
      this.loadClasses();
    }
  }

  ngOnDestroy(): void {
    void this.leaveRoom();
  }

  loadClasses(): void {
    this.errorMessage.set('');
    this.liveApi.listTeacherClasses().subscribe({
      next: (res) => {
        this.classes.set(res.items ?? []);
        if (!this.selectedClassId && res.items?.length) {
          this.selectedClassId = res.items[0].id;
          this.onClassChange();
        }
      },
      error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to load teacher classes.'),
    });
  }

  onClassChange(): void {
    this.selectedBatchId = '';
    this.batches.set([]);
    this.sessions.set([]);
    if (!this.selectedClassId) return;
    this.liveApi.listClassBatches(this.selectedClassId).subscribe({
      next: (list) => {
        this.batches.set(list ?? []);
        if (list?.length) {
          this.selectedBatchId = list[0].id;
          this.onBatchChange();
        }
      },
      error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to load class batches.'),
    });
  }

  onBatchChange(): void {
    this.sessions.set([]);
    this.batchStudents.set([]);
    if (!this.selectedBatchId) return;
    this.liveApi.listBatchSessions(this.selectedBatchId).subscribe({
      next: (res) => this.sessions.set(res.items ?? []),
      error: (err) => this.errorMessage.set(err?.error?.message || 'Unable to load batch sessions.'),
    });
    this.api.get<{ items: BatchStudentDto[] }>(`/teacher/batches/${this.selectedBatchId}/students?page=1&pageSize=50`).subscribe({
      next: (res) => this.batchStudents.set(res.items ?? []),
    });
  }

  scheduleSession(): void {
    if (this.busy() || !this.selectedBatchId || !this.newTitle.trim() || !this.newStartLocal || !this.newEndLocal) return;
    this.busy.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');
    this.liveApi
      .scheduleSession(this.selectedBatchId, {
        title: this.newTitle.trim(),
        description: this.newDescription.trim() || null,
        scheduledStartAtUtc: new Date(this.newStartLocal).toISOString(),
        scheduledEndAtUtc: new Date(this.newEndLocal).toISOString(),
      })
      .subscribe({
        next: (created) => {
          this.busy.set(false);
          this.newTitle = '';
          this.newDescription = '';
          this.statusMessage.set(`Scheduled "${created.title}".`);
          this.onBatchChange();
        },
        error: (err) => {
          this.busy.set(false);
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to schedule session.');
        },
      });
  }

  rescheduleQuick(s: LiveSessionDto): void {
    if (this.busy()) return;
    const start = new Date(Date.parse(s.scheduledStartAtUtc) + 15 * 60000).toISOString();
    const end = new Date(Date.parse(s.scheduledEndAtUtc) + 15 * 60000).toISOString();
    this.busy.set(true);
    this.liveApi
      .updateSession(s.id, { scheduledStartAtUtc: start, scheduledEndAtUtc: end, reason: 'Shifted +15 minutes by teacher' })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.statusMessage.set('Session rescheduled by +15 minutes.');
          this.onBatchChange();
        },
        error: (err) => {
          this.busy.set(false);
          this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to reschedule session.');
        },
      });
  }

  cancelSession(s: LiveSessionDto): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.liveApi.cancelSession(s.id, 'Cancelled by teacher from live console').subscribe({
      next: () => {
        this.busy.set(false);
        this.statusMessage.set(`Cancelled "${s.title}".`);
        this.onBatchChange();
      },
      error: (err) => {
        this.busy.set(false);
        this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to cancel session.');
      },
    });
  }

  joinSession(s: LiveSessionDto): void {
    if (this.busy() || !s.canJoinNow) return;
    this.busy.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');
    this.liveApi.joinSession(s.id).subscribe({
      next: async (grant) => {
        if (!providerUrl(grant.url, this.config.allowedOrigins, this.config.production)) {
          this.busy.set(false);
          this.errorMessage.set('LiveKit provider URL origin is not in livekitAllowedOrigins.');
          return;
        }
        try {
          const room = await this.livekit.connect(grant.url, grant.token, (r) => {
            r.on(RoomEvent.Disconnected, () => {
              this.connectedSessionId.set(null);
              this.connectedRoomName.set('');
              this.connectedIdentity.set('');
              this.activeRoom.set(null);
            });
          });
          this.activeRoom.set(room);
          this.activeSession.set(s);
          this.mediaPermissions.set(mapPublishSources(grant.canPublishSources));
          this.connectedSessionId.set(grant.sessionId);
          this.connectedRoomName.set(grant.roomName);
          this.connectedIdentity.set(grant.participantIdentity);
          this.statusMessage.set(`Connected to LiveKit room ${grant.roomName}.`);
          this.onBatchChange();
          this.loadAttendance(grant.sessionId);
        } catch {
          this.errorMessage.set('Failed to connect to LiveKit room.');
        } finally {
          this.busy.set(false);
        }
      },
      error: (err) => {
        this.busy.set(false);
        this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Join authorization denied.');
      },
    });
  }

  endSession(s: LiveSessionDto): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.liveApi.endSession(s.id).subscribe({
      next: async () => {
        await this.leaveRoom();
        this.busy.set(false);
        this.statusMessage.set(`Session "${s.title}" ended.`);
        this.onBatchChange();
      },
      error: (err) => {
        this.busy.set(false);
        this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Unable to end session.');
      },
    });
  }

  toggleScreenShare(sessionId: string, studentId: string, canScreenShare: boolean): void {
    this.liveApi.setParticipantScreenShare(sessionId, studentId, canScreenShare).subscribe({
      next: () => this.statusMessage.set(`Screen share ${canScreenShare ? 'enabled' : 'disabled'} for student.`),
      error: (err) => this.errorMessage.set(err?.error?.detail || 'Unable to update screen-share permission.'),
    });
  }

  muteStudent(sessionId: string, studentId: string): void {
    this.liveApi.muteParticipant(sessionId, studentId, { source: 'microphone', muted: true }).subscribe({
      next: () => this.statusMessage.set('Mute command sent via LiveKit.'),
      error: (err) => this.errorMessage.set(err?.error?.detail || 'Unable to mute participant.'),
    });
  }

  removeStudent(sessionId: string, studentId: string): void {
    this.liveApi.removeParticipant(sessionId, studentId, 'Removed by teacher').subscribe({
      next: () => this.statusMessage.set('Participant removed from session.'),
      error: (err) => this.errorMessage.set(err?.error?.detail || 'Unable to remove participant.'),
    });
  }

  endActiveSession(): void {
    const s = this.activeSession();
    if (s) {
      this.endSession(s);
    }
  }

  loadAttendance(sessionId: string): void {
    if (!sessionId) return;
    this.attendanceLoading.set(true);
    this.liveApi.getSessionAttendance(sessionId).subscribe({
      next: (res) => {
        this.attendanceRows.set(res.items ?? []);
        this.attendanceLoading.set(false);
      },
      error: () => {
        this.attendanceLoading.set(false);
      },
    });
  }

  async leaveRoom(): Promise<void> {
    if (this.activeRoom()) {
      this.activeRoom.set(null);
    }
    this.activeSession.set(null);
    this.attendanceRows.set([]);
    await this.livekit.disconnect();
    this.connectedSessionId.set(null);
    this.connectedRoomName.set('');
    this.connectedIdentity.set('');
  }
}
