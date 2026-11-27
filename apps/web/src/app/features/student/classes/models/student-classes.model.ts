export type EnrollmentStatus = 'active' | 'upcoming' | 'past';

export type AccessStatus = 'active' | 'upcoming' | 'expired';

export type SessionStatus = 'scheduled' | 'upcoming' | 'rescheduled' | 'completed';

export type DevPreviewScenario = 'default' | 'loading' | 'empty' | 'error';

export interface ClassSessionItem {
  readonly sessionId: string;
  readonly classId: string;
  readonly classTitle: string;
  readonly subject: string;
  readonly medium: string;
  readonly teacherName: string;
  readonly topic: string;
  readonly dateIso: string;
  readonly displayDate: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly durationLabel: string;
  readonly timezone: string;
  readonly status: SessionStatus;
  readonly statusLabel: string;
  readonly joinWindowNote: string;
}

export interface EnrolledClassSummary {
  readonly classId: string;
  readonly batchId: string;
  readonly title: string;
  readonly subject: string;
  readonly stream: string;
  readonly grade: 'Grade 12' | 'Grade 13';
  readonly medium: 'English' | 'Tamil' | 'Sinhala';
  readonly syllabusVersion: string;
  readonly teacherName: string;
  readonly teacherCredential: string;
  readonly enrollmentStatus: EnrollmentStatus;
  readonly accessStatus: AccessStatus;
  readonly accessStatusLabel: string;
  readonly accessNote: string;
  readonly scheduleSummary: string;
  readonly timezone: string;
  readonly batchWindow: string;
  readonly capacityLabel: string;
  readonly nextSession: ClassSessionItem | null;
  readonly joinStatusText: string;
}

export interface EnrolledClassDetail extends EnrolledClassSummary {
  readonly syllabusFocus: string;
  readonly announcements: readonly string[];
  readonly upcomingSessions: readonly ClassSessionItem[];
}
