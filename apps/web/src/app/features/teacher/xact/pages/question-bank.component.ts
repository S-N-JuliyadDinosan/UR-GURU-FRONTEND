import { Component, computed, inject, output } from '@angular/core';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherQuestionBank } from '../../xact-question-bank.service';
import { BankFilter } from '../../xact-question-bank.model';
import { TeacherApplication } from '../../teacher-application.service';
import { renderEquation } from '@ur/integrations/math/math';

@Component({
  selector: 'ur-teacher-question-bank',
  imports: [TutorTextPipe],
  providers: [TeacherQuestionBank],
  templateUrl: './question-bank.component.html',
  styleUrl: './question-bank.component.css',
})
export class QuestionBankComponent {
  readonly preparePaper = output<TeacherQuestionBank>();
  readonly bank = inject(TeacherQuestionBank);
  readonly application = inject(TeacherApplication);
  readonly papers = computed(
    () => this.bank.context()?.papers.filter((p) => p.subject === this.bank.filter().subject) ?? [],
  );
  readonly years = computed(() =>
    [...new Set(this.papers().map((p) => String(p.year)))].sort().reverse(),
  );
  readonly media = computed(() => [
    ...new Set(
      this.papers()
        .filter((p) => !this.bank.filter().year || String(p.year) === this.bank.filter().year)
        .map((p) => p.medium),
    ),
  ]);
  readonly syllabuses = computed(() => [...new Set(this.papers().map((p) => p.syllabus))]);
  readonly topics = computed(
    () => this.bank.context()?.topics.filter((t) => t.subject === this.bank.filter().subject) ?? [],
  );
  readonly mediumLabel: Record<string, string> = { en: 'English', ta: 'Tamil', si: 'Sinhala' };
  readonly fields: { key: keyof BankFilter; label: string }[] = [
    { key: 'year', label: 'Paper year' },
    { key: 'medium', label: 'Question medium' },
    { key: 'syllabus', label: 'Syllabus' },
    { key: 'paper', label: 'Source paper' },
    { key: 'topic', label: 'Topic' },
    { key: 'difficulty', label: 'Difficulty' },
  ];
  readonly equation = computed(() =>
    this.bank.preview()?.equation ? renderEquation(this.bank.preview()!.equation!) : '',
  );
  paper(id: string) {
    return this.bank.context()?.papers.find((p) => p.id === id);
  }
  subjectLabel(id: string): string {
    return this.bank.context()?.subjects.find((s) => s.id === id)?.label ?? id;
  }
  topicLabel(id: string): string {
    return this.bank.context()?.topics.find((t) => t.id === id)?.label ?? id;
  }
  constructor() {
    this.application.refresh();
  }
  options(key: keyof BankFilter): { id: string; label: string }[] {
    switch (key) {
      case 'year':
        return this.years().map((id) => ({ id, label: id }));
      case 'medium':
        return this.media().map((id) => ({ id, label: this.mediumLabel[id] }));
      case 'syllabus':
        return this.syllabuses().map((id) => ({ id, label: id }));
      case 'paper':
        return this.papers()
          .filter(
            (p) =>
              (!this.bank.filter().year || String(p.year) === this.bank.filter().year) &&
              (!this.bank.filter().medium || p.medium === this.bank.filter().medium),
          )
          .map((p) => ({ id: p.id, label: p.label }));
      case 'topic':
        return this.topics();
      case 'difficulty':
        return this.bank.context()?.difficulties ?? [];
      default:
        return [];
    }
  }
}
