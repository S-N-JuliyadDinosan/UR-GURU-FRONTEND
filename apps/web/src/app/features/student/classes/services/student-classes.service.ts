import { Injectable, inject } from '@angular/core';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { environment } from '../../../../../environments/environment';
import {
  ClassSessionItem,
  DevPreviewScenario,
  EnrolledClassDetail,
  EnrolledClassSummary,
} from '../models/student-classes.model';

declare const ngDevMode: boolean;

@Injectable({ providedIn: 'root' })
export class StudentClassesService {
  private readonly settings = inject(APP_SETTINGS);

  get isPreviewMode(): boolean {
    return (
      Boolean(ngDevMode) &&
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
  ): Promise<EnrolledClassDetail | null> {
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
}
