import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ConnectionState, LocalTrack, Room, RoomEvent, Track } from 'livekit-client';
import { LucideAngularModule } from 'lucide-angular';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { LIVEKIT_DRIVER, LiveKitService } from '@ur/integrations/livekit/livekit.service';
import { TeacherLiveClassroom } from './live-classroom.service';
import {
  LiveContext,
  TEACHER_LIVE_CONFIG,
  TEACHER_LIVE_PORT,
  liveContext,
  liveGrant,
  providerUrl,
} from './live-classroom.model';
import { TEACHER_CLASS_READ_PORT } from './class-management.model';
import { TEACHER_DASHBOARD_PORT } from './teacher-account.model';
import { TutorDraftService } from './tutor-draft.service';
import { LiveMediaDirective } from './live-media.directive';
import { LiveSessionsPageComponent } from './live-sessions/pages/live-sessions.component';
import { routes } from './teacher.routes';
import { tutorTranslations } from './tutor-translations';
const config = {
  production: true,
  allowedOrigins: ['wss://test.livekit.example'],
  demoAllowedOrigins: ['ws://localhost:7880'],
  demoEnabled: false,
};
const context = (): LiveContext => ({
  ownerId: 'a',
  sessionReference: 'session-a',
  classReference: 'class-a',
  batchReference: 'batch-a',
  version: 'v1',
  title: 'Synthetic session',
  classTitle: 'Synthetic class',
  batchTitle: 'Synthetic batch',
  statusLabel: 'Scheduled fixture',
  scheduledAt: '2027-01-02T03:30:00Z',
  duration: null,
  timezone: 'Asia/Colombo',
  canJoin: true,
  canStart: true,
  canEnd: true,
  publish: { camera: true, microphone: true, screenShare: true },
});
const grant = () => ({
  ownerId: 'a',
  sessionReference: 'session-a',
  classReference: 'class-a',
  batchReference: 'batch-a',
  contextVersion: 'v1',
  providerUrl: 'wss://test.livekit.example',
  accessToken: 'synthetic-room-token',
  expiresAt: Date.now() + 300000,
  roomName: 'test-room',
  participantIdentity: 'test-teacher',
  publish: { camera: true, microphone: true, screenShare: true },
  labels: [
    { identity: 'test-teacher', displayName: 'Synthetic Teacher', roleLabel: 'Teacher' },
    { identity: 'test-peer', displayName: 'Synthetic Participant', roleLabel: null },
  ],
});
function track(kind: 'video' | 'audio' = 'video') {
  const native = Object.assign(new EventTarget(), { readyState: 'live' });
  return {
    kind,
    mediaStreamTrack: native,
    attach: vi.fn((element: HTMLMediaElement) => element),
    detach: vi.fn((element?: HTMLMediaElement) => element ?? []),
    stop: vi.fn(() => {
      native.readyState = 'ended';
    }),
  } as unknown as LocalTrack;
}
function participant(identity: string, sid: string) {
  const publications = new Map<any, any>();
  const p: any = {
    identity,
    sid,
    name: 'private@email.example',
    metadata: 'NIC-MUST-NOT-RENDER',
    trackPublications: publications,
    audioTrackPublications: new Map(),
    getTrackPublication: (source: any) => publications.get(source),
    isCameraEnabled: false,
    isMicrophoneEnabled: false,
    isScreenShareEnabled: false,
  };
  const set = (source: any, kind: 'video' | 'audio', enabled: boolean) => {
    const old = publications.get(source);
    old?.track?.stop();
    if (enabled) {
      const publication = { track: track(kind), isMuted: false };
      publications.set(source, publication);
      if (kind === 'audio') p.audioTrackPublications.set(source, publication);
    } else {
      publications.delete(source);
      p.audioTrackPublications.delete(source);
    }
    p.isCameraEnabled = publications.has(Track.Source.Camera);
    p.isMicrophoneEnabled = publications.has(Track.Source.Microphone);
    p.isScreenShareEnabled = publications.has(Track.Source.ScreenShare);
  };
  p.setCameraEnabled = vi.fn(async (enabled: boolean) =>
    set(Track.Source.Camera, 'video', enabled),
  );
  p.setMicrophoneEnabled = vi.fn(async (enabled: boolean) =>
    set(Track.Source.Microphone, 'audio', enabled),
  );
  p.setScreenShareEnabled = vi.fn(async (enabled: boolean) =>
    set(Track.Source.ScreenShare, 'video', enabled),
  );
  return { p, set };
}
function fakeRoom() {
  const handlers = new Map<string, Set<(...args: any[]) => void>>(),
    local = participant('test-teacher', 'local-sid');
  const room: any = {
    name: 'test-room',
    state: ConnectionState.Disconnected,
    localParticipant: local.p,
    remoteParticipants: new Map(),
    canPlaybackAudio: true,
  };
  room.on = vi.fn((event: string, fn: (...args: any[]) => void) => {
    if (!handlers.has(event)) handlers.set(event, new Set());
    handlers.get(event)!.add(fn);
    return room;
  });
  room.off = vi.fn((event: string, fn: (...args: any[]) => void) => {
    handlers.get(event)?.delete(fn);
    return room;
  });
  room.emit = (event: string, ...args: any[]) => {
    for (const fn of [...(handlers.get(event) ?? [])]) fn(...args);
  };
  room.connect = vi.fn(async () => {
    room.state = ConnectionState.Connected;
    room.emit(RoomEvent.Connected);
  });
  room.disconnect = vi.fn(async () => {
    room.state = ConnectionState.Disconnected;
    room.emit(RoomEvent.Disconnected);
  });
  room.dispose = vi.fn(async () => handlers.clear());
  room.switchActiveDevice = vi.fn(async () => true);
  room.startAudio = vi.fn(async () => {
    room.canPlaybackAudio = true;
  });
  return { room: room as Room, raw: room, handlers, local };
}
function setup(available = true, production = true) {
  const fake = fakeRoom();
  const factory = vi.fn(() => fake.room),
    preview = vi.fn(async (kind: string, _device: string) => [
      track(kind === 'camera' ? 'video' : 'audio'),
    ]);
  const devices = vi.fn(
      async () =>
        [
          { deviceId: 'cam-test', kind: 'videoinput', label: 'Synthetic camera' },
          { deviceId: 'mic-test', kind: 'audioinput', label: 'Synthetic microphone' },
        ] as MediaDeviceInfo[],
    ),
    supported = vi.fn(() => true);
  const readSession = vi.fn(() => of<unknown>(context())),
    authorize = vi.fn((_reference: string, _version: string, _mode: string) =>
      of<unknown>(grant()),
    ),
    endSession = vi.fn(() => of<unknown>({}));
  const dashboard: any = {
    ownerId: 'a',
    activeOfferings: 1,
    enrolledStudents: null,
    earnings: null,
    sessions: [
      {
        reference: 'session-a',
        title: 'Synthetic session',
        subject: 'Biology',
        startsAt: '2027-01-02T03:30:00Z',
        timezone: 'Asia/Colombo',
        durationMinutes: 45,
        state: 'scheduled',
      },
    ],
  };
  TestBed.configureTestingModule({
    imports: [LucideAngularModule],
    providers: [
      provideRouter([{ path: 'teacher', children: routes }]),
      provideHttpClient(),
      provideHttpClientTesting(),
      TeacherLiveClassroom,
      LiveKitService,
      {
        provide: APP_SETTINGS,
        useValue: { production, previewEnabled: true, apiBaseUrl: '/api/v1' },
      },
      {
        provide: TEACHER_LIVE_CONFIG,
        useValue: { ...config, production, demoEnabled: !production },
      },
      { provide: LIVEKIT_DRIVER, useValue: { room: factory, preview, devices, supported } },
      {
        provide: TEACHER_CLASS_READ_PORT,
        useValue: {
          readCurrent: () =>
            of([
              {
                ownerId: 'a',
                serverReference: 'class-a',
                version: 'cv1',
                title: 'Synthetic class',
                statusLabel: 'Confirmed',
                pricingText: null,
                batches: [
                  {
                    serverReference: 'batch-a',
                    parentReference: 'class-a',
                    name: 'Synthetic batch',
                    capacity: 20,
                    availableSeats: null,
                  },
                ],
              },
            ]),
        },
      },
      { provide: TEACHER_DASHBOARD_PORT, useValue: { readCurrent: () => of(dashboard) } },
      {
        provide: TEACHER_LIVE_PORT,
        useValue: available ? { readSession, authorize, endSession } : null,
      },
    ],
  });
  const session = TestBed.inject(SessionService);
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-only',
    identity: { id: 'a', email: 'a@example.com' },
  });
  const live = TestBed.inject(TeacherLiveClassroom);
  TestBed.flushEffects();
  live.classes.refresh();
  live.account.refreshDashboard();
  TestBed.flushEffects();
  live.select('session-a');
  TestBed.flushEffects();
  if (available) live.load();
  TestBed.flushEffects();
  return {
    live,
    session,
    fake,
    factory,
    preview,
    devices,
    supported,
    readSession,
    authorize,
    endSession,
    dashboard,
  };
}
async function connected(live: TeacherLiveClassroom) {
  live.join('join');
  await vi.waitFor(() => expect(live.phase()).toBe('connected'));
}
afterEach(() => {
  TestBed.resetTestingModule();
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
});
it.each([
  'wss://unknown.example',
  'https://test.livekit.example',
  'wss://user:pass@test.livekit.example',
  'wss://test.livekit.example?token=bad',
  'wss://test.livekit.example#bad',
  'not-url',
])('rejects unapproved provider URL %s', (url) =>
  expect(providerUrl(url, config.allowedOrigins, true)).toBe(false),
);
it('allows only explicitly configured loopback ws in development', () => {
  expect(providerUrl('ws://localhost:7880', ['ws://localhost:7880'], false)).toBe(true);
  expect(providerUrl('ws://localhost:7880', ['ws://localhost:7880'], true)).toBe(false);
  expect(providerUrl('ws://192.0.2.1:7880', ['ws://192.0.2.1:7880'], false)).toBe(false);
});
it.each([
  { ownerId: 'b' },
  { sessionReference: 'local-schedule-test' },
  { batchReference: 'local-batch-test' },
  { classReference: '' },
  { version: '' },
  { scheduledAt: '2027-02-30T09:00:00Z' },
  { timezone: 'Invalid/Zone' },
  { duration: 0 },
  { publish: {} },
])('rejects invalid live metadata %j', (patch) =>
  expect(liveContext({ ...context(), ...patch }, 'a', 'session-a')).toBeNull(),
);
it('preserves unknown duration without assuming sixty minutes', () =>
  expect(liveContext(context(), 'a', 'session-a')?.duration).toBeNull());
