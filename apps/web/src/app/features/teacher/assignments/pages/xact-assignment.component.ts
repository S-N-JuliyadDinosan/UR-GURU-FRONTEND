import { Component, inject } from '@angular/core';
import { TeacherAssignments } from '../../xact-assignment.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { paperKey, scopeKey } from '../../xact-assignment.model';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
@Component({
  selector: 'ur-teacher-xact-assignments',
  imports: [TutorTextPipe],
  providers: [TeacherAssignments],
  templateUrl: './xact-assignment.component.html',
  styleUrl: './xact-assignment.component.css',
})
export class XactAssignmentComponent {
  readonly flow = inject(TeacherAssignments);
  readonly paperKey = paperKey;
  readonly scopeKey = scopeKey;
  readonly mediumLabel: Record<string, string> = { en: 'English', ta: 'Tamil', si: 'Sinhala' };
  private readonly language = inject(LanguagePreference);
  format(value: string | null): string {
    if (!value) return '';
    return new Intl.DateTimeFormat(
      this.language.current() === 'ta'
        ? 'ta-LK'
        : this.language.current() === 'si'
          ? 'si-LK'
          : 'en-LK',
      { timeZone: 'Asia/Colombo', dateStyle: 'medium', timeStyle: 'short' },
    ).format(new Date(value));
  }
  readonly resultFields = ['score', 'maximum', 'correct', 'incorrect', 'unanswered'] as const;
  readonly metricFields = [
    'assigned',
    'submitted',
    'inProgress',
    'notStarted',
    'released',
    'average',
    'sampleSize',
  ] as const;
  readonly labels: Record<string, string> = {
    score: 'Score',
    maximum: 'Maximum score',
    correct: 'Correct count',
    incorrect: 'Incorrect count',
    unanswered: 'Unanswered count',
    assigned: 'Assigned recipients',
    submitted: 'Submitted recipients',
    inProgress: 'In-progress recipients',
    notStarted: 'Not-started recipients',
    released: 'Released results',
    average: 'Authoritative average',
    sampleSize: 'Sample size',
  };
}
