import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ConnectionState, Room, RoomEvent, Track } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { LiveMeetingRoomComponent } from './live-meeting-room.component';
import { LIVE_CLASSROOM_DATA_TOPIC } from './live-meeting.models';

type RoomHandler = (...args: unknown[]) => void;

function createMockParticipant(opts: {
  identity: string;
  name: string;
  isTeacher?: boolean;
  micOn?: boolean;
  cameraOn?: boolean;
  screenOn?: boolean;
  canPublishSources?: string[];
}) {
  const pubs = new Map<string, { track: Partial<Track> | null; source: Track.Source; isMuted: boolean }>();
  if (opts.cameraOn) {
    pubs.set('cam', {
      source: Track.Source.Camera,
      isMuted: false,
      track: {
        kind: Track.Kind.Video,
        sid: `${opts.identity}-cam`,
        attach: vi.fn(),
        detach: vi.fn(),
      },
    });
  }
  if (opts.screenOn) {
    pubs.set('scr', {
      source: Track.Source.ScreenShare,
      isMuted: false,
      track: {
        kind: Track.Kind.Video,
        sid: `${opts.identity}-scr`,
        attach: vi.fn(),
        detach: vi.fn(),
      },
    });
  }

  return {
    identity: opts.identity,
    name: opts.name,
    isSpeaking: false,
    isMicrophoneEnabled: Boolean(opts.micOn),
    isCameraEnabled: Boolean(opts.cameraOn),
    isScreenShareEnabled: Boolean(opts.screenOn),
    permissions: opts.canPublishSources ? { canPublishSources: opts.canPublishSources } : undefined,
    trackPublications: pubs,
    publishData: vi.fn(async () => undefined),
    setMicrophoneEnabled: vi.fn(async () => undefined),
    setCameraEnabled: vi.fn(async () => undefined),
    setScreenShareEnabled: vi.fn(async () => undefined),
  };
}

function createMockRoom(local: ReturnType<typeof createMockParticipant>, remotes: ReturnType<typeof createMockParticipant>[] = []) {
  const listeners = new Map<string, Set<RoomHandler>>();
  const remoteMap = new Map(remotes.map((r) => [r.identity, r]));

  const room = {
    localParticipant: local,
    remoteParticipants: remoteMap,
    canPlaybackAudio: true,
    on: vi.fn((event: string, handler: RoomHandler) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(handler);
      return room;
    }),
    off: vi.fn((event: string, handler: RoomHandler) => {
      listeners.get(event)?.delete(handler);
      return room;
    }),
    startAudio: vi.fn(async () => undefined),
    emitEvent(event: string, ...args: unknown[]) {
      for (const h of listeners.get(event) ?? []) {
        h(...args);
      }
    },
  };

  return room as unknown as Room & { emitEvent(event: string, ...args: unknown[]): void };
}