it.each([
  { accessToken: '' },
  { accessToken: 'token with spaces' },
  { expiresAt: 0 },
  { ownerId: 'b' },
  { sessionReference: 'other' },
  { contextVersion: 'old' },
  { batchReference: 'other' },
  { providerUrl: 'wss://unknown.example' },
  { participantIdentity: '' },
  { roomName: '' },
  { publish: { camera: true } },
])('rejects invalid room credentials %j', (patch) =>
  expect(liveGrant({ ...grant(), ...patch }, context(), Date.now(), config)).toBeNull(),
);
it('does not allow credential permissions to exceed authoritative permission', () => {
  const c = context();
  c.publish.camera = false;
  expect(liveGrant(grant(), c, Date.now(), config)).toBeNull();
});
it('whitelists context and credential presentation metadata', () => {
  expect(liveContext({ ...context(), nic: 'private' }, 'a', 'session-a')).not.toHaveProperty('nic');
  expect(
    liveGrant({ ...grant(), apiSecret: 'must-not-copy' }, context(), Date.now(), config),
  ).not.toHaveProperty('apiSecret');
});
it('keeps joining disabled when contracts are unavailable', () => {
  const { live, authorize, factory } = setup(false);
  expect(live.canJoin('join')).toBe(false);
  live.join('join');
  expect(authorize).not.toHaveBeenCalled();
  expect(factory).not.toHaveBeenCalled();
});
it('rejects unknown URL session identifiers before token requests', () => {
  const { live, authorize, readSession } = setup();
  readSession.mockClear();
  live.select('local-schedule-test');
  live.load();
  live.join('join');
  expect(readSession).not.toHaveBeenCalled();
  expect(authorize).not.toHaveBeenCalled();
});
it('requires confirmed parent ownership before authorizing a room', () => {
  const { live, readSession, authorize } = setup();
  readSession.mockReturnValue(of({ ...context(), batchReference: 'foreign' }));
  live.load();
  expect(live.context()).toBeNull();
  live.join('join');
  expect(authorize).not.toHaveBeenCalled();
});
it('honors cancelled/join-window restrictions from the backend without inventing a window', () => {
  const { live, readSession, authorize } = setup();
  readSession.mockReturnValue(
    of({ ...context(), statusLabel: 'Cancelled fixture', canJoin: false, canStart: false }),
  );
  live.load();
  live.join('join');
  live.join('start');
  expect(authorize).not.toHaveBeenCalled();
});
it('prevents unauthenticated and preview-role room access in production', () => {
  const { live, session, authorize } = setup();
  session.clear();
  session.enterPreview('teacher');
  TestBed.flushEffects();
  live.select('session-a');
  live.load();
  live.join('join');
  expect(authorize).not.toHaveBeenCalled();
  expect(live.demoAvailable()).toBe(false);
});
it('never requests devices or permission automatically on page creation', () => {
  const { preview, devices, factory } = setup();
  expect(preview).not.toHaveBeenCalled();
  expect(devices).not.toHaveBeenCalled();
  expect(factory).not.toHaveBeenCalled();
});
it('creates real-SDK-seam local preview only on an explicit camera action', async () => {
  const { live, preview } = setup(false);
  await live.setMedia('camera', true);
  expect(preview).toHaveBeenCalledWith('camera', '');
  expect(live.previewCamera()).toBeTruthy();
  expect(live.camera()).toBe(true);
  await live.setMedia('camera', false);
  expect(live.previewCamera()).toBeNull();
  expect(live.camera()).toBe(false);
});
it('captures microphone preview without creating local playback audio', async () => {
  const { live, preview } = setup(false);
  await live.setMedia('microphone', true);
  const tracks = await preview.mock.results[0].value;
  expect(tracks[0].attach).not.toHaveBeenCalled();
  expect(live.microphone()).toBe(true);
});
it('does not repeatedly ask for denied camera permission', async () => {
  const { live, preview } = setup(false);
  preview.mockRejectedValue(Object.assign(new Error('private error'), { name: 'NotAllowedError' }));
  await live.setMedia('camera', true);
  await live.setMedia('camera', true);
  expect(preview).toHaveBeenCalledTimes(1);
  expect(live.cameraBlocked()).toBe(true);
  live.retryPermissions();
  await live.setMedia('camera', true);
  expect(preview).toHaveBeenCalledTimes(2);
  expect(live.message()).not.toContain('private error');
});
it('handles missing/in-use devices without pretending capture succeeded', async () => {
  const { live, preview } = setup(false);
  preview.mockRejectedValue({ name: 'NotReadableError' });
  await live.setMedia('microphone', true);
  expect(live.microphone()).toBe(false);
  expect(live.message()).toContain('missing, disconnected or in use');
});
it('handles unsupported or insecure browsers before capture or token requests', async () => {
  const { live, supported, preview, authorize } = setup();
  supported.mockReturnValue(false);
  await live.setMedia('camera', true);
  live.join('join');
  expect(preview).not.toHaveBeenCalled();
  expect(authorize).not.toHaveBeenCalled();
  expect(live.message()).toContain('HTTPS or localhost');
});
it('enumerates devices without using the capture path', async () => {
  const { live, devices, preview } = setup(false);
  await live.refreshDevices();
  expect(devices).toHaveBeenCalledTimes(1);
  expect(preview).not.toHaveBeenCalled();
  expect(live.devices()).toHaveLength(2);
});
it('switches a preferred prejoin device and releases the previous capture', async () => {
  const { live, preview } = setup(false);
  await live.setMedia('camera', true);
  const old = (await preview.mock.results[0].value)[0];
  await live.chooseDevice('camera', 'cam-test');
  expect(old.stop).toHaveBeenCalled();
  expect(preview).toHaveBeenLastCalledWith('camera', 'cam-test');
});
it('stops stale preview tracks after logout', async () => {
  const { live, preview, session } = setup(false);
  let resolve!: (value: LocalTrack[]) => void;
  preview.mockReturnValue(new Promise((r) => (resolve = r)));
  const pending = live.setMedia('camera', true);
  await session.logout();
  const late = track();
  resolve([late]);
  await pending;
  expect(late.stop).toHaveBeenCalled();
  expect(live.previewCamera()).toBeNull();
});
it('allows joining with preview media enabled and stops previews before SDK publication', async () => {
  const { live, preview, fake } = setup();
  await live.setMedia('camera', true);
  const old = (await preview.mock.results[0].value)[0];
  expect(live.canJoin('join')).toBe(true);
  await connected(live);
  await vi.waitFor(() => expect(fake.local.p.setCameraEnabled).toHaveBeenCalledWith(true));
  expect(old.stop).toHaveBeenCalled();
  expect(live.previewCamera()).toBeNull();
});
it('joins with camera and microphone disabled without capture', async () => {
  const { live, preview, fake } = setup();
  await connected(live);
  expect(preview).not.toHaveBeenCalled();
  expect(fake.local.p.setCameraEnabled).not.toHaveBeenCalled();
  expect(fake.local.p.setMicrophoneEnabled).not.toHaveBeenCalled();
});
it('does not show connected before the SDK completes', async () => {
  const { live, fake } = setup();
  let resolve!: () => void;
  fake.raw.connect.mockImplementation(
    () =>
      new Promise<void>(
        (r) =>
          (resolve = () => {
            fake.raw.state = ConnectionState.Connected;
            r();
          }),
      ),
  );
  live.join('join');
  await vi.waitFor(() => expect(live.phase()).toBe('connecting'));
  expect(live.tiles()).toEqual([]);
  resolve();
  await vi.waitFor(() => expect(live.phase()).toBe('connected'));
});
it('prevents duplicate authorization and Room connections', async () => {
  const { live, authorize, factory } = setup();
  live.join('join');
  live.join('join');
  await vi.waitFor(() => expect(live.phase()).toBe('connected'));
  expect(authorize).toHaveBeenCalledTimes(1);
  expect(factory).toHaveBeenCalledTimes(1);
});
it('binds actual provider room and identity to the authorized grant', async () => {
  const { live, fake } = setup();
  fake.raw.name = 'wrong-room';
  live.join('join');
  await vi.waitFor(() => expect(live.phase()).toBe('failed'));
  expect(live.tiles()).toEqual([]);
  expect(fake.raw.disconnect).toHaveBeenCalled();
});
it('handles connection failures without raw SDK diagnostics or fake LIVE status', async () => {
  const { live, fake } = setup();
  fake.raw.connect.mockRejectedValue(new Error('synthetic-room-token private diagnostic'));
  live.join('join');
  await vi.waitFor(() => expect(live.phase()).toBe('failed'));
  expect(live.message()).not.toContain('synthetic-room-token');
  expect(live.tiles()).toEqual([]);
});
it('rejects an obsolete connection after account replacement', async () => {
  const { live, fake, session } = setup();
  let resolve!: () => void;
  fake.raw.connect.mockImplementation(
    () =>
      new Promise<void>(
        (r) =>
          (resolve = () => {
            fake.raw.state = ConnectionState.Connected;
            r();
          }),
      ),
  );
  live.join('join');
  await vi.waitFor(() => expect(live.phase()).toBe('connecting'));
  session.acceptBackendSession({
    role: 'teacher',
    accessToken: 'test-b',
    identity: { id: 'b', email: 'b@example.com' },
  });
  TestBed.flushEffects();
  resolve();
  await vi.waitFor(() => expect(fake.raw.dispose).toHaveBeenCalled());
  expect(live.phase()).not.toBe('connected');
  expect(live.tiles()).toEqual([]);
});
it('updates camera/microphone state only after SDK acknowledgement', async () => {
  const { live, fake } = setup();
  await connected(live);
  fake.local.p.setCameraEnabled.mockResolvedValue(undefined);
  await live.setMedia('camera', true);
  expect(live.camera()).toBe(false);
  await live.setMedia('microphone', true);
  expect(live.microphone()).toBe(true);
  await live.setMedia('microphone', false);
  expect(live.microphone()).toBe(false);
});
it('uses SDK device switching in the connected room', async () => {
  const { live, fake } = setup();
  await connected(live);
  await live.chooseDevice('camera', 'cam-test');
  expect(fake.raw.switchActiveDevice).toHaveBeenCalledWith('videoinput', 'cam-test');
  expect(live.cameraDevice()).toBe('cam-test');
});
it('supports screen sharing and browser-level share termination', async () => {
  const { live, fake } = setup();
  await connected(live);
  await live.shareScreen();
  expect(live.screen()).toBe(true);
  fake.local.set(Track.Source.ScreenShare, 'video', false);
  fake.raw.emit(RoomEvent.LocalTrackUnpublished);
  expect(live.screen()).toBe(false);
});
it('handles sharing cancellation without claiming an active screen', async () => {
  const { live, fake } = setup();
  await connected(live);
  fake.local.p.setScreenShareEnabled.mockRejectedValue({ name: 'NotAllowedError' });
  await live.shareScreen();
  expect(live.screen()).toBe(false);
  expect(live.message()).toContain('cancelled, denied or unavailable');
});
it('supports actual participant/track events without exposing provider metadata', async () => {
  const { live, fake } = setup();
  await connected(live);
  const remote = participant('test-peer', 'remote-sid');
  remote.set(Track.Source.Camera, 'video', true);
  remote.set(Track.Source.Microphone, 'audio', true);
  fake.raw.remoteParticipants.set('test-peer', remote.p);
  fake.raw.emit(RoomEvent.ParticipantConnected, remote.p);
  expect(live.tiles()).toHaveLength(2);
  expect(live.tiles()[1].name).toBe('Synthetic Participant');
  expect(JSON.stringify(live.tiles().map((t) => ({ name: t.name, role: t.role })))).not.toContain(
    'private@email',
  );
  remote.set(Track.Source.Camera, 'video', false);
  fake.raw.emit(RoomEvent.TrackUnsubscribed);
  expect(live.tiles()[1].camera).toBeNull();
  fake.raw.remoteParticipants.delete('test-peer');
  fake.raw.emit(RoomEvent.ParticipantDisconnected, remote.p);
  expect(live.tiles()).toHaveLength(1);
});
it('includes existing remote tracks on initial join', async () => {
  const { live, fake } = setup();
  const remote = participant('unmapped', 'remote');
  remote.set(Track.Source.Camera, 'video', true);
  fake.raw.remoteParticipants.set('unmapped', remote.p);
  await connected(live);
  expect(live.tiles()[1].name).toBe('Participant');
  expect(live.tiles()[1].camera).toBeTruthy();
});
it('handles reconnect and permanent disconnect separately', async () => {
  const { live, fake } = setup();
  await connected(live);
  fake.raw.emit(RoomEvent.Reconnecting);
  expect(live.phase()).toBe('reconnecting');
  fake.raw.emit(RoomEvent.Reconnected);
  expect(live.phase()).toBe('connected');
  fake.raw.emit(RoomEvent.Disconnected);
  expect(live.phase()).toBe('disconnected');
  expect(live.tiles()).toEqual([]);
});
it('offers explicit audio autoplay recovery', async () => {
  const { live, fake } = setup();
  fake.raw.canPlaybackAudio = false;
  await connected(live);
  expect(live.audioBlocked()).toBe(true);
  await live.enableAudio();
  expect(fake.raw.startAudio).toHaveBeenCalledTimes(1);
  expect(live.audioBlocked()).toBe(false);
});
it('leaving stops owned tracks, removes events and does not end class', async () => {
  const { live, fake, endSession } = setup();
  await connected(live);
  await live.setMedia('camera', true);
  await live.setMedia('microphone', true);
  await live.shareScreen();
  const owned = [...fake.local.p.trackPublications.values()].map((p: any) => p.track);
  await live.leave();
  owned.forEach((t: any) => expect(t.stop).toHaveBeenCalled());
  expect(fake.raw.off).toHaveBeenCalled();
  expect(fake.raw.dispose).toHaveBeenCalled();
  expect(live.tiles()).toEqual([]);
  expect(endSession).not.toHaveBeenCalled();
});
it('ignores late SDK events after leaving', async () => {
  const { live, fake } = setup();
  await connected(live);
  await live.leave();
  fake.raw.emit(RoomEvent.Reconnected);
  expect(live.phase()).toBe('disconnected');
  expect(live.tiles()).toEqual([]);
});
it('does not persist provider credentials or participant records', async () => {
  const { live } = setup();
  await connected(live);
  TestBed.flushEffects();
  expect(JSON.stringify(sessionStorage)).not.toContain('synthetic-room-token');
  expect(JSON.stringify(localStorage)).not.toContain('synthetic-room-token');
  expect(JSON.stringify(sessionStorage)).not.toContain('Synthetic Participant');
});
it('keeps uncertain start and end outcomes from automatically replaying', async () => {
  const { live, authorize, endSession } = setup();
  authorize.mockReturnValue(throwError(() => new Error('private')));
  live.join('start');
  expect(live.startUnconfirmed()).toBe(true);
  live.join('start');
  expect(authorize).toHaveBeenCalledTimes(1);
  authorize.mockReturnValue(of(grant()));
  await connected(live);
  live.end();
  live.end();
  expect(endSession).toHaveBeenCalledTimes(1);
  expect(live.endUnconfirmed()).toBe(true);
  expect(live.phase()).toBe('connected');
});
it('allows the verified teacher to end a session started by the join API', async () => {
  const { live, readSession, endSession } = setup();
  readSession.mockReturnValue(of({ ...context(), canEnd: false }));
  live.load();
  live.join('start');
  await vi.waitFor(() => expect(live.phase()).toBe('connected'));
  expect(live.canEnd()).toBe(true);
  live.end();
  expect(endSession).toHaveBeenCalledWith('session-a', 'v1');
});
it('production cannot enable the development token harness', async () => {
  const { live, factory } = setup(false, true);
  live.select('', true);
  await live.joinDemo({
    url: 'ws://localhost:7880',
    token: 'synthetic',
    roomName: 'test-room',
    identity: 'test-peer',
    expiresAt: Date.now() + 10000,
  });
  expect(live.demo()).toBe(false);
  expect(factory).not.toHaveBeenCalled();
});
it('requires configured isolated test credentials rather than synthetic production authority', async () => {
  const { live, session, fake } = setup(false, false);
  session.clear();
  session.enterPreview('teacher');
  TestBed.flushEffects();
  live.select('', true);
  fake.raw.localParticipant.identity = 'test-peer';
  await live.joinDemo({
    url: 'ws://localhost:7880',
    token: 'synthetic',
    roomName: 'test-room',
    identity: 'test-peer',
    expiresAt: Date.now() + 10000,
  });
  expect(live.phase()).toBe('connected');
  expect(live.account.identity()).toBeNull();
  expect(live.tiles()[0].name).toBe('Test participant');
});
it('does not permit arbitrary rooms or provider URLs in the demo harness', async () => {
  const { live, session, factory } = setup(false, false);
  session.clear();
  session.enterPreview('teacher');
  TestBed.flushEffects();
  live.select('', true);
  await live.joinDemo({
    url: 'wss://unapproved.example',
    token: 'synthetic',
    roomName: 'production-room',
    identity: 'real-user',
    expiresAt: Date.now() + 10000,
  });
  expect(factory).not.toHaveBeenCalled();
});
@Component({
  imports: [LiveMediaDirective],
  template: '<video [urLiveTrack]="track" [localMedia]="true"></video>',
})
class MediaHost {
  track = track();
}
it('attaches and detaches local video without local audio playback', () => {
  setup(false);
  const fixture = TestBed.createComponent(MediaHost);
  fixture.detectChanges();
  const video = fixture.nativeElement.querySelector('video');
  expect(video.muted).toBe(true);
  expect(fixture.componentInstance.track.attach).toHaveBeenCalledWith(video);
  const local = fixture.componentInstance.track;
  fixture.destroy();
  expect(local.detach).toHaveBeenCalledWith(video);
});
it('shows the authorized batch session panel without preview controls for signed-in teachers', async () => {
  setup(false);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/teacher/live-sessions', LiveSessionsPageComponent);
  const text = harness.routeNativeElement!.textContent;
  expect(text).toContain('Authorized Batch Sessions & LiveKit');
  expect(text).not.toContain('Pre-join device check');
  expect(text).not.toContain('Synthetic Participant');
  expect(harness.routeNativeElement!.querySelector('video')?.srcObject ?? null).toBeNull();
});
it('preserves leave-confirmation guard and denies navigation when the Teacher stays', async () => {
  setup(false);
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/teacher/live-sessions', LiveSessionsPageComponent);
  await page.live.setMedia('camera', true);
  const dialog = harness.routeNativeElement!.querySelector('dialog')!;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  const navigation = TestBed.inject(Router).navigateByUrl('/teacher/schedule');
  await vi.waitFor(() => expect(dialog.open).toBe(true));
  page.answer(false);
  expect(await navigation).toBe(false);
  expect(page.live.camera()).toBe(true);
});
it('has translated media and connection labels', () => {
  for (const key of [
    'Enable camera',
    'Enable microphone',
    'Share screen',
    'Pre-join',
    'Connected to provider',
  ])
    expect(tutorTranslations[key]?.every((v) => !!v)).toBe(true);
});

