import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { LiveGrant } from './live-classroom.model';

export interface LiveSessionDto {
  id: string;
  batchId: string;
  title: string;
  description: string;
  scheduledStartAtUtc: string;
  scheduledEndAtUtc: string;
  status: 'Scheduled' | 'Active' | 'Completed' | 'Cancelled' | string;
  actualStartAtUtc?: string | null;
  actualEndAtUtc?: string | null;
  cancelledAtUtc?: string | null;
  cancellationReason?: string | null;
  canJoinNow: boolean;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface JoinLiveSessionDto {
  providerName: string;
  url: string;
  token: string;
  expiresAtUtc: string;
  roomName: string;
  sessionId: string;
  role: string;
  participantIdentity: string;
  canPublishSources: string[];
}

export interface ScheduleLiveSessionDto {
  title: string;
  description?: string | null;
  scheduledStartAtUtc: string;
  scheduledEndAtUtc: string;
}

export interface UpdateLiveSessionDto {
  title?: string | null;
  description?: string | null;
  scheduledStartAtUtc?: string | null;
  scheduledEndAtUtc?: string | null;
  reason?: string | null;
}

export interface LiveAttendanceIntervalDto {
  id: string;
  joinedAtUtc: string;
  leftAtUtc?: string | null;
  durationSeconds: number;
  closedReason?: string | null;
  isReconciled: boolean;
}

export interface StudentLiveAttendanceSummaryDto {
  studentId: string;
  studentName: string;
  totalAttendedSeconds: number;
  intervals: LiveAttendanceIntervalDto[];
}

export interface LiveSessionParticipantStateDto {
  sessionId: string;
  studentId: string;
  canScreenShare: boolean;
  isRemoved: boolean;
  updatedAtUtc: string;
}

export interface PagedResultDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface TeacherClassSummaryDto {
  id: string;
  title: string;
  status: string;
}

export interface ClassBatchSummaryDto {
  id: string;
  batchName: string;
  status: string;
}

export interface StudentEnrollmentDto {
  id: string;
  class: { id: string; title: string };
  batch: { id: string; batchName: string };
  status: string;
  isAccessActive: boolean;
}

export function mapPublishSources(sources: readonly string[] | undefined): {
  camera: boolean;
  microphone: boolean;
  screenShare: boolean;
} {
  const normalized = new Set((sources ?? []).map((s) => s.toLowerCase()));
  return {
    camera: normalized.has('camera'),
    microphone: normalized.has('microphone'),
    screenShare: normalized.has('screen_share') || normalized.has('screenshare'),
  };
}

export function mapJoinDtoToGrant(
  dto: JoinLiveSessionDto,
  ownerId: string,
  classReference: string,
  batchReference: string,
  contextVersion: string,
): LiveGrant {
  return {
    ownerId,
    sessionReference: dto.sessionId,
    classReference,
    batchReference,
    contextVersion,
    providerUrl: dto.url,
    accessToken: dto.token,
    expiresAt: Date.parse(dto.expiresAtUtc),
    roomName: dto.roomName,
    participantIdentity: dto.participantIdentity,
    publish: mapPublishSources(dto.canPublishSources),
    labels: [
      {
        identity: dto.participantIdentity,
        displayName: dto.participantIdentity,
        roleLabel: dto.role || null,
      },
    ],
  };
}

@Injectable({ providedIn: 'root' })
export class LiveSessionsApiService {
  private readonly api = inject(ApiClient);

  listTeacherClasses(): Observable<PagedResultDto<TeacherClassSummaryDto>> {
    return this.api.get<PagedResultDto<TeacherClassSummaryDto>>('/teacher/classes?page=1&pageSize=50');
  }

  listClassBatches(classId: string): Observable<ClassBatchSummaryDto[]> {
    return this.api.get<ClassBatchSummaryDto[]>(`/teacher/classes/${classId}/batches`);
  }

  listStudentEnrollments(): Observable<PagedResultDto<StudentEnrollmentDto>> {
    return this.api.get<PagedResultDto<StudentEnrollmentDto>>('/students/me/enrollments?page=1&pageSize=50');
  }

  listBatchSessions(batchId: string, status?: string): Observable<PagedResultDto<LiveSessionDto>> {
    const query = new URLSearchParams({ page: '1', pageSize: '50' });
    if (status) query.set('status', status);
    return this.api.get<PagedResultDto<LiveSessionDto>>(`/batches/${batchId}/sessions?${query.toString()}`);
  }

  scheduleSession(batchId: string, payload: ScheduleLiveSessionDto): Observable<LiveSessionDto> {
    return this.api.post<LiveSessionDto>(`/teacher/batches/${batchId}/sessions`, payload);
  }

  updateSession(sessionId: string, payload: UpdateLiveSessionDto): Observable<LiveSessionDto> {
    return this.api.patch<LiveSessionDto>(`/teacher/sessions/${sessionId}`, payload);
  }

  cancelSession(sessionId: string, reason: string): Observable<LiveSessionDto> {
    return this.api.post<LiveSessionDto>(`/teacher/sessions/${sessionId}/cancel`, { reason });
  }

  joinSession(sessionId: string): Observable<JoinLiveSessionDto> {
    return this.api.post<JoinLiveSessionDto>(`/sessions/${sessionId}/join`, {});
  }

  endSession(sessionId: string): Observable<LiveSessionDto> {
    return this.api.post<LiveSessionDto>(`/teacher/sessions/${sessionId}/end`, {});
  }

  getSessionAttendance(sessionId: string): Observable<PagedResultDto<StudentLiveAttendanceSummaryDto>> {
    return this.api.get<PagedResultDto<StudentLiveAttendanceSummaryDto>>(
      `/teacher/sessions/${sessionId}/attendance?page=1&pageSize=50`,
    );
  }

  setParticipantScreenShare(
    sessionId: string,
    studentId: string,
    canScreenShare: boolean,
  ): Observable<LiveSessionParticipantStateDto> {
    return this.api.put<LiveSessionParticipantStateDto>(
      `/teacher/sessions/${sessionId}/participants/${studentId}/screen-share`,
      { canScreenShare },
    );
  }

  muteParticipant(
    sessionId: string,
    studentId: string,
    body: { trackSid?: string | null; source?: string | null; muted?: boolean },
  ): Observable<void> {
    return this.api.post<void>(`/teacher/sessions/${sessionId}/participants/${studentId}/mute`, {
      muted: true,
      ...body,
    });
  }

  removeParticipant(
    sessionId: string,
    studentId: string,
    reason?: string,
  ): Observable<LiveSessionParticipantStateDto> {
    return this.api.post<LiveSessionParticipantStateDto>(
      `/teacher/sessions/${sessionId}/participants/${studentId}/remove`,
      { reason: reason || 'Removed by teacher' },
    );
  }
}
