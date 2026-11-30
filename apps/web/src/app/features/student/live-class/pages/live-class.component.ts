import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { StudentLivePanelComponent } from '../components/student-live-panel.component';

type LiveStep = 'CL-04' | 'CL-05' | 'CL-06' | 'CL-07' | 'CL-08' | 'CL-09';
type PreJoinMode = 'muted' | 'audio';
type LiveTab = 'Chat' | 'Notes' | 'Resources' | 'Participants';

@Component({
  selector: 'ur-student-live-class',
  imports: [RouterLink, TranslocoPipe, StudentLivePanelComponent],
  styleUrl: '../live-class.styles.scss',
  template: `
    <div class="live-page">
      <div class="a-kicker">{{ 'liveClass.kicker' | transloco }} · {{ step() }}</div>

      <ur-student-live-panel></ur-student-live-panel>

      <nav class="lc-nav-tabs" aria-label="Live class flow">
        <button type="button" [class.on]="step() === 'CL-04'" (click)="step.set('CL-04')">
          {{ 'liveClass.tabPreJoin' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'CL-05'" (click)="step.set('CL-05')">
          {{ 'liveClass.tabWaiting' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'CL-06'" (click)="step.set('CL-06')">
          {{ 'liveClass.tabLive' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'CL-07'" (click)="step.set('CL-07')">
          {{ 'liveClass.tabEnded' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'CL-08'" (click)="step.set('CL-08')">
          {{ 'liveClass.tabReconnect' | transloco }}
        </button>
        <button type="button" [class.on]="step() === 'CL-09'" (click)="step.set('CL-09')">
          {{ 'liveClass.tabMissed' | transloco }}
        </button>
      </nav>

      @switch (step()) {
        @case ('CL-04') {
          <div class="prejoin-page">
            <section class="pj-hero">
              <div>
                <h2>{{ 'liveClass.readyTitle' | transloco }}</h2>
                <p>{{ 'liveClass.readySub' | transloco }}</p>
              </div>
              <svg class="pj-hero-art" viewBox="0 0 120 100" aria-hidden="true">
                <defs>
                  <linearGradient id="pjBook" x2="1" y2="1">
                    <stop stop-color="#e8f5ff" />
                    <stop offset="1" stop-color="#8cbcff" />
                  </linearGradient>
                  <linearGradient id="pjCap" x2="1" y2="1">
                    <stop stop-color="#72b5ff" />
                    <stop offset="1" stop-color="#1965e8" />
                  </linearGradient>
                </defs>
                <path d="M25 72h73l-9 14H17l8-14Z" fill="#c4e0ff" stroke="#4c91f1" stroke-width="2" />
                <path d="M19 72h73l6-13H25L19 72Z" fill="#fff" stroke="#4c91f1" stroke-width="2" />
                <path d="M33 55h64l-7 13H26l7-13Z" fill="#d8ebff" stroke="#5a9bef" stroke-width="2" />
                <path d="M26 55h65l6-12H32L26 55Z" fill="url(#pjBook)" stroke="#5a9bef" stroke-width="2" />
                <path d="M43 33h42v19H43z" fill="#2679ee" />
                <path d="m26 33 38-16 38 16-38 16-38-16Z" fill="url(#pjCap)" stroke="#1a65df" stroke-width="2" />
                <path d="M102 34v23" fill="none" stroke="#bd8936" stroke-width="3" />
                <circle cx="102" cy="59" r="4" fill="#d69b41" />
              </svg>
            </section>

            <section class="pj-camera-card">
              <div class="pj-camera-stage">
                <div class="pj-camera-empty">
                  <span class="pj-camera-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M4 7h3l1.5-2h7L17 7h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
                      <circle cx="12" cy="14" r="4" />
                    </svg>
                  </span>
                  <span>{{ 'liveClass.cameraPreviewOff' | transloco }}</span>
                </div>
              </div>
            </section>

            <section class="pj-settings">
              <h3>
                <span class="pj-heading-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.86 2.86-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1 1.57V22H10v-1.03a1.7 1.7 0 0 0-1-1.57 1.7 1.7 0 0 0-1.88.34l-.06.06-2.86-2.86.06-.06A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3 14H2v-4h1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.34-1.88L4.2 7.06 7.06 4.2l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.57V2h4v1.03a1.7 1.7 0 0 0 1 1.57 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.86 2.86-.06.06A1.7 1.7 0 0 0 19.4 9 1.7 1.7 0 0 0 21 10h1v4h-1a1.7 1.7 0 0 0-1.6 1Z" />
                  </svg>
                </span>
                {{ 'liveClass.audioSettings' | transloco }}
              </h3>

              <div class="pj-options" role="radiogroup" [attr.aria-label]="'liveClass.audioSettings' | transloco">
                <button
                  type="button"
                  class="pj-option"
                  [class.selected]="mode() === 'muted'"
                  role="radio"
                  [attr.aria-checked]="mode() === 'muted'"
                  (click)="mode.set('muted')"
                >
                  <span class="pj-radio" aria-hidden="true"></span>
                  <span class="pj-option-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <rect x="9" y="2" width="6" height="12" rx="3" />
                      <path d="M5 10v2a7 7 0 0 0 12.5 4.3M19 10v2m-7 7v3m-4 0h8M3 21 21 3" />
                    </svg>
                  </span>
                  <span class="pj-option-copy">
                    <strong>{{ 'liveClass.joinMutedTitle' | transloco }}</strong>
                    <small>{{ 'liveClass.joinMutedDesc' | transloco }}</small>
                  </span>
                </button>

                <button
                  type="button"
                  class="pj-option"
                  [class.selected]="mode() === 'audio'"
                  role="radio"
                  [attr.aria-checked]="mode() === 'audio'"
                  (click)="mode.set('audio')"
                >
                  <span class="pj-radio" aria-hidden="true"></span>
                  <span class="pj-option-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
                      <rect x="2" y="13" width="4" height="7" rx="2" />
                      <rect x="18" y="13" width="4" height="7" rx="2" />
                    </svg>
                  </span>
                  <span class="pj-option-copy">
                    <strong>{{ 'liveClass.joinAudioTitle' | transloco }}</strong>
                    <small>{{ 'liveClass.joinAudioDesc' | transloco }}</small>
                  </span>
                </button>
              </div>
            </section>

            <section class="pj-info-card">
              <div class="pj-info-row">
                <span class="pj-info-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M2 9a15 15 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8 15a6 6 0 0 1 8 0" />
                    <circle cx="12" cy="19" r="1" />
                  </svg>
                </span>
                <span class="pj-info-label">{{ 'liveClass.connectionLabel' | transloco }}</span>
                <strong>{{ 'liveClass.connectionValue' | transloco }}</strong>
              </div>
              <div class="pj-info-row">
                <span class="pj-info-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="m2 9 10-5 10 5-10 5L2 9Zm4 3v6c4 3 8 3 12 0v-6m4-3v8" />
                  </svg>
                </span>
                <span class="pj-info-label">{{ 'liveClass.classLabel' | transloco }}</span>
                <strong>{{ 'liveClass.classValue' | transloco }}</strong>
              </div>
            </section>

            <button type="button" class="btn" (click)="step.set('CL-05')">
              {{ 'liveClass.enterWaitingBtn' | transloco }}
            </button>
            <p class="demo-note">{{ 'liveClass.demoGuardNote' | transloco }}</p>
          </div>
        }

        @case ('CL-05') {
          <div class="waiting-room-page">
            <section class="wr-hero">
              <div class="wr-clock-art" aria-hidden="true">
                <svg class="wr-clock-svg" viewBox="0 0 120 120">
                  <defs>
                    <linearGradient id="wrTile" x1="0" x2="1" y1="0" y2="1">
                      <stop stop-color="#e2f3ff" />
                      <stop offset="1" stop-color="#b8ddff" />
                    </linearGradient>
                    <linearGradient id="wrClock" x1="0" x2="1" y1="0" y2="1">
                      <stop stop-color="#159efb" />
                      <stop offset="1" stop-color="#0d47e8" />
                    </linearGradient>
                  </defs>
                  <rect x="3" y="3" width="114" height="114" rx="29" fill="url(#wrTile)" stroke="#fff" />
                  <path d="M3 91c25-11 42 12 66 10 19-2 31-15 48-15v2c0 16-13 29-29 29H32C16 117 3 104 3 88Z" fill="#8acaff" opacity=".34" />
                  <circle cx="60" cy="60" r="25" fill="none" stroke="url(#wrClock)" stroke-width="5" />
                  <path d="M60 45v17h15" fill="none" stroke="#0d64ee" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
                  <path d="M83 24v10m13-6-7 7m14 3H92" fill="none" stroke="#0d84f8" stroke-width="3" stroke-linecap="round" />
                </svg>
              </div>
              <h2>{{ 'liveClass.waitingTitle' | transloco }}</h2>
              <p>{{ 'liveClass.waitingSub' | transloco }}</p>
            </section>

            <section class="wr-summary">
              <div class="wr-row">
                <span>{{ 'liveClass.classLabel' | transloco }}</span>
                <strong>{{ 'liveClass.classValue' | transloco }}</strong>
              </div>
              <div class="wr-row">
                <span>{{ 'liveClass.teacherLabel' | transloco }}</span>
                <strong>{{ 'liveClass.teacherValue' | transloco }}</strong>
              </div>
              <div class="wr-row">
                <span>{{ 'liveClass.timeLabel' | transloco }}</span>
                <strong>{{ 'liveClass.timeValue' | transloco }}</strong>
              </div>
            </section>

            <div class="wr-actions">
              <a class="btn secondary" routerLink="/student/classes">{{ 'liveClass.leaveBtn' | transloco }}</a>
              <button type="button" class="btn" (click)="step.set('CL-06')">
                {{ 'liveClass.viewLiveDemoBtn' | transloco }}
              </button>
            </div>
          </div>
        }

        @case ('CL-06') {
          <div class="live-classroom-page">
            <section class="lc-stage">
              <div class="lc-stage-top">
                <span class="lc-live"><i></i>{{ 'liveClass.liveDemoBadge' | transloco }}</span>
                <span class="lc-duration">00:24:12</span>
              </div>

              <div class="lc-lesson">
                <h2>{{ 'liveClass.lessonTitle' | transloco }}</h2>
                <div class="lc-formula">ax<sup>2</sup> + bx + c = 0</div>
                <svg class="lc-graph" viewBox="0 0 100 78" aria-hidden="true">
                  <path d="M12 18Q50 107 88 18M50 4v72M4 55h92" />
                </svg>
              </div>

              <div class="lc-stage-footer">
                <div class="lc-teacher">
                  <span class="lc-teacher-avatar">NS</span>
                  <span>
                    <strong>{{ 'liveClass.teacherValue' | transloco }}</strong>
                    <small>{{ 'liveClass.classValue' | transloco }}</small>
                  </span>
                </div>

                <div class="lc-controls">
                  <button
                    type="button"
                    class="lc-control"
                    [class.on]="!micMuted()"
                    [attr.aria-pressed]="!micMuted()"
                    (click)="micMuted.set(!micMuted())"
                    title="Microphone (demo)"
                  >
                    <svg viewBox="0 0 24 24">
                      <rect x="9" y="2" width="6" height="12" rx="3" />
                      <path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 7v3m-4 0h8" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    class="lc-control"
                    [class.on]="handRaised()"
                    [attr.aria-pressed]="handRaised()"
                    (click)="handRaised.set(!handRaised())"
                    title="Raise hand (demo)"
                  >
                    <svg viewBox="0 0 24 24">
                      <path d="M18 11V6a2 2 0 0 0-4 0v4m0-5V4a2 2 0 0 0-4 0v6m0-4V5a2 2 0 0 0-4 0v8l-1.5-1.5a2 2 0 0 0-2.8 2.8L7 19.6A4 4 0 0 0 9.8 21H15a4 4 0 0 0 4-4v-6a2 2 0 0 0-1-1.7Z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    class="lc-control leave"
                    (click)="step.set('CL-07')"
                    title="Leave session"
                  >
                    <svg viewBox="0 0 24 24">
                      <path d="M10 17l5-5-5-5M15 12H3m18-7v14" />
                    </svg>
                  </button>
                </div>
              </div>
            </section>

            <div class="lc-tabs" role="tablist">
              <button type="button" role="tab" class="lc-tab" [class.active]="activeTab() === 'Chat'" (click)="activeTab.set('Chat')">
                {{ 'liveClass.tabChat' | transloco }}
              </button>
              <button type="button" role="tab" class="lc-tab" [class.active]="activeTab() === 'Notes'" (click)="activeTab.set('Notes')">
                {{ 'liveClass.tabNotes' | transloco }}
              </button>
              <button type="button" role="tab" class="lc-tab" [class.active]="activeTab() === 'Resources'" (click)="activeTab.set('Resources')">
                {{ 'liveClass.tabResources' | transloco }}
              </button>
              <button type="button" role="tab" class="lc-tab" [class.active]="activeTab() === 'Participants'" (click)="activeTab.set('Participants')">
                {{ 'liveClass.tabParticipants' | transloco }}
              </button>
            </div>

            <div class="lc-panel" role="tabpanel">
              @switch (activeTab()) {
                @case ('Chat') {
                  <div class="lc-message">
                    <span class="lc-avatar">NS</span>
                    <div class="lc-bubble">
                      <strong>{{ 'liveClass.teacherValue' | transloco }}</strong>
                      {{ 'liveClass.chatTeacherMsg' | transloco }}
                    </div>
                  </div>
                  <div class="lc-message">
                    <span class="lc-avatar">ST</span>
                    <div class="lc-bubble student">
                      <strong>Student</strong>
                      {{ 'liveClass.chatStudentMsg' | transloco }}
                    </div>
                  </div>
                }
                @case ('Notes') {
                  <p style="margin: 0; font-size: 13px; line-height: 1.5;">{{ 'liveClass.notesText' | transloco }}</p>
                }
                @case ('Resources') {
                  <p style="margin: 0; font-size: 13px; line-height: 1.5;">{{ 'liveClass.resourcesText' | transloco }}</p>
                }
                @case ('Participants') {
                  <p style="margin: 0; font-size: 13px; line-height: 1.5;">{{ 'liveClass.participantsText' | transloco }}</p>
                }
              }
            </div>
            <p class="demo-note">{{ 'liveClass.demoGuardNote' | transloco }}</p>
          </div>
        }

        @case ('CL-07') {
          <section class="se-card">
            <div class="se-icon" aria-hidden="true">✓</div>
            <h2>{{ 'liveClass.endedTitle' | transloco }}</h2>
            <p>{{ 'liveClass.endedSub' | transloco }}</p>
            <div style="display: grid; gap: 10px;">
              <a class="btn" routerLink="/student/classes">{{ 'liveClass.backToClassesBtn' | transloco }}</a>
              <button type="button" class="btn secondary" (click)="step.set('CL-04')">
                {{ 'liveClass.recheckDeviceBtn' | transloco }}
              </button>
            </div>
          </section>
        }

        @case ('CL-08') {
          <section class="se-card">
            <div class="se-icon" style="background: #fff4d9; color: #985c11;" aria-hidden="true">⌁</div>
            <h2>{{ 'liveClass.reconnectTitle' | transloco }}</h2>
            <p>{{ 'liveClass.reconnectSub' | transloco }}</p>
            <div class="wr-summary" style="text-align: left; margin-bottom: 16px;">
              <div class="wr-row">
                <span>{{ 'liveClass.reconnectKeepOpen' | transloco }}</span>
                <strong style="color: #985c11;">{{ 'liveClass.reconnectBadge' | transloco }}</strong>
              </div>
              <div class="wr-row">
                <span>{{ 'liveClass.networkLabel' | transloco }}</span>
                <strong>{{ 'liveClass.networkValue' | transloco }}</strong>
              </div>
            </div>
            <p style="font-size: 12px; margin-bottom: 16px;">{{ 'liveClass.reconnectDesc' | transloco }}</p>
            <div style="display: grid; gap: 10px;">
              <button type="button" class="btn" (click)="step.set('CL-06')">
                {{ 'liveClass.retryLiveBtn' | transloco }}
              </button>
              <a class="btn secondary" routerLink="/student/classes">{{ 'liveClass.backToClassesBtn' | transloco }}</a>
            </div>
          </section>
        }

        @case ('CL-09') {
          <section class="se-card">
            <div class="se-icon" style="background: #e8f4ff; color: #0d47ff;" aria-hidden="true">◷</div>
            <h2>{{ 'liveClass.missedTitle' | transloco }}</h2>
            <p>{{ 'liveClass.missedSub' | transloco }}</p>
            <p style="font-size: 12px; margin-bottom: 18px;">{{ 'liveClass.missedNote' | transloco }}</p>
            <div style="display: grid; gap: 10px;">
              <a class="btn" routerLink="/student/materials">{{ 'liveClass.openMaterialsBtn' | transloco }}</a>
              <a class="btn secondary" routerLink="/student/classes">{{ 'liveClass.backToClassesBtn' | transloco }}</a>
            </div>
          </section>
        }
      }
    </div>
  `,
})
export class LiveClassPageComponent {
  readonly step = signal<LiveStep>('CL-04');
  readonly mode = signal<PreJoinMode>('muted');
  readonly micMuted = signal<boolean>(true);
  readonly handRaised = signal<boolean>(false);
  readonly activeTab = signal<LiveTab>('Chat');
}
