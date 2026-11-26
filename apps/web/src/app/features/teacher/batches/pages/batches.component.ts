import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Batch, TeacherWorkspace } from '../../workspace';
@Component({
  selector: 'ur-teacher-batches',
  imports: [TutorTextPipe, RouterLink, FormsModule],
  templateUrl: './batches.component.html',
  styleUrl: '../../workspace.css',
})
export class BatchesPageComponent {
  protected readonly workspace = inject(TeacherWorkspace);
  protected editing?: Batch;
  capacityError = '';
  protected empty(): Batch {
    return { name: '', subject: '', date: '', time: '', capacity: 20 };
  }
  protected draft = this.empty();

  validateCapacity(value: unknown = this.draft.capacity): boolean {
    const num = Number(value);
    if (!Number.isInteger(num) || num < 1 || num > 20) {
      this.capacityError = 'Batch capacity must be a whole number between 1 and 20 students.';
      return false;
    }
    this.capacityError = '';
    return true;
  }

  protected edit(batch: Batch): void {
    this.editing = batch;
    this.draft = { ...batch };
    this.capacityError = '';
  }

  protected reset(): void {
    this.editing = undefined;
    this.draft = this.empty();
    this.capacityError = '';
  }

  protected save(): void {
    if (!this.workspace.subjects.includes(this.draft.subject)) {
      this.capacityError = 'Choose a registered teaching subject.';
      return;
    }
    if (!this.validateCapacity(this.draft.capacity)) {
      return;
    }
    const next = {
      ...this.draft,
      name: this.draft.name.trim(),
      capacity: Number(this.draft.capacity),
    };
    this.workspace.batches.update((rows) =>
      this.editing ? rows.map((row) => (row === this.editing ? next : row)) : [...rows, next],
    );
    this.reset();
  }
}
