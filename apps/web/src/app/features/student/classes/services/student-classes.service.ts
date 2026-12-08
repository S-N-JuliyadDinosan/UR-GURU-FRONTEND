import { Injectable, Injector, inject } from '@angular/core';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
  ClassSessionItem,
  DevPreviewScenario,
  EnrolledClassDetail,
  EnrolledClassSummary,
} from '../models/student-classes.model';

declare const ngDevMode: boolean;

interface StudentEnrollmentPage {
  items: StudentEnrollment[];
  totalPages: number;
}

interface StudentEnrollment {
  status: string;
  accessStartsAtUtc: string;
  isAccessActive: boolean;
  class: { id: string; title: string; grade: 12 | 13; medium: EnrolledClassSummary['medium'] };
  batch: {
    id: string;
    batchName: string;
    status: string;
    capacity: number;
    startsOn: string;
    endsOn: string;
    schedules: { dayOfWeek: string; startTime: string; endTime: string; timeZoneId: string }[];
  };
  teacher: { name: string; headline: string };
}

@Injectable({ providedIn: 'root' })
export class StudentClassesService {
  private readonly settings = inject(APP_SETTINGS);
  private readonly session = inject(SessionService);
  private readonly injector = inject(Injector);

  private get hasLiveStudent(): boolean {
    const session = this.session.current();
    return !this.session.previewRole() && session?.role === 'student' && Boolean(session.accessToken?.trim());
  }

  get isPreviewMode(): boolean {
    return (
      Boolean(ngDevMode) &&
      !this.hasLiveStudent &&
      !environment.production &&
      !this.settings.production &&
      this.settings.previewEnabled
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

  async getEnrollments(
    scenario: DevPreviewScenario = 'default',
  ): Promise<readonly EnrolledClassSummary[]> {
    if (this.hasLiveStudent) {
      const api = this.injector.get(ApiClient);
      const enrollments: EnrolledClassSummary[] = [];
      for (let page = 1, totalPages = 1; page <= totalPages; page++) {
        const response = await firstValueFrom(api.get<StudentEnrollmentPage>(
          `/students/me/enrollments?page=${page}&pageSize=50`,
        ).pipe(timeout(10000)));
        totalPages = response.totalPages;
        enrollments.push(...response.items.map(enrollment => this.mapEnrollment(enrollment)));
      }
      return enrollments;
    }
    if (!this.isPreviewMode) {
      throw new Error(
        'Class enrollments are unavailable until the approved backend API is connected.',
      );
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
    if (this.hasLiveStudent) {
      const enrollment = (await this.getEnrollments()).find(item => item.classId === classId && (!batchId || item.batchId === batchId));
      return enrollment ? { ...enrollment, syllabusFocus: '', announcements: [], upcomingSessions: [] } : null;
    }
    if (!this.isPreviewMode) {
      throw new Error(
        'Class details are unavailable until the approved backend API is connected.',
      );
    }

    if (scenario === 'error') {
      throw new Error('Could not load class details in preview mode.');
    }

    if (scenario === 'empty') {
      return null;
    }

    const { DEV_ENROLLED_CLASSES } = await this.loadFixtures();
    return DEV_ENROLLED_CLASSES.find((item) => item.classId === classId) ?? null;
  }

  async getUpcomingSessions(
    scenario: DevPreviewScenario = 'default',
  ): Promise<readonly ClassSessionItem[]> {
    if (!this.isPreviewMode) {
      throw new Error(
        'Upcoming class sessions are unavailable until the approved backend API is connected.',
      );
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

  private mapEnrollment(enrollment: StudentEnrollment): EnrolledClassSummary {
    const { class: offering, batch, teacher, status, isAccessActive } = enrollment;
    const upcoming = (status === 'Active' || status === 'Pending') && batch.status !== 'Cancelled' &&
      Date.parse(enrollment.accessStartsAtUtc) > Date.now();
    const enrollmentStatus = isAccessActive ? 'active' : upcoming ? 'upcoming' : 'past';
    return {
      classId: offering.id, batchId: batch.id, title: offering.title,
      subject: '', stream: '', grade: offering.grade === 13 ? 'Grade 13' : 'Grade 12', medium: offering.medium,
      syllabusVersion: '', teacherName: teacher.name, teacherCredential: teacher.headline,
      enrollmentStatus, accessStatus: isAccessActive ? 'active' : upcoming ? 'upcoming' : 'expired',
      accessStatusLabel: isAccessActive ? 'Access active' : upcoming ? 'Upcoming access' : status,
      accessNote: batch.batchName,
      scheduleSummary: batch.schedules.map(schedule =>
        `${schedule.dayOfWeek} ${schedule.startTime.slice(0, 5)}–${schedule.endTime.slice(0, 5)}`,
      ).join(' · ') || 'Schedule unavailable',
      timezone: [...new Set(batch.schedules.map(schedule => schedule.timeZoneId))].join(', '),
      batchWindow: `${batch.startsOn} – ${batch.endsOn}`, capacityLabel: String(batch.capacity),
      nextSession: null, joinStatusText: '',
    };
  }
}
