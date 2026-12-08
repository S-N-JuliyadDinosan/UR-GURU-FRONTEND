import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionLifecycle } from '@ur/core/auth/session-lifecycle';
import { LiveKitService } from '@ur/integrations/livekit/livekit.service';
import { ConnectionState, LocalTrack, Participant, Room, RoomEvent, Track } from 'livekit-client';
import { Subscription, take } from 'rxjs';
import { TeacherClasses } from './class-management.service';
import {
  LiveContext,
  LiveGrant,
  TEACHER_LIVE_CONFIG,
  TEACHER_LIVE_PORT,
  liveContext,
  liveGrant,
  providerUrl,
  serverId,
} from './live-classroom.model';
export interface LiveTile {
  key: string;
  name: string;
  role: string | null;
  local: boolean;
  camera: Track | null;
  screen: Track | null;
  audio: Track[];
  microphone: boolean;
  cameraEnabled: boolean;
}
@Injectable()
export class TeacherLiveClassroom {
  readonly classes = inject(TeacherClasses);
  readonly account = this.classes.account;
  readonly transport = inject(LiveKitService);
  readonly config = inject(TEACHER_LIVE_CONFIG);
  private readonly port = inject(TEACHER_LIVE_PORT);
  private readonly destroyRef = inject(DestroyRef);
  readonly available = !!this.port;
  readonly selected = signal('');
  readonly demo = signal(false);
  readonly demoAvailable = computed(
    () => !this.config.production && this.config.demoEnabled && this.account.preview(),
  );
  readonly phase = signal<
    | 'prejoin'
    | 'authorizing'
    | 'connecting'
    | 'connected'
    | 'reconnecting'
    | 'disconnected'
    | 'failed'
  >('prejoin');
  readonly message = signal('');
  readonly loading = signal(false);
  readonly mediaBusy = signal(false);
  readonly camera = signal(false);
  readonly microphone = signal(false);
  readonly screen = signal(false);
  readonly audioBlocked = signal(false);
  readonly cameraBlocked = signal(false);
  readonly microphoneBlocked = signal(false);
  readonly cameraDevice = signal('');
  readonly microphoneDevice = signal('');
  readonly devices = signal<MediaDeviceInfo[]>([]);
  readonly previewCamera = signal<Track | null>(null);
  readonly tiles = signal<LiveTile[]>([]);
  readonly startUnconfirmed = signal(false);
  readonly endUnconfirmed = signal(false);
  private readonly metadata = signal<LiveContext | null>(null);
  private readonly sourceStamp = signal('');
  private readonly metadataOwner = signal<ReturnType<typeof this.account.currentSession>>(null);
  readonly choices = computed(() =>
    this.account.identity()
      ? (this.account
          .dashboard()
          ?.sessions?.filter((row) => row.state !== 'draft' && serverId(row.reference)) ?? [])
      : [],
  );
  private sourceFingerprint(): string {
    return JSON.stringify({
      session: this.choices().find((s) => s.reference === this.selected()),
      classes: this.classes.confirmed(),
    });
  }
  readonly context = computed(() =>
    this.account.identity() &&
    this.metadataOwner() === this.account.currentSession() &&
    this.metadata()?.sessionReference === this.selected() &&
    this.sourceStamp() === this.sourceFingerprint() &&
    this.choices().some((row) => row.reference === this.selected())
      ? this.metadata()
      : null,
  );
  readonly busy = computed(
    () => ['authorizing', 'connecting', 'reconnecting'].includes(this.phase()) || this.loading(),
  );
  readonly roomActive = computed(() =>
    ['authorizing', 'connecting', 'connected', 'reconnecting'].includes(this.phase()),
  );
  readonly hasActivity = computed(
    () =>
      this.mediaBusy() ||
      this.camera() ||
      this.microphone() ||
      this.screen() ||
      ['authorizing', 'connecting', 'connected', 'reconnecting'].includes(this.phase()),
  );
  private room: Room | null = null;
  private roomAuth: Omit<LiveGrant, 'accessToken'> | null = null;
  private verified = false;
  private generation = 0;
  private read?: Subscription;
  private authorization?: Subscription;
  private ending?: Subscription;
  private expiryTimer?: ReturnType<typeof setTimeout>;
  private readonly unlisten: (() => void)[] = [];
  private readonly previewListeners = new Map<LocalTrack, () => void>();
  private readonly previews = new Map<'camera' | 'microphone', LocalTrack[]>();
  private cleanup: Promise<void> = Promise.resolve();
  constructor() {
    inject(SessionLifecycle)
      .ended.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.metadata.set(null);
        this.selected.set('');
        this.demo.set(false);
        void this.leave();
      });
    let previous = this.account.currentSession();
    effect(() => {
      const current = this.account.currentSession();
      if (current !== previous) {
        previous = current;
        untracked(() => {
          this.metadata.set(null);
          this.selected.set('');
          this.demo.set(false);
          void this.leave();
        });
      }
    });
    effect(() => {
      if (this.loading() && this.sourceStamp() !== this.sourceFingerprint())
        untracked(() => {
          this.read?.unsubscribe();
          this.loading.set(false);
          this.metadata.set(null);
        });
      if (
        this.metadata() &&
        this.metadataOwner() === this.account.currentSession() &&
        this.sourceStamp() !== this.sourceFingerprint()
      )
        untracked(() => {
          this.metadata.set(null);
          void this.leave();
          this.message.set('Session details changed. Refresh live authorization.');
        });
    });
    const media = navigator.mediaDevices;
    if (media?.addEventListener) {
      const changed = () => {
        void this.refreshDevices();
      };
      media.addEventListener('devicechange', changed);
      this.destroyRef.onDestroy(() => media.removeEventListener('devicechange', changed));
    }
    this.destroyRef.onDestroy(() => {
      void this.leave();
    });
  }
  select(reference: string, demo = false): void {
    void this.leave();
    this.metadata.set(null);
    this.selected.set(reference);
    this.demo.set(demo && this.demoAvailable());
    this.startUnconfirmed.set(false);
    this.endUnconfirmed.set(false);
    this.phase.set('prejoin');
    this.message.set('');
  }
  private owned(c: LiveContext): boolean {
    return !!this.classes
      .confirmed()
      ?.some(
        (parent) =>
          parent.serverReference === c.classReference &&
          parent.batches.some((batch) => batch.serverReference === c.batchReference),
      );
  }
  load(): void {
    if (
      !this.port ||
      !this.account.identity() ||
      this.demo() ||
      this.loading() ||
      this.roomActive() ||
      !this.choices().some((s) => s.reference === this.selected())
    )
      return;
    const owner = this.account.currentSession()!,
      reference = this.selected(),
      generation = this.generation,
      source = this.sourceFingerprint();
    this.sourceStamp.set(source);
    this.loading.set(true);
    this.message.set('');
    let responded = false;
    const current = () =>
      !this.destroyRef.destroyed &&
      generation === this.generation &&
      owner === this.account.currentSession() &&
      reference === this.selected() &&
      source === this.sourceFingerprint();
    const fail = () => {
      this.loading.set(false);
      this.metadata.set(null);
      this.message.set('Live session details could not be retrieved. Refresh when available.');
    };
    try {
      this.read = this.port
        .readSession(reference)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const context = liveContext(value, owner.identity!.id, reference);
            if (!context || !this.owned(context)) {
              fail();
              return;
            }
            if (this.metadata()?.version !== context.version) {
              this.startUnconfirmed.set(false);
              this.endUnconfirmed.set(false);
            }
            this.sourceStamp.set(source);
            this.metadataOwner.set(owner);
            this.metadata.set(context);
            this.loading.set(false);
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current() && !responded) fail();
          },
        });
    } catch {
      if (current()) fail();
    }
  }
  canJoin(mode: 'start' | 'join'): boolean {
    const c = this.context();
    return (
      !!this.port &&
      !!c &&
      this.owned(c) &&
      !this.demo() &&
      !this.roomActive() &&
      !this.mediaBusy() &&
      !this.busy() &&
      this.config.allowedOrigins.length > 0 &&
      (mode === 'join' ? c.canJoin : c.canStart && !this.startUnconfirmed())
    );
  }
  join(mode: 'start' | 'join'): void {
    if (!this.canJoin(mode)) return;
    if (!this.transport.driver.supported()) {
      this.message.set('Media devices require a supported browser and HTTPS or localhost.');
      return;
    }
    const context = this.context()!,
      owner = this.account.currentSession()!,
      generation = this.generation;
    if (mode === 'start') this.startUnconfirmed.set(true);
    this.phase.set('authorizing');
    this.message.set('');
    let responded = false;
    const current = () =>
      !this.destroyRef.destroyed &&
      generation === this.generation &&
      owner === this.account.currentSession() &&
      context === this.context();
    const fail = () => {
      this.phase.set('failed');
      if (mode === 'start') this.startUnconfirmed.set(true);
      this.message.set(
        mode === 'start'
          ? 'Start outcome is unconfirmed. Refresh authoritative session status before another start request.'
          : 'Room authorization is unavailable. Refresh session permissions before joining.',
      );
    };
    try {
      this.authorization = this.port!.authorize(context.sessionReference, context.version, mode)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const grant = liveGrant(value, context, Date.now(), this.config);
            if (!grant) {
              fail();
              return;
            }
            void this.connect(grant, () => current());
          },
          error: () => {
            if (current()) fail();
          },
          complete: () => {
            if (current() && !responded) fail();
          },
        });
    } catch {
      if (current()) fail();
    }
  }
  async joinDemo(value: {
    url: string;
    token: string;
    roomName: string;
    identity: string;
    expiresAt: number;
  }): Promise<void> {
    if (
      !this.demo() ||
      !this.demoAvailable() ||
      this.roomActive() ||
      this.busy() ||
      this.mediaBusy()
    )
      return;
    if (
      !providerUrl(value.url, this.config.demoAllowedOrigins, false) ||
      !value.token.trim() ||
      /[\s\u0000-\u001f\u007f]/.test(value.token) ||
      !/^test[-_][a-z0-9_-]+$/i.test(value.roomName) ||
      !/^test[-_][a-z0-9_-]+$/i.test(value.identity) ||
      !Number.isFinite(value.expiresAt) ||
      value.expiresAt <= Date.now()
    ) {
      this.message.set(
        'Configure an approved development provider and valid short-lived test credentials.',
      );
      return;
    }
    if (!this.transport.driver.supported()) {
      this.message.set('Media devices require a supported browser and HTTPS or localhost.');
      return;
    }
    const generation = this.generation;
    const grant: LiveGrant = {
      ownerId: 'development-only',
      sessionReference: 'development-only',
      classReference: 'development-only',
      batchReference: 'development-only',
      contextVersion: 'development-only',
      providerUrl: value.url,
      accessToken: value.token,
      expiresAt: value.expiresAt,
      roomName: value.roomName,
      participantIdentity: value.identity,
      publish: { camera: true, microphone: true, screenShare: true },
      labels: [{ identity: value.identity, displayName: 'Test participant', roleLabel: null }],
    };
    await this.connect(
      grant,
      () => generation === this.generation && this.demoAvailable() && this.demo(),
    );
  }
  private async connect(grant: LiveGrant, authorized: () => boolean): Promise<void> {
    const camera = this.camera(),
      microphone = this.microphone(),
      generation = this.generation;
    this.stopPreviews();
    this.phase.set('connecting');
    const current = () =>
      !this.destroyRef.destroyed && generation === this.generation && authorized();
    try {
      await this.cleanup;
      if (!current()) return;
      const { accessToken, ...metadata } = grant;
      this.roomAuth = metadata;
      const room = await this.transport.connect(grant.providerUrl, accessToken, (room) => {
        if (!current()) return;
        this.room = room;
        this.listen(room, current);
      });
      if (
        !current() ||
        room.name !== grant.roomName ||
        room.localParticipant.identity !== grant.participantIdentity ||
        room.state !== ConnectionState.Connected ||
        grant.expiresAt <= Date.now()
      ) {
        await this.transport.release(room);
        if (current()) throw new Error('Invalid room binding');
        return;
      }
      this.verified = true;
      this.phase.set('connected');
      this.sync();
      this.scheduleExpiry(grant.expiresAt);
      const cameraReady =
        !this.cameraDevice() || (await room.switchActiveDevice('videoinput', this.cameraDevice()));
      const microphoneReady =
        !this.microphoneDevice() ||
        (await room.switchActiveDevice('audioinput', this.microphoneDevice()));
      if (!cameraReady || !microphoneReady)
        this.message.set(
          'Preferred device is unavailable. Check device selection before enabling media.',
        );
      if (camera && cameraReady && grant.publish.camera && current())
        await this.setMedia('camera', true);
      if (microphone && microphoneReady && grant.publish.microphone && current())
        await this.setMedia('microphone', true);
    } catch {
      if (current()) {
        await this.leave();
        this.phase.set('failed');
        this.message.set(
          'Could not connect to the authorized classroom. Request fresh credentials before retrying.',
        );
      }
    }
  }
  private listen(room: Room, current: () => boolean): void {
    const sync = () => {
      if (current() && this.verified) this.sync();
    };
    room
      .on(RoomEvent.ParticipantConnected, sync)
      .on(RoomEvent.ParticipantDisconnected, sync)
      .on(RoomEvent.TrackSubscribed, sync)
      .on(RoomEvent.TrackUnsubscribed, sync)
      .on(RoomEvent.TrackMuted, sync)
      .on(RoomEvent.TrackUnmuted, sync)
      .on(RoomEvent.LocalTrackPublished, sync)
      .on(RoomEvent.LocalTrackUnpublished, sync)
      .on(RoomEvent.ParticipantPermissionsChanged, sync);
    const reconnect = () => {
      if (current() && this.verified) this.phase.set('reconnecting');
    };
    const reconnected = () => {
      if (current() && this.verified) {
        this.phase.set('connected');
        this.sync();
      }
    };
    const disconnected = () => {
      if (current() && this.verified) {
        void this.leave();
        this.message.set('Classroom disconnected. Rejoin only after refreshing authorization.');
      }
    };
    const devices = () => {
      if (current()) void this.refreshDevices();
    };
    room
      .on(RoomEvent.Reconnecting, reconnect)
      .on(RoomEvent.SignalReconnecting, reconnect)
      .on(RoomEvent.Reconnected, reconnected)
      .on(RoomEvent.Disconnected, disconnected)
      .on(RoomEvent.AudioPlaybackStatusChanged, sync)
      .on(RoomEvent.MediaDevicesChanged, devices);
    this.unlisten.push(() => {
      room
        .off(RoomEvent.ParticipantConnected, sync)
        .off(RoomEvent.ParticipantDisconnected, sync)
        .off(RoomEvent.TrackSubscribed, sync)
        .off(RoomEvent.TrackUnsubscribed, sync)
        .off(RoomEvent.TrackMuted, sync)
        .off(RoomEvent.TrackUnmuted, sync)
        .off(RoomEvent.LocalTrackPublished, sync)
        .off(RoomEvent.LocalTrackUnpublished, sync)
        .off(RoomEvent.ParticipantPermissionsChanged, sync)
        .off(RoomEvent.Reconnecting, reconnect)
        .off(RoomEvent.SignalReconnecting, reconnect)
        .off(RoomEvent.Reconnected, reconnected)
        .off(RoomEvent.Disconnected, disconnected)
        .off(RoomEvent.AudioPlaybackStatusChanged, sync)
        .off(RoomEvent.MediaDevicesChanged, devices);
    });
  }
  private sync(): void {
    const room = this.room;
    if (!room || !this.verified) return;
    const tile = (participant: Participant, local: boolean): LiveTile => {
      const camera = participant.getTrackPublication(Track.Source.Camera),
        screen = participant.getTrackPublication(Track.Source.ScreenShare);
      const active = (publication: typeof camera) =>
        publication?.track &&
        !publication.isMuted &&
        publication.track.mediaStreamTrack.readyState !== 'ended'
          ? publication.track
          : null;
      const label = this.roomAuth?.labels.find((row) => row.identity === participant.identity);
      return {
        key: participant.sid,
        name: label?.displayName ?? (local ? 'You' : 'Participant'),
        role: label?.roleLabel ?? null,
        local,
        camera: active(camera),
        screen: active(screen),
        audio: local
          ? []
          : [...participant.audioTrackPublications.values()].flatMap((p) =>
              p.track ? [p.track] : [],
            ),
        microphone: participant.isMicrophoneEnabled,
        cameraEnabled: !!active(camera),
      };
    };
    const tiles = [
      tile(room.localParticipant, true),
      ...[...room.remoteParticipants.values()].map((p) => tile(p, false)),
    ];
    this.tiles.set(tiles);
    this.camera.set(tiles[0].cameraEnabled);
    this.microphone.set(room.localParticipant.isMicrophoneEnabled);
    this.screen.set(!!tiles[0].screen);
    this.audioBlocked.set(!room.canPlaybackAudio);
  }
  private scheduleExpiry(expiresAt: number): void {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = setTimeout(
      () => {
        if (expiresAt > Date.now()) {
          this.scheduleExpiry(expiresAt);
          return;
        }
        void this.leave();
        this.message.set(
          'Room authorization expired. Refresh permissions and request new credentials.',
        );
      },
      Math.min(Math.max(0, expiresAt - Date.now()), 2147483647),
    );
  }
  async refreshDevices(): Promise<void> {
    if (!this.transport.driver.supported()) {
      this.message.set('Media devices require a supported browser and HTTPS or localhost.');
      return;
    }
    const generation = this.generation;
    try {
      const devices = await this.transport.driver.devices();
      if (generation === this.generation && !this.destroyRef.destroyed)
        this.devices.set([
          ...new Map(
            devices
              .filter((d) => (d.kind === 'videoinput' || d.kind === 'audioinput') && !!d.deviceId)
              .map((d) => [d.kind + ':' + d.deviceId, d]),
          ).values(),
        ]);
    } catch {
      if (generation === this.generation)
        this.message.set(
          'Media devices are unavailable. Check browser settings and connected devices.',
        );
    }
  }
  retryPermissions(): void {
    this.cameraBlocked.set(false);
    this.microphoneBlocked.set(false);
    this.message.set(
      'Review browser device permissions, then enable camera or microphone explicitly.',
    );
  }
  async setMedia(kind: 'camera' | 'microphone', enabled: boolean): Promise<void> {
    if (this.mediaBusy() || (this.busy() && enabled) || !this.account.canEditLocal()) return;
    if (enabled && (kind === 'camera' ? this.cameraBlocked() : this.microphoneBlocked())) return;
    const generation = this.generation,
      room = this.room;
    this.mediaBusy.set(true);
    this.message.set('');
    try {
      if (room && this.verified) {
        if (enabled && !this.roomAuth?.publish[kind]) {
          this.message.set('Publishing this media source is not authorized.');
          return;
        }
        if (kind === 'camera') await room.localParticipant.setCameraEnabled(enabled);
        else await room.localParticipant.setMicrophoneEnabled(enabled);
        if (generation !== this.generation) {
          await this.transport.release(room);
          return;
        }
        this.sync();
      } else {
        this.stopPreview(kind);
        if (enabled) {
          if (!this.transport.driver.supported()) throw { name: 'UnsupportedMedia' };
          const tracks = await this.transport.driver.preview(
            kind,
            kind === 'camera' ? this.cameraDevice() : this.microphoneDevice(),
          );
          if (generation !== this.generation || this.destroyRef.destroyed) {
            tracks.forEach((t) => {
              try {
                t.detach();
              } catch {
                /* Obsolete DOM must not prevent releasing late capture. */
              }
              try {
                t.stop();
              } catch {
                /* Continue releasing any other late tracks. */
              }
            });
            return;
          }
          this.previews.set(kind, tracks);
          if (kind === 'camera')
            this.previewCamera.set(tracks.find((t) => t.kind === Track.Kind.Video) ?? null);
          (kind === 'camera' ? this.camera : this.microphone).set(
            tracks.some((t) => t.mediaStreamTrack.readyState === 'live'),
          );
          for (const track of tracks) {
            const ended = () => {
              if (this.previews.get(kind)?.includes(track)) this.stopPreview(kind);
            };
            this.previewListeners.set(track, ended);
            track.mediaStreamTrack.addEventListener('ended', ended, { once: true });
          }
          void this.refreshDevices();
        }
      }
    } catch (error) {
      if (generation === this.generation) {
        const name = (error as { name?: string })?.name;
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          (kind === 'camera' ? this.cameraBlocked : this.microphoneBlocked).set(true);
          this.message.set('Device permission denied. Review browser settings before retrying.');
        } else
          this.message.set(
            name === 'UnsupportedMedia'
              ? 'Media devices require a supported browser and HTTPS or localhost.'
              : 'Media device could not be enabled. It may be missing, disconnected or in use.',
          );
      }
    } finally {
      if (generation === this.generation) this.mediaBusy.set(false);
    }
  }
  async chooseDevice(kind: 'camera' | 'microphone', id: string): Promise<void> {
    if (this.mediaBusy() || this.busy()) return;
    const room = this.room,
      generation = this.generation,
      selected = kind === 'camera' ? this.cameraDevice : this.microphoneDevice;
    if (room && this.verified) {
      this.mediaBusy.set(true);
      try {
        if (await room.switchActiveDevice(kind === 'camera' ? 'videoinput' : 'audioinput', id)) {
          if (generation === this.generation) selected.set(id);
        } else this.message.set('Device selection could not be applied.');
      } catch {
        if (generation === this.generation)
          this.message.set('Device selection could not be applied.');
      } finally {
        if (generation === this.generation) {
          this.mediaBusy.set(false);
          this.sync();
        } else await this.transport.release(room);
      }
    } else {
      const wasEnabled = kind === 'camera' ? this.camera() : this.microphone();
      selected.set(id);
      if (wasEnabled) await this.setMedia(kind, true);
    }
  }
  async shareScreen(): Promise<void> {
    const room = this.room;
    if (!room || !this.verified || this.phase() !== 'connected' || this.mediaBusy()) return;
    if (!this.screen() && !this.roomAuth?.publish.screenShare) {
      this.message.set('Publishing this media source is not authorized.');
      return;
    }
    const generation = this.generation;
    this.mediaBusy.set(true);
    try {
      await room.localParticipant.setScreenShareEnabled(!this.screen());
      if (generation === this.generation) this.sync();
      else await this.transport.release(room);
    } catch {
      if (generation === this.generation)
        this.message.set('Screen sharing was cancelled, denied or unavailable.');
    } finally {
      if (generation === this.generation) this.mediaBusy.set(false);
    }
  }
  async enableAudio(): Promise<void> {
    if (!this.room || !this.verified) return;
    try {
      await this.room.startAudio();
      this.sync();
    } catch {
      this.message.set(
        'Audio playback remains blocked. Use Enable audio after checking browser settings.',
      );
    }
  }
  canEnd(): boolean {
    const roomAuth = this.roomAuth;
    const joinedAsTeacher = roomAuth?.labels.some(
      ({ identity, roleLabel }) =>
        identity === roomAuth.participantIdentity && roleLabel === 'Teacher',
    );
    return (
      !!this.port &&
      !!this.context() &&
      this.owned(this.context()!) &&
      this.verified &&
      (!!this.context()?.canEnd || !!joinedAsTeacher) &&
      this.phase() === 'connected' &&
      !this.demo() &&
      !this.endUnconfirmed()
    );
  }
  end(): void {
    if (!this.canEnd()) return;
    const c = this.context()!,
      owner = this.account.currentSession()!,
      generation = this.generation;
    this.endUnconfirmed.set(true);
    let responded = false;
    const current = () =>
      generation === this.generation &&
      owner === this.account.currentSession() &&
      !this.destroyRef.destroyed;
    const unknown = () =>
      this.message.set(
        'End-class outcome is unconfirmed. Refresh authoritative session status; do not repeat the request.',
      );
    try {
      this.ending = this.port!.endSession(c.sessionReference, c.version)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (value) => {
            if (!current()) return;
            responded = true;
            const v = value as {
              ownerId: string;
              sessionReference: string;
              baseVersion: string;
              version: string;
              ended: boolean;
            };
            if (
              !v ||
              v.ownerId !== c.ownerId ||
              v.sessionReference !== c.sessionReference ||
              v.baseVersion !== c.version ||
              typeof v.version !== 'string' ||
              !v.version ||
              v.version === c.version ||
              v.ended !== true
            ) {
              unknown();
              return;
            }
            void this.leave();
            this.metadata.set(null);
            this.account.refreshDashboard();
            this.message.set('The backend confirmed the class ended.');
          },
          error: () => {
            if (current()) unknown();
          },
          complete: () => {
            if (current() && !responded) unknown();
          },
        });
    } catch {
      if (current()) unknown();
    }
  }
  private stopPreview(kind: 'camera' | 'microphone'): void {
    const tracks = this.previews.get(kind) ?? [];
    this.previews.delete(kind);
    for (const track of tracks) {
      const ended = this.previewListeners.get(track);
      if (ended) track.mediaStreamTrack.removeEventListener('ended', ended);
      this.previewListeners.delete(track);
      try {
        track.detach();
      } catch {
        /* Continue with capture release. */
      }
      try {
        track.stop();
      } catch {
        /* Continue with other owned tracks. */
      }
    }
    if (kind === 'camera') this.previewCamera.set(null);
    (kind === 'camera' ? this.camera : this.microphone).set(false);
  }
  private stopPreviews(): void {
    this.stopPreview('camera');
    this.stopPreview('microphone');
  }
  async leave(): Promise<void> {
    this.generation++;
    clearTimeout(this.expiryTimer);
    this.read?.unsubscribe();
    this.authorization?.unsubscribe();
    this.ending?.unsubscribe();
    this.loading.set(false);
    this.stopPreviews();
    for (const off of this.unlisten.splice(0)) off();
    if (this.room) {
      for (const p of [this.room.localParticipant, ...this.room.remoteParticipants.values()])
        for (const publication of p.trackPublications.values()) {
          try {
            publication.track?.detach();
          } catch {
            /* SDK disposal still runs. */
          }
        }
    }
    this.room = null;
    this.roomAuth = null;
    this.verified = false;
    this.tiles.set([]);
    this.screen.set(false);
    this.audioBlocked.set(false);
    this.mediaBusy.set(false);
    this.phase.set('disconnected');
    this.cleanup = this.transport.disconnect();
    await this.cleanup;
  }
}
