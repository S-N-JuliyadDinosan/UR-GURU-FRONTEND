import { Injectable, computed, inject } from '@angular/core';
import { TutorSessionState } from './session-state.service';
import { TutorDraftService } from './tutor-draft.service';
import type { Batch } from './workspace';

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
  private readonly state = inject(TutorSessionState);
  private readonly tutor = inject(TutorDraftService);
  private readonly batches = this.state.field<Batch[]>('batches', []);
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
  readonly commissionPercent = 15;
  readonly commission = computed(() => (this.gross() * this.commissionPercent) / 100);
  readonly pendingPayout = computed(() =>
    this.payments()
      .filter((row) => row.status === 'Pending')
      .reduce((total, row) => total + row.gross * 0.85, 0),
  );
  readonly schedule = computed(() => {
    const draft = this.tutor.subjectDraft();
    const classes =
      draft &&
      this.tutor.subjects().includes(draft.subject) &&
      this.tutor.preferences().grades.includes(draft.grade)
        ? [
            {
              title: draft.title,
              subject: draft.subject,
              date: draft.date,
              time: draft.time,
              minutes: draft.duration,
              students: 0,
              status: 'Draft',
            },
          ]
        : [];
    return [
      ...classes,
      ...this.batches()
        .filter((row) => this.tutor.subjects().includes(row.subject))
        .map((row) => ({
          title: row.name,
          subject: row.subject,
          date: row.date,
          time: row.time,
          minutes: 60,
          students: 0,
          status: 'Draft',
        })),
    ].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  });
  readonly today = computed(() => {
    const now = new Date();
    const day = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    return this.schedule().filter((row) => row.date === day);
  });
}