it('blocks joining until an outstanding preview capture settles', async () => {
  const { live, preview, authorize } = setup();
  let resolve!: (tracks: LocalTrack[]) => void;
  preview.mockReturnValue(new Promise((r) => (resolve = r)));
  const capture = live.setMedia('camera', true);
  expect(live.canJoin('join')).toBe(false);
  live.join('join');
  expect(authorize).not.toHaveBeenCalled();
  resolve([track()]);
  await capture;
  expect(live.canJoin('join')).toBe(true);
});
it('releases pending tracks when the classroom component is destroyed', async () => {
  const { live, preview } = setup(false);
  let resolve!: (tracks: LocalTrack[]) => void;
  preview.mockReturnValue(new Promise((r) => (resolve = r)));
  const capture = live.setMedia('microphone', true);
  TestBed.resetTestingModule();
  const late = track('audio');
  vi.spyOn(late, 'detach').mockImplementation(() => {
    throw new Error('Synthetic obsolete DOM');
  });
  resolve([late]);
  await capture;
  expect(late.stop).toHaveBeenCalled();
});
it('browser-level preview device termination clears local capture state', async () => {
  const { live, preview } = setup(false);
  await live.setMedia('camera', true);
  const camera = (await preview.mock.results[0].value)[0];
  camera.mediaStreamTrack.dispatchEvent(new Event('ended'));
  expect(live.camera()).toBe(false);
  expect(camera.stop).toHaveBeenCalled();
});
it('denies publish sources that the backend did not authorize', async () => {
  const { live, readSession, authorize, fake } = setup();
  const restricted = context();
  restricted.publish = { camera: false, microphone: false, screenShare: false };
  readSession.mockReturnValue(of(restricted));
  live.load();
  authorize.mockReturnValue(of({ ...grant(), publish: { ...restricted.publish } }));
  await connected(live);
  await live.setMedia('camera', true);
  await live.shareScreen();
  expect(fake.local.p.setCameraEnabled).not.toHaveBeenCalled();
  expect(fake.local.p.setScreenShareEnabled).not.toHaveBeenCalled();
});
it('stops an active room when authoritative schedule data changes', async () => {
  const { live, dashboard } = setup();
  await connected(live);
  dashboard.sessions[0].state = 'cancelled';
  live.account.refreshDashboard();
  TestBed.flushEffects();
  expect(live.context()).toBeNull();
  expect(live.phase()).toBe('disconnected');
});
it('does not expose end-class success from malformed backend outcomes', async () => {
  const { live, endSession } = setup();
  await connected(live);
  endSession.mockReturnValue(of({ ended: true }));
  live.end();
  expect(live.message()).toContain('unconfirmed');
  expect(live.phase()).toBe('connected');
});
it('accepts end-class only after a validated authoritative result', async () => {
  const { live, endSession } = setup();
  await connected(live);
  endSession.mockReturnValue(
    of({
      ownerId: 'a',
      sessionReference: 'session-a',
      baseVersion: 'v1',
      version: 'v2',
      ended: true,
    }),
  );
  live.end();
  expect(live.phase()).toBe('disconnected');
  expect(live.message()).toBe('The backend confirmed the class ended.');
});
it.each([EMPTY, of({}), throwError(() => new Error('private authorization error'))])(
  'rejects unavailable or malformed credentials before SDK connection',
  async (response) => {
    const { live, authorize, factory } = setup();
    authorize.mockReturnValue(response);
    live.join('join');
    expect(live.phase()).toBe('failed');
    expect(factory).not.toHaveBeenCalled();
    expect(live.message()).not.toContain('private authorization error');
  },
);
it('cleans stale connected media toggles after logout', async () => {
  const { live, fake, session } = setup();
  await connected(live);
  let resolve!: () => void;
  fake.local.p.setCameraEnabled.mockImplementation(
    () =>
      new Promise<void>(
        (r) =>
          (resolve = () => {
            fake.local.set(Track.Source.Camera, 'video', true);
            r();
          }),
      ),
  );
  const changing = live.setMedia('camera', true);
  await session.logout();
  resolve();
  await changing;
  expect(fake.local.p.getTrackPublication(Track.Source.Camera).track.stop).toHaveBeenCalled();
  expect(live.tiles()).toEqual([]);
});
it('releases capture even when track detachment fails', async () => {
  const { live, fake } = setup();
  await connected(live);
  await live.setMedia('camera', true);
  const camera = fake.local.p.getTrackPublication(Track.Source.Camera).track;
  camera.detach.mockImplementation(() => {
    throw new Error('Synthetic detached DOM failure');
  });
  await live.leave();
  expect(camera.stop).toHaveBeenCalled();
  expect(fake.raw.dispose).toHaveBeenCalled();
});
it('expires credentials without inventing renewal endpoints', async () => {
  const { live, authorize } = setup();
  authorize.mockReturnValue(of({ ...grant(), expiresAt: Date.now() + 350 }));
  await connected(live);
  await vi.waitFor(() => expect(live.phase()).toBe('disconnected'), { timeout: 1500 });
  expect(live.message()).toContain('authorization expired');
  expect(authorize).toHaveBeenCalledTimes(1);
});
it('ignores stale authorized credentials after session selection changes', () => {
  const { live, authorize, factory } = setup();
  const stream = new Subject<unknown>();
  authorize.mockReturnValue(stream);
  live.join('join');
  live.select('different-session');
  stream.next(grant());
  expect(factory).not.toHaveBeenCalled();
  expect(live.tiles()).toEqual([]);
});
it('transport lifecycle rejects an old connection instead of replacing the current room', async () => {
  const { factory, live, fake } = setup(false);
  const transport = live.transport;
  let resolve!: () => void;
  fake.raw.connect.mockImplementation(() => new Promise<void>((r) => (resolve = r)));
  const old = transport.connect('wss://test.livekit.example', 'synthetic');
  const rejection = expect(old).rejects.toThrow('Room connection unavailable');
  await vi.waitFor(() => expect(fake.raw.connect).toHaveBeenCalled());
  const second = fakeRoom();
  factory.mockReturnValue(second.room);
  await transport.connect('wss://test.livekit.example', 'synthetic-new');
  resolve();
  await rejection;
  expect(second.raw.disconnect).not.toHaveBeenCalled();
  await transport.disconnect();
  expect(second.raw.disconnect).toHaveBeenCalledTimes(1);
});
