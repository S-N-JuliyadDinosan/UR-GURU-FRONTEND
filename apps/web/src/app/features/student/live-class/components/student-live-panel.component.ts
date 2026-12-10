import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
  mapPublishSources,
} from '../../../teacher/live-sessions-api.service';
import { TEACHER_LIVE_CONFIG, providerUrl } from '../../../teacher/live-classroom.model';
import { LiveMeetingRoomComponent } from '../../../shared/live-classroom/live-meeting-room.component';

@Component({
  selector: 'ur-student-live-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LiveMeetingRoomComponent],
  template: `
    @if (!isPreviewMode()) {
      @if (room(); as activeRoom) {
        <ur-live-meeting-room
          [room]="activeRoom"
          role="student"
          [sessionId]="connectedSessionId() || ''"
          [sessionTitle]="currentTitle()"
          [classTitle]="currentClassTitle()"
          [batchName]="currentBatchName()"
          [actualStartAtUtc]="currentActualStartAtUtc()"
          [cameraAllowed]="canUseCamera()"
          [microphoneAllowed]="canUseMicrophone()"
          [screenAllowed]="canUseScreenShare()"
          [statusBanner]="errorMessage() || statusMessage()"
          (leaveRoom)="leaveRoom()"
        />
      } @else {
        <section class="sl-panel" aria-label="Authorized student live classes">
          <div class="sl-head">
            <div>
              <h2>Sessions for your batch</h2>
            </div>
            <button type="button" class="sl-btn" (click)="loadEnrollments()" [disabled]="busy() || loading()">Refresh</button>
          </div>

          <div class="sl-controls">
            <label>
              <span>Enrolled Batch</span>
              <select [ngModel]="selectedBatchId" name="slBatchId" [disabled]="busy() || !!room()" (ngModelChange)="selectBatch($event)">
                <option value="">Select enrolled batch</option>
                @for (e of enrollments(); track e.batch.id) {
                  <option [value]="e.batch.id">{{ e.class.title }} · {{ e.batch.batchName }}</option>
                }
              </select>
            </label>
            <label>
              <span>Pre-join Audio</span>
              <select [(ngModel)]="joinMuted" name="slJoinMuted" [disabled]="busy() || !!room()">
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

          @if (loading()) {
            <p class="sl-muted" role="status">Loading live sessions…</p>
          }
          <div class="sl-list">
            @for (s of sessions(); track s.id) {
              <article class="sl-card">
                <div>
                  <div class="sl-row">
                    <strong>{{ s.title }}</strong>
                    <span class="sl-badge">{{ s.status }}</span>
                    <span class="sl-badge" [class.joinable]="s.canJoinNow">
                      {{ s.canJoinNow ? 'Join open' : 'Join closed' }}
                    </span>
                  </div>
                  <small>{{ s.scheduledStartAtUtc | date: 'medium' }} – {{ s.scheduledEndAtUtc | date: 'shortTime' }}</small>
                </div>
                <button
                  type="button"
                  class="sl-btn primary"
                  [disabled]="busy() || !s.canJoinNow || !!room()"
                  (click)="joinSession(s)"
                >
                  {{ connectedSessionId() === s.id ? 'Joined' : 'Join Live Class' }}
                </button>
              </article>
            } @empty {
              @if (!loading() && !errorMessage()) {
                <p class="sl-muted">
                  {{ selectedBatchId ? 'No live sessions scheduled for this batch.' : 'No active batch enrollments are available.' }}
                </p>
              }
            }
          </div>
        </section>
      }
    } @else {
      <div class="sl-preview-banner">
        Sign in with an enrolled student account to view live classes.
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
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private leaving = false;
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
  readonly room = signal<Room | null>(null);
  readonly currentTitle = signal('');
  readonly currentClassTitle = signal('');
  readonly currentBatchName = signal('');
  readonly currentActualStartAtUtc = signal<string | null>(null);
  readonly connection = signal('Connected');
  readonly canUseCamera = signal(false);
  readonly canUseMicrophone = signal(false);
  readonly canUseScreenShare = signal(false);
  readonly loading = signal(false);

  selectedBatchId = '';
  joinMuted = true;
  private loadVersion = 0;
  private roomVersion = 0;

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
    this.loading.set(true);
    this.liveApi.listStudentEnrollments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        const eligible = (res.items ?? []).filter((row) => row.isAccessActive && row.batch?.id && row.class?.id);
        this.enrollments.set(eligible);
        const requested = this.selectedBatchId || this.route.snapshot.queryParamMap.get('batchId');
        this.selectBatch(eligible.find((row) => row.batch.id === requested)?.batch.id ?? eligible[0]?.batch.id ?? '');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.mapError(err, 'Unable to load enrollments.'));
      },
    });
  }

  selectBatch(batchId: string): void {
    this.selectedBatchId = batchId;
    const version = ++this.loadVersion;
    this.sessions.set([]);
    this.errorMessage.set('');
    this.loading.set(!!batchId);
    if (!batchId) return;
    this.liveApi.listBatchSessions(batchId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        if (version !== this.loadVersion) return;
        const sessionId = this.route.snapshot.queryParamMap.get('sessionId');
        const sessions = res.items ?? [];
        this.sessions.set(sessionId
          ? [...sessions.filter((row) => row.id === sessionId), ...sessions.filter((row) => row.id !== sessionId)]
          : sessions);
        this.loading.set(false);
      },
      error: (err) => {
        if (version !== this.loadVersion) return;
        this.loading.set(false);
        this.errorMessage.set(this.mapError(err, 'Unable to load authorized sessions.'));
      },
    });
  }

  joinSession(session: LiveSessionDto): void {
    if (this.busy() || this.room() || !session.canJoinNow || session.batchId !== this.selectedBatchId) return;
    const version = ++this.roomVersion;
    this.busy.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('Joining classroom…');
    this.liveApi.joinSession(session.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: async (grant) => {
        if (version !== this.roomVersion) return;
        if (!providerUrl(grant.url, this.config.allowedOrigins, this.config.production)) {
          this.busy.set(false);
          this.statusMessage.set('');
          this.errorMessage.set('Classroom connection is unavailable for this provider.');
          return;
        }
        try {
          const room = await this.livekit.connect(grant.url, grant.token, (instance) => {
            instance.on(RoomEvent.Reconnecting, () => this.connection.set('Reconnecting'));
            instance.on(RoomEvent.Reconnected, () => this.connection.set('Connected'));
            instance.on(RoomEvent.Disconnected, () => {
              if (this.room() !== instance) return;
              this.room.set(null);
              this.connectedSessionId.set(null);
              this.statusMessage.set('Disconnected from the classroom.');
              this.selectBatch(this.selectedBatchId);
            });
          });
          if (version !== this.roomVersion) return;
          const matchedEnrollment = this.enrollments().find((e) => e.batch.id === session.batchId);
          this.room.set(room);
          this.connectedSessionId.set(grant.sessionId);
          this.currentTitle.set(session.title);
          this.currentClassTitle.set(matchedEnrollment?.class.title ?? 'Live Class');
          this.currentBatchName.set(matchedEnrollment?.batch.batchName ?? '');
          this.currentActualStartAtUtc.set(session.actualStartAtUtc ?? null);
          this.connection.set('Connected');
          const { camera, microphone, screenShare } = mapPublishSources(grant.canPublishSources);
          this.canUseCamera.set(camera);
          this.canUseMicrophone.set(microphone);
          this.canUseScreenShare.set(screenShare);
          if (!this.joinMuted && microphone) {
            await room.localParticipant.setMicrophoneEnabled(true).catch(() => {
              this.errorMessage.set('Microphone permission was denied. You joined muted.');
            });
          }
          this.statusMessage.set('');
        } catch {
          if (version === this.roomVersion) {
            this.statusMessage.set('');
            this.errorMessage.set('Unable to connect to the classroom.');
          }
        } finally {
          if (version === this.roomVersion) this.busy.set(false);
        }
      },
      error: (err) => {
        if (version !== this.roomVersion) return;
        this.busy.set(false);
        this.statusMessage.set('');
        this.errorMessage.set(this.mapError(err, 'Unable to join live class.'));
      },
    });
  }

  async leaveRoom(): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    this.roomVersion++;
    this.room.set(null);
    this.connectedSessionId.set(null);
    this.statusMessage.set('');
    try {
      await this.livekit.disconnect();
    } finally {
      this.leaving = false;
      this.busy.set(false);
    }
    if (!this.destroyRef.destroyed && this.session.current() && this.selectedBatchId) {
      this.selectBatch(this.selectedBatchId);
    }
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
