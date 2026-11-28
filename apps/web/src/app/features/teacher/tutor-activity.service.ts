import { Injectable, computed, inject } from '@angular/core';
import { TutorSessionState } from './session-state.service';
import { TutorDraftService } from './tutor-draft.service';
import { TeacherClasses } from './class-management.service';
import { TeacherClock } from './teacher-clock.service';
import { validLocalDate } from './teacher-account.model';

export interface TutorStudent {
  id: string;
  name: string;
  grade: number;
  subject: string;
  attendance: number;
  progress: number;
}
export interface TutorTransaction {
  date: string;
  reference: string;
  subject: string;
  grade: string;
  gross: number;
  status: string;
}
@Injectable({ providedIn: 'root' })
export class TutorActivity {
  private readonly clock = inject(TeacherClock);
  private readonly state = inject(TutorSessionState);
  private readonly tutor = inject(TutorDraftService);
  readonly classes = inject(TeacherClasses);
  readonly students = this.state.field<TutorStudent[]>('students', []);
  readonly transactions = this.state.field<TutorTransaction[]>('transactions', []);
  readonly enrolled = computed(() =>
    this.students().filter(
      (row) =>
        this.tutor.subjects().includes(row.subject) &&
        this.tutor.preferences().grades.includes('Grade ' + row.grade),
    ),
  );
  readonly payments = computed(() =>
    this.transactions().filter(
      (row) =>
        this.tutor.subjects().includes(row.subject) &&
        this.tutor.preferences().grades.includes(row.grade),
    ),
  );
  readonly gross = computed(() => this.payments().reduce((total, row) => total + row.gross, 0));
  // Existing local preview calculation only. Real dashboard finance never consumes these values.
  readonly commissionPercent = 15;
  readonly commission = computed(() => (this.gross() * this.commissionPercent) / 100);
  readonly pendingPayout = computed(() =>
    this.payments()
      .filter((row) => row.status === 'Pending')
      .reduce((total, row) => total + row.gross * 0.85, 0),
  );
  readonly schedule = computed(() =>
    this.classes
      .batches()
      .flatMap((batch) => {
        const parent = this.classes.offerings().find((row) => row.localId === batch.parentId);
        if (
          !parent ||
          !this.tutor.subjects().includes(parent.subject) ||
          !this.tutor.preferences().grades.includes(parent.grade)
        )
          return [];
        return [
          {
            id: batch.schedule.localId,
            batchId: batch.localId,
            classId: parent.localId,
            classTitle: parent.title,
            title: batch.name,
            subject: parent.subject,
            date: batch.schedule.date,
            time: batch.schedule.time,
            minutes: batch.schedule.duration,
            timezone: batch.schedule.timezone,
            students: null,
            status: 'Draft',
          },
        ];
      })
      .filter((row) => validLocalDate(row.date, row.time))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
  );
  readonly today = computed(() => {
    // Private-draft calendar only. Drafts have no authoritative timezone or publication status.
    const parts = new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Colombo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(this.clock.now());
    const part = (type: string) => parts.find((p) => p.type === type)?.value;
    const day = `${part('year')}-${part('month')}-${part('day')}`;
    return this.schedule().filter((row) => row.date === day);
  });
}
