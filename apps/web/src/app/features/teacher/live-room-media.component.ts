import { Component, effect, input, signal } from '@angular/core';
import { Room, RoomEvent, Track } from 'livekit-client';
import { LiveMediaDirective } from './live-media.directive';

@Component({
  selector: 'ur-live-room-media',
  imports: [LiveMediaDirective],
  template: `
    <section class="stage" aria-label="Classroom media">
      @for (item of media(); track item.track) {
        @if (item.track.kind === 'video') {
          <figure>
            <video [urLiveTrack]="item.track" [localMedia]="item.local"></video>
            <figcaption>{{ item.name }}</figcaption>
          </figure>
        } @else {
          <audio [urLiveTrack]="item.track"></audio>
        }
      }
      @if (!hasVideo()) {
        <p>Waiting for a camera or screen share.</p>
      }
    </section>
    <div class="controls">
      @if (cameraAllowed()) {
        <button type="button" [disabled]="busy()" (click)="toggle('camera')">
          {{ cameraOn() ? 'Turn camera off' : 'Turn camera on' }}
        </button>
      }
      @if (microphoneAllowed()) {
        <button type="button" [disabled]="busy()" (click)="toggle('microphone')">
          {{ microphoneOn() ? 'Mute microphone' : 'Unmute microphone' }}
        </button>
      }
      @if (screenAllowed()) {
        <button type="button" [disabled]="busy()" (click)="toggle('screen')">
          {{ screenOn() ? 'Stop sharing' : 'Share screen' }}
        </button>
      }
      @if (audioBlocked()) {
        <button type="button" (click)="enableAudio()">Enable classroom audio</button>
      }
    </div>
    @if (error()) { <p role="alert">{{ error() }}</p> }
  `,
  styles: [`
    .stage { background: #101b32; color: white; border-radius: 16px; padding: 16px;
      min-height: 170px; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
      gap: 12px; align-items: center; }
    .stage p { text-align: center; margin: 0; }
    figure { margin: 0; min-width: 0; }
    video { width: 100%; max-height: 60vh; display: block; object-fit: contain; }
    figcaption { padding-top: 6px; }
    .controls { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 12px; }
    button { cursor: pointer; background: #edf3ff; color: #142a57; border: 1px solid #bccbe4;
      border-radius: 8px; padding: 8px 12px; font: inherit; }
  `],
})
export class LiveRoomMediaComponent {
  readonly room = input.required<Room>();
  readonly cameraAllowed = input(false);
  readonly microphoneAllowed = input(false);
  readonly screenAllowed = input(false);
  readonly media = signal<{ track: Track; name: string; local: boolean }[]>([]);
  readonly cameraOn = signal(false);
  readonly microphoneOn = signal(false);
  readonly screenOn = signal(false);
  readonly audioBlocked = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');

  constructor() {
    effect((cleanup) => {
      const room = this.room();
      const update = () => {
        const participants = [room.localParticipant, ...room.remoteParticipants.values()];
        this.media.set(participants.flatMap((participant) =>
          [...participant.trackPublications.values()].flatMap(({ track, isMuted }) => {
            const local = participant === room.localParticipant;
            return track && !isMuted && (!local || track.kind !== 'audio')
              ? [{ track, local, name: local ? 'You' : participant.name || 'Participant' }]
              : [];
          }),
        ));
        this.cameraOn.set(room.localParticipant.isCameraEnabled);
        this.microphoneOn.set(room.localParticipant.isMicrophoneEnabled);
        this.screenOn.set(room.localParticipant.isScreenShareEnabled);
        this.audioBlocked.set(!room.canPlaybackAudio);
      };
      const events = [
        RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.TrackMuted,
        RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished,
        RoomEvent.ParticipantDisconnected, RoomEvent.AudioPlaybackStatusChanged,
      ] as const;
      for (const event of events) room.on(event, update);
      update();
      cleanup(() => { for (const event of events) room.off(event, update); });
    });
  }

  hasVideo(): boolean {
    return this.media().some(({ track }) => track.kind === 'video');
  }

  async toggle(source: 'camera' | 'microphone' | 'screen'): Promise<void> {
    const participant = this.room().localParticipant;
    this.busy.set(true);
    this.error.set('');
    try {
      switch (source) {
        case 'camera': await participant.setCameraEnabled(!this.cameraOn()); break;
        case 'microphone': await participant.setMicrophoneEnabled(!this.microphoneOn()); break;
        case 'screen': await participant.setScreenShareEnabled(!this.screenOn()); break;
      }
    } catch {
      this.error.set('Could not change this media setting. Check your browser permissions and try again.');
    } finally {
      this.busy.set(false);
    }
  }

  async enableAudio(): Promise<void> {
    try {
      await this.room().startAudio();
    } catch {
      this.error.set('Could not start classroom audio.');
    }
  }
}
