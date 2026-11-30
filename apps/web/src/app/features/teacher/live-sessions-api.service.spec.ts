import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { environment as devEnv } from '../../../environments/environment';
import { environment as prodEnv } from '../../../environments/environment.production';
import {
  JoinLiveSessionDto,
  LiveSessionsApiService,
  mapJoinDtoToGrant,
  mapPublishSources,
} from './live-sessions-api.service';
import { TeacherLiveApiAdapter } from './live-classroom-api.adapter';
import { liveGrant, providerUrl } from './live-classroom.model';

describe('LiveSessionsApiService & TeacherLiveApiAdapter', () => {
  it('maps backend JoinLiveSessionResponse into LiveGrant without altering token', () => {
    const dto: JoinLiveSessionDto = {
      providerName: 'LiveKit',
      url: 'wss://ur-guru-dev-we56t21i.livekit.cloud',
      token: 'eyJhbGciOiJIUzI1NiJ9.payload.sig',
      expiresAtUtc: '2030-01-01T10:10:00Z',
      roomName: 'session-123',
      sessionId: 'sess-1',
      role: 'teacher',
      participantIdentity: 'teacher-1',
      canPublishSources: ['camera', 'microphone', 'screen_share'],
    };

    const grant = mapJoinDtoToGrant(dto, 'owner-1', 'class-1', 'batch-1', 'v1');
    expect(grant.accessToken).toBe(dto.token);
    expect(grant.providerUrl).toBe(dto.url);
    expect(grant.roomName).toBe('session-123');
    expect(grant.publish).toEqual({ camera: true, microphone: true, screenShare: true });
    expect(providerUrl(grant.providerUrl, devEnv.livekitAllowedOrigins, false)).toBe(true);
    expect(providerUrl(grant.providerUrl, prodEnv.livekitAllowedOrigins, true)).toBe(true);
    expect(providerUrl('ws://localhost:7880', prodEnv.livekitAllowedOrigins, true)).toBe(false);

    const validated = liveGrant(
      grant,
      {
        ownerId: 'owner-1',
        sessionReference: 'sess-1',
        classReference: 'class-1',
        batchReference: 'batch-1',
        version: 'v1',
        title: 'Physics',
        classTitle: 'A/L Physics',
        batchTitle: '2026',
        statusLabel: 'Active',
        scheduledAt: '2030-01-01T10:00:00Z',
        duration: 60,
        timezone: 'Asia/Colombo',
        canJoin: true,
        canStart: false,
        canEnd: true,
        publish: { camera: true, microphone: true, screenShare: true },
      },
      Date.parse('2030-01-01T10:00:00Z'),
      {
        production: true,
        allowedOrigins: prodEnv.livekitAllowedOrigins,
        demoAllowedOrigins: [],
        demoEnabled: false,
      },
    );
    expect(validated?.accessToken).toBe(dto.token);
  });

  it('maps student publish sources without screen_share when disabled', () => {
    expect(mapPublishSources(['camera', 'microphone'])).toEqual({
      camera: true,
      microphone: true,
      screenShare: false,
    });
  });

  it('calls exact backend endpoints for scheduling, joining, moderating, attendance, and ending', () => {
    const apiSpy = {
      get: vi.fn().mockReturnValue(of({ items: [] })),
      post: vi.fn().mockReturnValue(of({})),
      patch: vi.fn().mockReturnValue(of({})),
      put: vi.fn().mockReturnValue(of({})),
    };
    const sessionSpy = {
      current: vi.fn().mockReturnValue({ role: 'teacher', accessToken: 'tok', identity: { id: 'u1', email: 't@ur.lk' } }),
    };

    TestBed.configureTestingModule({
      providers: [
        LiveSessionsApiService,
        TeacherLiveApiAdapter,
        { provide: ApiClient, useValue: apiSpy },
        { provide: SessionService, useValue: sessionSpy },
      ],
    });

    const service = TestBed.inject(LiveSessionsApiService);
    const adapter = TestBed.inject(TeacherLiveApiAdapter);

    service.scheduleSession('b1', {
      title: 'Live',
      description: null,
      scheduledStartAtUtc: '2030-01-01T10:00:00Z',
      scheduledEndAtUtc: '2030-01-01T11:00:00Z',
    });
    expect(apiSpy.post).toHaveBeenCalledWith('/teacher/batches/b1/sessions', expect.anything());

    service.listBatchSessions('b1');
    expect(apiSpy.get).toHaveBeenCalledWith('/batches/b1/sessions?page=1&pageSize=50');

    service.updateSession('s1', { title: 'Updated' });
    expect(apiSpy.patch).toHaveBeenCalledWith('/teacher/sessions/s1', { title: 'Updated' });

    service.cancelSession('s1', 'Holiday');
    expect(apiSpy.post).toHaveBeenCalledWith('/teacher/sessions/s1/cancel', { reason: 'Holiday' });

    service.joinSession('s1');
    expect(apiSpy.post).toHaveBeenCalledWith('/sessions/s1/join', {});

    service.getSessionAttendance('s1');
    expect(apiSpy.get).toHaveBeenCalledWith('/teacher/sessions/s1/attendance?page=1&pageSize=50');

    service.setParticipantScreenShare('s1', 'stu1', true);
    expect(apiSpy.put).toHaveBeenCalledWith('/teacher/sessions/s1/participants/stu1/screen-share', {
      canScreenShare: true,
    });

    service.muteParticipant('s1', 'stu1', { source: 'microphone' });
    expect(apiSpy.post).toHaveBeenCalledWith('/teacher/sessions/s1/participants/stu1/mute', {
      muted: true,
      source: 'microphone',
    });

    service.removeParticipant('s1', 'stu1', 'Disruptive');
    expect(apiSpy.post).toHaveBeenCalledWith('/teacher/sessions/s1/participants/stu1/remove', {
      reason: 'Disruptive',
    });

    adapter.endSession('s1', 'v1');
    expect(apiSpy.post).toHaveBeenCalledWith('/teacher/sessions/s1/end', {});
  });
});
