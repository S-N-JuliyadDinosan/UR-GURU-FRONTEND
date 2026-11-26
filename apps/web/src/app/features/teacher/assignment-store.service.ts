import { Injectable, computed, inject } from '@angular/core';
import { TutorSessionState } from './session-state.service';
import { TutorDraftService } from './tutor-draft.service';

export interface TutorAssignment {
  id: string;
  title: string;
  subject: string;
  due: string;
  marks: number;
  instructions: string;
  question: string;
}
export interface LocalSubmission {
  id: string;
  assignmentId: string;
  learner: string;
  answer: string;
  assetId?: string;
  marks: number | null;
  feedback: string;
  received: string;
}

@Injectable({ providedIn: 'root' })
export class AssignmentStore {
  private readonly state = inject(TutorSessionState);
  private readonly tutor = inject(TutorDraftService);
  readonly subjects = computed(() =>
    this.tutor
      .preferences()
      .grades.flatMap((grade) => this.tutor.subjects().map((subject) => grade + ' ' + subject)),
  );
  readonly drafts = this.state.field<TutorAssignment[]>('assignments', []);
  readonly submissions = this.state.field<LocalSubmission[]>('assignment-submissions', []);
  readonly visible = computed(() =>
    this.drafts().filter((row) => this.subjects().includes(row.subject)),
  );
  readonly pending = computed(
    () =>
      this.submissions().filter(
        (row) =>
          this.visible().some((assignment) => assignment.id === row.assignmentId) &&
          row.marks === null,
      ).length,
  );
  grade(id: string, marks: number, feedback: string): boolean {
    const submission = this.submissions().find((row) => row.id === id);
    const assignment = this.visible().find((row) => row.id === submission?.assignmentId);
    if (
      !assignment ||
      !Number.isFinite(marks) ||
      marks < 0 ||
      marks > assignment.marks ||
      !feedback.trim()
    )
      return false;
    this.submissions.update((rows) =>
      rows.map((row) => (row.id === id ? { ...row, marks, feedback: feedback.trim() } : row)),
    );
    return true;
  }
}
