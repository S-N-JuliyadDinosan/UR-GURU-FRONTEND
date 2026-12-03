import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { SessionService } from '@ur/core/auth/session.service';
import { LiveKitService } from '@ur/integrations/livekit/livekit.service';
import { Room, RoomEvent } from 'livekit-client';
import {
  LiveSessionDto,
  LiveSessionsApiService,
  StudentEnrollmentDto,
} from '../../../teacher/live-sessions-api.service';
import { TEACHER_LIVE_CONFIG, providerUrl } from '../../../teacher/live-classroom.model';

@Component({
  selector: 'ur-student-live-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (!isPreviewMode()) {
      <section class="sl-panel" aria-label="Authorized student live classes">
        <div class="sl-head">
          <div>
            <h2>Your Enrolled Batch Live Sessions</h2>
            <p>Access is authorized by the backend. Join using your short-lived LiveKit token.</p>
          </div>
          <button type="button" class="sl-btn" (click)="loadEnrollments()" [disabled]="busy()">Refresh</button>
        </div>

        <div class="sl-controls">
          <label>
            <span>Enrolled Batch</span>
            <select [(ngModel)]="selectedBatchId" name="slBatchId" (change)="loadSessions()">
              <option value="">Select enrolled batch</option>
              @for (e of enrollments(); track e.batchId) {
                <option [value]="e.batchId">{{ e.classTitle || 'Class' }} — {{ e.batchName || e.batchId }} ({{ e.status || 'Active' }})</option>
              }
            </select>
          </label>
          <label>
            <span>Pre-join Audio</span>
            <select [(ngModel)]="joinMuted" name="slJoinMuted">
              <option [ngValue]="true">Join muted</option>
              <option [ngValue]="false">Join with microphone</option>
            </select>
          </label>
        </div>

        @if (errorMessage()) {
          <div class="sl-alert error" role="alert">{{ errorMessage() }}</div>
        }
        @if (statusMessage()) {
          <div class="sl-alert ok" role="status">{{ statusMessage() }}</div>
        }

        @if (connectedSessionId()) {
          <div class="sl-room-bar">
            <div>
              <strong>Connected to LiveKit Room: {{ connectedRoomName() }}</strong>
              <span>Identity: {{ connectedIdentity() }} · Screen share: {{ canScreenShare() ? 'Allowed' : 'Disabled' }}</span>
            </div>
            <button type="button" class="sl-btn danger" (click)="leaveRoom()">Leave Class</button>
          </div>
        }

        <div class="sl-list">
          @for (s of sessions(); track s.id) {
            <article class="sl-card">
              <div>
                <div class="sl-row">
                  <strong>{{ s.title }}</strong>
                  <span class="sl-badge">{{ s.status }}</span>
                  <span class="sl-badge" [class.joinable]="s.canJoinNow">
                    {{ s.canJoinNow ? 'CanJoinNow: Yes' : 'CanJoinNow: No' }}
                  </span>
                </div>
                <small>{{ s.scheduledStartAtUtc | date: 'medium' }} – {{ s.scheduledEndAtUtc | date: 'shortTime' }}</small>
              </div>
              <button
                type="button"
                class="sl-btn primary"
                [disabled]="busy() || !s.canJoinNow || connectedSessionId() === s.id"
                (click)="joinSession(s)"
              >
                {{ connectedSessionId() === s.id ? 'Joined' : 'Join Live Class' }}
              </button>
            </article>
          } @empty {
            <p class="sl-muted">
              {{ selectedBatchId ? 'No live sessions scheduled for this batch.' : 'Select an enrolled batch to view live sessions.' }}
            </p>
          }
        </div>
      </section>
    } @else {
      <div class="sl-preview-banner">
        Preview / Demo Flow — Sign in as an entitled student to join real backend-authorized LiveKit sessions.
      </div>
    }
  `,
  styles: [`
    .sl-panel { background: #fff; border: 1px solid #dbe4f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; display: grid; gap: 12px; }
    .sl-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .sl-head h2 { margin: 0 0 4px; font-size: 17px; color: #0f172a; }
    .sl-head p { margin: 0; font-size: 13px; color: #475569; }
    .sl-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
    .sl-controls label { display: grid; gap: 4px; font-size: 12px; font-weight: 600; color: #334155; }
    .sl-controls select { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
    .sl-list { display: grid; gap: 10px; }
    .sl-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .sl-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .sl-badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: #e2e8f0; color: #334155; }
    .sl-badge.joinable { background: #dcfce7; color: #166534; }
    .sl-btn { padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-size: 12px; font-weight: 600; cursor: pointer; }
    .sl-btn.primary { background: #0d47ff; border-color: #0d47ff; color: #fff; }
    .sl-btn.danger { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
    .sl-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .sl-alert { padding: 9px 12px; border-radius: 8px; font-size: 13px; }
    .sl-alert.error { background: #fef2f2; color: #b91c1c; }
    .sl-alert.ok { background: #f0fdf4; color: #166534; }
    .sl-room-bar { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .sl-room-bar span { display: block; font-size: 12px; color: #1e40af; }
    .sl-preview-banner { background: #fef3c7; color: #92400e; padding: 10px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; margin-bottom: 12px; }
    .sl-muted { color: #64748b; font-size: 13px; margin: 0; }
  `],
})
export class StudentLivePanelComponent implements OnInit, OnDestroy {
  private readonly liveApi = inject(LiveSessionsApiService);
  private readonly session = inject(SessionService);
  private readonly livekit = inject(LiveKitService);
  private readonly config = inject(TEACHER_LIVE_CONFIG);

  readonly enrollments = signal<StudentEnrollmentDto[]>([]);
  readonly sessions = signal<LiveSessionDto[]>([]);
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly statusMessage = signal('');
  readonly connectedSessionId = signal<string | null>(null);
  readonly connectedRoomName = signal('');
  readonly connectedIdentity = signal('');
  readonly canScreenShare = signal(false);

  selectedBatchId = '';
  joinMuted = true;
  private activeRoom: Room | null = null;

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
      this.loadEnrollments();
    }
  }

  ngOnDestroy(): void {
    void this.leaveRoom();
  }

  loadEnrollments(): void {
    this.errorMessage.set('');
    this.liveApi.listStudentEnrollments().subscribe({
      next: (res) => {
        this.enrollments.set(res.items ?? []);
        if (!this.selectedBatchId && res.items?.length) {
          this.selectedBatchId = res.items[0].batchId;
          this.loadSessions();
        }
      },
      error: (err) => this.errorMessage.set(this.mapError(err, 'Unable to load enrollments.')),
    });
  }

  loadSessions(): void {
    this.sessions.set([]);
    if (!this.selectedBatchId) return;
    this.liveApi.listBatchSessions(this.selectedBatchId).subscribe({
      next: (res) => this.sessions.set(res.items ?? []),
      error: (err) => this.errorMessage.set(this.mapError(err, 'Unable to load authorized sessions.')),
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
          this.errorMessage.set('LiveKit provider origin is not allowed by configuration.');
          return;
        }
        try {
          const room = await this.livekit.connect(grant.url, grant.token, (r) => {
            r.on(RoomEvent.Disconnected, () => {
              this.connectedSessionId.set(null);
              this.connectedRoomName.set('');
              this.connectedIdentity.set('');
              this.activeRoom = null;
            });
          });
          this.activeRoom = room;
          this.connectedSessionId.set(grant.sessionId);
          this.connectedRoomName.set(grant.roomName);
          this.connectedIdentity.set(grant.participantIdentity);
          this.canScreenShare.set((grant.canPublishSources ?? []).some((x) => x.toLowerCase().includes('screen')));
          if (!this.joinMuted && (grant.canPublishSources ?? []).some((x) => x.toLowerCase() === 'microphone')) {
            await room.localParticipant.setMicrophoneEnabled(true).catch(() => undefined);
          }
          this.statusMessage.set(`Connected to live class ${grant.roomName}.`);
        } catch {
          await this.leaveRoom();
          this.errorMessage.set('Unable to connect to the LiveKit room.');
        } finally {
          this.busy.set(false);
        }
      },
      error: (err) => {
        this.busy.set(false);
        this.errorMessage.set(this.mapError(err, 'Unable to join live class.'));
      },
    });
  }

  async leaveRoom(): Promise<void> {
    if (this.activeRoom) {
      this.activeRoom = null;
    }
    await this.livekit.disconnect();
    this.connectedSessionId.set(null);
    this.connectedRoomName.set('');
    this.connectedIdentity.set('');
    this.canScreenShare.set(false);
  }

  private mapError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401) return 'Session expired. Please sign in again.';
      if (err.status === 403) return 'You do not have an active entitlement or permission to access this session.';
      if (err.status === 409) return err.error?.detail || 'This session cannot be joined right now (expired window, cancelled, or ended).';
      if (err.status === 502 || err.status === 503) return 'Live classroom provider is currently unavailable or unconfigured.';
      if (err.status === 0) return 'Network error while contacting UR GURU API.';
      return err.error?.detail || err.error?.message || fallback;
    }
    return fallback;
  }
}
