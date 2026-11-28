import { Injectable, InjectionToken, inject } from '@angular/core';
import {
  Room,
  createLocalTracks,
  isBrowserSupported,
  LocalTrack,
  LogLevel,
  setLogLevel,
} from 'livekit-client';
/** SDK seam for isolated tests; the runtime factory always uses the official client. */
export interface LiveKitDriver {
  room(): Room;
  preview(kind: 'camera' | 'microphone', deviceId: string): Promise<LocalTrack[]>;
  devices(): Promise<MediaDeviceInfo[]>;
  supported(): boolean;
}
export const LIVEKIT_DRIVER = new InjectionToken<LiveKitDriver>('LiveKit SDK driver', {
  providedIn: 'root',
  factory: () => ({
    room: () => {
      setLogLevel(LogLevel.silent);
      return new Room({ adaptiveStream: true, dynacast: true });
    },
    preview: (kind, deviceId) =>
      createLocalTracks({
        video: kind === 'camera' ? (deviceId ? { deviceId } : true) : false,
        audio: kind === 'microphone' ? (deviceId ? { deviceId } : true) : false,
      }),
    devices: () => Room.getLocalDevices(undefined, false),
    supported: () => {
      try {
        return isBrowserSupported() && globalThis.isSecureContext === true;
      } catch {
        return false;
      }
    },
  }),
});
/** Transport only. Platform ownership/room authorization belongs to its caller. */
@Injectable({ providedIn: 'root' })
export class LiveKitService {
  readonly driver = inject(LIVEKIT_DRIVER);
  private active?: Room;
  private generation = 0;
  async connect(
    url: string,
    backendIssuedToken: string,
    created?: (room: Room) => void,
  ): Promise<Room> {
    const generation = ++this.generation,
      previous = this.active;
    this.active = undefined;
    if (previous) await this.release(previous);
    if (generation !== this.generation) throw new Error('Obsolete room connection');
    const room = this.driver.room();
    this.active = room;
    try {
      created?.(room);
      await room.connect(url, backendIssuedToken);
      if (generation !== this.generation || this.active !== room)
        throw new Error('Obsolete room connection');
      return room;
    } catch {
      if (this.active === room) this.active = undefined;
      await this.release(room);
      throw new Error('Room connection unavailable');
    }
  }
  async release(room: Room): Promise<void> {
    for (const publication of room.localParticipant.trackPublications.values()) {
      try {
        publication.track?.detach();
      } catch {
        /* Detachment must not prevent stopping an owned capture. */
      }
      try {
        publication.track?.stop();
      } catch {
        /* Continue releasing other tracks. */
      }
    }
    try {
      await room.disconnect(true);
    } catch {
      /* Always attempt SDK resource disposal. */
    }
    try {
      await room.dispose();
    } catch {
      /* Caller reports a safe state, never credentials/diagnostics. */
    }
  }
  async disconnect(): Promise<void> {
    this.generation++;
    const room = this.active;
    this.active = undefined;
    if (room) await this.release(room);
  }
}
