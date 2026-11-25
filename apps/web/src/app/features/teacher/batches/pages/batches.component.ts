import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Batch, TeacherWorkspace } from '../../workspace';
@Component({
  selector: 'ur-teacher-batches',
  imports: [RouterLink, FormsModule],
  templateUrl: './batches.component.html',
  styleUrl: '../../workspace.css',
})
export class BatchesPageComponent {
  protected readonly workspace = inject(TeacherWorkspace);
  protected editing?: Batch;
  protected empty(): Batch { return { name:'', subject:'', date:'', time:'', capacity:20 }; }
  protected draft = this.empty();
  protected edit(batch: Batch): void { this.editing = batch; this.draft = { ...batch }; }
  protected reset(): void { this.editing = undefined; this.draft = this.empty(); }
  protected save(): void {
    const next = { ...this.draft, name: this.draft.name.trim() };
    this.workspace.batches.update(rows => this.editing ? rows.map(row => row === this.editing ? next : row) : [...rows, next]);
    this.reset();
  }
}