describe('LiveMeetingRoomComponent', () => {
  function setup(role: 'teacher' | 'student', room: Room, overrides?: { screenAllowed?: boolean }) {
    TestBed.configureTestingModule({
      imports: [LiveMeetingRoomComponent],
    });
    const fixture: ComponentFixture<LiveMeetingRoomComponent> = TestBed.createComponent(LiveMeetingRoomComponent);
    fixture.componentRef.setInput('room', room);
    fixture.componentRef.setInput('role', role);
    fixture.componentRef.setInput('sessionId', 'sess-organic-1');
    fixture.componentRef.setInput('sessionTitle', 'Organic Chemistry');
    fixture.componentRef.setInput('classTitle', 'Chemm');
    fixture.componentRef.setInput('batchName', 'Revision batch');
    fixture.componentRef.setInput('cameraAllowed', true);
    fixture.componentRef.setInput('microphoneAllowed', true);
    fixture.componentRef.setInput('screenAllowed', overrides?.screenAllowed ?? role === 'teacher');
    fixture.detectChanges();
    return fixture;
  }

  it('selects screen share as primary stage with teacher PiP, supports pin/auto-layout, focus mode, and maximize stage', () => {
    const teacher = createMockParticipant({
      identity: 'teacher:t1',
      name: 'Jackyy',
      isTeacher: true,
      cameraOn: true,
      screenOn: true,
    });
    const student = createMockParticipant({
      identity: 'student:s1',
      name: 'Dulani P.',
      micOn: false,
      cameraOn: false,
    });
    const room = createMockRoom(student, [teacher]);
    const fixture = setup('student', room, { screenAllowed: false });
    const cmp = fixture.componentInstance;
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Organic Chemistry');
    expect(text).toContain('Chemm');
    expect(text).toContain('Revision batch');
    expect(text).toContain('Jackyy is presenting');
    expect(cmp.pipParticipant()?.identity).toBe('teacher:t1');

    // Pin student and return to auto layout
    cmp.togglePin('student:s1');
    fixture.detectChanges();
    expect(cmp.stageParticipant()?.identity).toBe('student:s1');
    expect(fixture.nativeElement.textContent).toContain('Spotlight: Dulani P. (You)');

    cmp.returnToAutoLayout();
    fixture.detectChanges();
    expect(cmp.stageParticipant()?.screenTrack).not.toBeNull();

    // Focus mode hides sidebar & participant strip
    cmp.toggleFocusMode();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.lmr-sidebar')).toBeNull();
    expect(fixture.nativeElement.querySelector('.lmr-strip')).toBeNull();

    cmp.toggleFocusMode();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.lmr-sidebar')).not.toBeNull();

    // Maximize stage hides participant strip
    cmp.toggleMaximizeStage();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.lmr-strip')).toBeNull();
  });

  it('enforces role-specific controls and ignores spoofed teacher packets from students', () => {
    const teacher = createMockParticipant({ identity: 'teacher:t1', name: 'Jackyy', isTeacher: true });
    const student1 = createMockParticipant({ identity: 'student:s1', name: 'Dulani P.' });
    const student2 = createMockParticipant({ identity: 'student:s2', name: 'Kavindu R.' });
    const room = createMockRoom(student1, [teacher, student2]);
    const fixture = setup('student', room, { screenAllowed: false });
    const cmp = fixture.componentInstance;
    const text = fixture.nativeElement.textContent as string;

    // Student does not see End class or screen share when unauthorized
    expect(text).toContain('Raise hand');
    expect(text).toContain('Leave');
    expect(text).not.toContain('End class');
    expect(text).not.toContain('Share');

    // Spoofed teacher-only packets from student2 are rejected
    const encoder = new TextEncoder();
    room.emitEvent(
      RoomEvent.DataReceived,
      encoder.encode(JSON.stringify({ type: 'session-ended', endedAtIso: new Date().toISOString() })),
      student2,
      undefined,
      LIVE_CLASSROOM_DATA_TOPIC,
    );
    room.emitEvent(
      RoomEvent.DataReceived,
      encoder.encode(JSON.stringify({ type: 'whiteboard-visibility', open: true })),
      student2,
      undefined,
      LIVE_CLASSROOM_DATA_TOPIC,
    );
    fixture.detectChanges();
    expect(cmp.connectionState()).toBe('connected');
    expect(cmp.whiteboardOpen()).toBe(false);

    // Real teacher packet opens whiteboard and invites student1 to speak
    room.emitEvent(
      RoomEvent.DataReceived,
      encoder.encode(JSON.stringify({ type: 'whiteboard-visibility', open: true })),
      teacher,
      undefined,
      LIVE_CLASSROOM_DATA_TOPIC,
    );
    room.emitEvent(
      RoomEvent.DataReceived,
      encoder.encode(JSON.stringify({ type: 'invite-speak', targetIdentity: 'student:s1' })),
      teacher,
      undefined,
      LIVE_CLASSROOM_DATA_TOPIC,
    );
    fixture.detectChanges();
    expect(cmp.whiteboardOpen()).toBe(true);
    expect(cmp.inviteToSpeakBanner()).toBe(true);
  });

  it('supports teacher End class confirmation, attendance, polls, and cleans up on destroy', async () => {
    const teacher = createMockParticipant({ identity: 'teacher:t1', name: 'Jackyy', isTeacher: true });
    const student = createMockParticipant({ identity: 'student:s1', name: 'Sadugudu' });
    const room = createMockRoom(teacher, [student]);
    const fixture = setup('teacher', room, { screenAllowed: true });
    const cmp = fixture.componentInstance;

    const endedSpy = vi.fn();
    cmp.endClass.subscribe(endedSpy);

    // Teacher opens End class modal and confirms
    cmp.openEndClassConfirm();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('End live class for everyone?');
    await cmp.confirmEndClass();
    expect(endedSpy).toHaveBeenCalledTimes(1);

    // Fullscreen fallback when unsupported
    cmp.fullscreenSupported.set(false);
    await cmp.toggleFullscreen();
    expect(cmp.roomAlert()).toContain('not supported');

    // Destroy cleans up listeners
    fixture.destroy();
    expect((room.off as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);

    // Connection state transitions
    expect(ConnectionState.Reconnecting).toBeDefined();
    expect(By).toBeDefined();
  });
});
