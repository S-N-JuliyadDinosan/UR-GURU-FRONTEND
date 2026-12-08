import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { environment } from '../../../../../environments/environment';
import {
  ClassSessionItem,
  DevPreviewScenario,
  EnrolledClassDetail,
  EnrolledClassSummary,
} from '../models/student-classes.model';

declare const ngDevMode: boolean;

interface BackendScheduleDto {
  dayOfWeek: number | string;
  startTime: string;
  endTime: string;
  timeZoneId?: string;
}

interface BackendEnrollmentItem {
  id: string;
  status: string;
  enrolledAtUtc: string;
  accessStartsAtUtc?: string | null;
  accessEndsAtUtc?: string | null;
  isAccessActive: boolean;
  class: {
    id: string;
    title: string;
    description?: string | null;
    grade: number;
    medium: string;
    subjectName?: string;
    subject?: { name?: string };
    streamName?: string;
    syllabusVersion?: string;
  };
  batch: {
    id: string;
    batchName: string;
    status: string;
    capacity: number;
    startsOn?: string | null;
    endsOn?: string | null;
    schedules?: BackendScheduleDto[];
  };
  teacher: {
    id: string;
    name: string;
    headline?: string | null;
  };
}

interface BackendLiveSessionItem {
  id: string;
  batchId: string;
  title: string;
  description?: string | null;
  scheduledStartAtUtc: string;
  scheduledEndAtUtc: string;
  status: string;
  canJoinNow: boolean;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

@Injectable({ providedIn: 'root' })
export class StudentClassesService {
  private readonly settings = inject(APP_SETTINGS);
  private readonly api = inject(ApiClient, { optional: true });
  private readonly session = inject(SessionService, { optional: true });

  get isPreviewMode(): boolean {
    return (
      Boolean(ngDevMode) &&
      !environment.production &&
      !this.settings.production &&
      this.settings.previewEnabled &&
      (Boolean(this.session?.previewRole?.()) || !this.session?.current()?.accessToken)
    );
  }

  private async loadFixtures() {
    if (!ngDevMode) {
      throw new Error(
        'Class data is unavailable until the approved backend API is connected.',
      );
    }
    return import('../data/student-classes.fixtures');
  }

  private mapScheduleSummary(schedules?: BackendScheduleDto[]): string {
    if (!schedules?.length) return 'Schedule TBA';
    return schedules
      .map((s) => {
        const day = typeof s.dayOfWeek === 'number' ? DAY_NAMES[s.dayOfWeek] : s.dayOfWeek;
        return `${day ?? 'Day'} ${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`;
      })
      .join(', ');
  }

