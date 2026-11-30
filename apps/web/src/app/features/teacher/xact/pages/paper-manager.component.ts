import { Component, computed, inject } from '@angular/core';
import { TeacherPapers } from '../../xact-paper.service';
import { QuestionBankComponent } from './question-bank.component';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { renderEquation } from '@ur/integrations/math/math';
@Component({
  selector: 'ur-teacher-paper-manager',
  imports: [QuestionBankComponent, TutorTextPipe],
  providers: [TeacherPapers],
  templateUrl: './paper-manager.component.html',
  styleUrl: './paper-manager.component.css',
})
export class PaperManagerComponent {
  readonly papers = inject(TeacherPapers);
  readonly subjects = computed(() => [
    ...new Set(this.papers.configurations().map((c) => c.subject)),
  ]);
  readonly media = computed(() => [
    ...new Set(
      this.papers
        .configurations()
        .filter((c) => c.subject === this.papers.editor()?.subject)
        .map((c) => c.medium),
    ),
  ]);
  readonly syllabuses = computed(() => [
    ...new Set(
      this.papers
        .configurations()
        .filter(
          (c) =>
            c.subject === this.papers.editor()?.subject &&
            c.medium === this.papers.editor()?.medium,
        )
        .map((c) => c.syllabus),
    ),
  ]);
  readonly mediumLabel: Record<string, string> = { en: 'English', ta: 'Tamil', si: 'Sinhala' };
  equation(value: string) {
    return renderEquation(value);
  }
}
