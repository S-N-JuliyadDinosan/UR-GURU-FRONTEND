import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Paper, questions, TeacherWorkspace } from '../../workspace';
import { QuestionBankComponent } from './question-bank.component';
@Component({
  selector: 'ur-teacher-xact',
  imports: [TutorTextPipe, RouterLink, FormsModule, QuestionBankComponent],
  templateUrl: './xact.component.html',
  styleUrl: '../../workspace.css',
})
export class XactPageComponent {
  protected readonly workspace = inject(TeacherWorkspace);
  protected readonly bank = questions;
  protected subject = '';
  protected title = '';
  protected selected: string[] = [];
  protected editing?: Paper;
  protected error = '';
  protected toggle(q: string, checked: boolean): void {
    this.selected = checked ? [...this.selected, q] : this.selected.filter((v) => v !== q);
    this.error = '';
  }
  protected edit(p: Paper): void {
    this.editing = p;
    this.title = p.title;
    this.subject = p.subject;
    this.selected = [...p.questions];
    this.error = '';
  }
  protected reset(): void {
    this.editing = undefined;
    this.title = '';
    this.subject = '';
    this.selected = [];
    this.error = '';
  }
  protected save(): void {
    if (!this.workspace.subjects.includes(this.subject)) {
      this.error = 'Choose a registered teaching subject.';
      return;
    }
    if (!this.selected.length) {
      this.error = 'Select at least one question.';
      return;
    }
    const paper = {
      title: this.title.trim(),
      subject: this.subject,
      questions: [...this.selected],
      version: (this.editing?.version ?? 0) + 1,
    };
    this.workspace.papers.update((rows) =>
      this.editing ? rows.map((p) => (p === this.editing ? paper : p)) : [...rows, paper],
    );
    this.reset();
  }
}