  private mapSessionItem(
    s: BackendLiveSessionItem,
    e: BackendEnrollmentItem,
  ): ClassSessionItem {
    const start = new Date(s.scheduledStartAtUtc);
    const end = new Date(s.scheduledEndAtUtc);
    const durationMin = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60000));
    const lowerStatus = (s.status || '').toLowerCase();
    return {
      sessionId: s.id,
      classId: e.class.id,
      classTitle: e.class.title,
      subject: e.class.subjectName ?? e.class.subject?.name ?? 'Subject',
      medium: e.class.medium,
      teacherName: e.teacher.name,
      topic: s.title,
      dateIso: s.scheduledStartAtUtc.slice(0, 10),
      displayDate: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      startTime: start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      endTime: end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      durationLabel: `${durationMin} min`,
      timezone: 'Asia/Colombo',
      status: lowerStatus === 'completed' ? 'completed' : lowerStatus === 'active' ? 'upcoming' : 'scheduled',
      statusLabel: s.status,
      joinWindowNote: s.canJoinNow ? 'Join window is open now' : 'Opens 15 minutes before start',
    };
  }

  private mapEnrollmentSummary(
    e: BackendEnrollmentItem,
    nextSession: ClassSessionItem | null,
  ): EnrolledClassSummary {
    const gradeNum = e.class.grade === 13 ? 13 : 12;
    const medium = e.class.medium === 'Tamil' || e.class.medium === 'Sinhala' ? e.class.medium : 'English';
    const status = e.status?.toLowerCase();
    const upcoming = (status === 'active' || status === 'pending') &&
      e.batch.status?.toLowerCase() !== 'cancelled' &&
      Date.parse(e.accessStartsAtUtc ?? '') > Date.now();
    const enrollmentStatus = e.isAccessActive ? 'active' : upcoming ? 'upcoming' : 'past';
    return {
      classId: e.class.id,
      batchId: e.batch.id,
      title: e.class.title,
      subject: e.class.subjectName ?? e.class.subject?.name ?? 'Subject',
      stream: e.class.streamName ?? 'A/L Stream',
      grade: gradeNum === 13 ? 'Grade 13' : 'Grade 12',
      medium,
      syllabusVersion: e.class.syllabusVersion ?? 'Current Syllabus',
      teacherName: e.teacher.name,
      teacherCredential: e.teacher.headline ?? 'Verified Tutor',
      enrollmentStatus,
      accessStatus: e.isAccessActive ? 'active' : upcoming ? 'upcoming' : 'expired',
      accessStatusLabel: e.isAccessActive ? 'Active' : upcoming ? 'Upcoming access' : e.status || 'Expired',
      accessNote: e.isAccessActive ? 'Enrollment active' : e.batch.batchName,
      scheduleSummary: this.mapScheduleSummary(e.batch.schedules),
      timezone: [...new Set(e.batch.schedules?.flatMap(s => s.timeZoneId ? [s.timeZoneId] : []))].join(', ') || 'Asia/Colombo',
      batchWindow: e.batch.startsOn && e.batch.endsOn ? `${e.batch.startsOn} – ${e.batch.endsOn}` : e.batch.batchName,
      capacityLabel: `Max ${e.batch.capacity} students`,
      nextSession,
      joinStatusText: e.isAccessActive ? 'Open the classroom to view sessions for this batch.' : 'Join unavailable until active.',
    };
  }

  private async loadLiveEnrollments(): Promise<BackendEnrollmentItem[]> {
    const api = this.api;
    if (!api) throw new Error('Class enrollments API client is unavailable.');

    const enrollments: BackendEnrollmentItem[] = [];
    for (let page = 1, totalPages = 1; page <= totalPages; page++) {
      const response = await firstValueFrom(
        api.get<{ items: BackendEnrollmentItem[]; totalPages?: number }>(
          `/students/me/enrollments?page=${page}&pageSize=50`,
        ).pipe(timeout(10000)),
      );
      totalPages = response?.totalPages ?? 1;
      enrollments.push(...(response?.items ?? []));
    }
    return enrollments;
  }

  async getEnrollments(
    scenario: DevPreviewScenario = 'default',
  ): Promise<readonly EnrolledClassSummary[]> {
    if (!this.isPreviewMode) {
      return (await this.loadLiveEnrollments()).map(e => this.mapEnrollmentSummary(e, null));
    }

    if (scenario === 'error') {
      throw new Error('Could not load your enrolled classes in preview mode.');
    }

    if (scenario === 'empty') {
      return [];
    }

    const { DEV_ENROLLED_CLASSES } = await this.loadFixtures();
    return DEV_ENROLLED_CLASSES.map(({ announcements: _a, upcomingSessions: _u, syllabusFocus: _s, ...summary }) => summary);
  }

  async getClassDetail(
    classId: string,
    scenario: DevPreviewScenario = 'default',
    batchId?: string | null,
  ): Promise<EnrolledClassDetail | null> {
    if (!this.isPreviewMode) {
      if (!this.api) {
        throw new Error('Class details API client is unavailable.');
      }
      const match = (await this.loadLiveEnrollments()).find(
        e => e.class.id === classId && (!batchId || e.batch.id === batchId),
      );
      if (!match) return null;
      let upcomingSessions: ClassSessionItem[] = [];
      try {
        const sessionsRes = await firstValueFrom(
          this.api.get<{ items: BackendLiveSessionItem[] }>(`/batches/${encodeURIComponent(match.batch.id)}/sessions?page=1&pageSize=20`),
        );
        upcomingSessions = (sessionsRes?.items ?? [])
          .filter((s) => s.status?.toLowerCase() !== 'cancelled')
          .map((s) => this.mapSessionItem(s, match));
      } catch {
        upcomingSessions = [];
      }
      const summary = this.mapEnrollmentSummary(match, upcomingSessions[0] ?? null);
      return {
        ...summary,
        syllabusFocus: match.class.description || 'Follow weekly scheduled live lessons and materials.',
        announcements: [],
        upcomingSessions,
      };
    }

    if (scenario === 'error') {
      throw new Error('Could not load class details in preview mode.');
    }

    if (scenario === 'empty') {
      return null;
    }

    const { DEV_ENROLLED_CLASSES } = await this.loadFixtures();
    return DEV_ENROLLED_CLASSES.find(item => item.classId === classId && (!batchId || item.batchId === batchId)) ?? null;
  }

  async getUpcomingSessions(
    scenario: DevPreviewScenario = 'default',
  ): Promise<readonly ClassSessionItem[]> {
    if (!this.isPreviewMode) {
      if (!this.api) {
        throw new Error('Upcoming class sessions API client is unavailable.');
      }
      const allSessions: ClassSessionItem[] = [];
      for (const e of await this.loadLiveEnrollments()) {
        try {
          const sessionsRes = await firstValueFrom(
            this.api.get<{ items: BackendLiveSessionItem[] }>(`/batches/${encodeURIComponent(e.batch.id)}/sessions?page=1&pageSize=20`),
          );
          for (const s of sessionsRes?.items ?? []) {
            if (s.status?.toLowerCase() !== 'cancelled') {
              allSessions.push(this.mapSessionItem(s, e));
            }
          }
        } catch {
          // Ignore individual batch session fetch errors
        }
      }
      return allSessions.sort((a, b) => a.dateIso.localeCompare(b.dateIso));
    }

    if (scenario === 'error') {
      throw new Error('Could not load the class calendar in preview mode.');
    }

    if (scenario === 'empty') {
      return [];
    }

    const { DEV_UPCOMING_SESSIONS } = await this.loadFixtures();
    return DEV_UPCOMING_SESSIONS;
  }
}
