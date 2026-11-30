import { Component, computed, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherRoster } from '../../roster.service';
@Component({
  selector: 'ur-teacher-students',
  providers: [TeacherRoster],
  imports: [TutorTextPipe, RouterLink, FormsModule],
  templateUrl: './students.component.html',
  styleUrls: ['../../workspace.css', './students.component.css'],
})
export class StudentsComponent {
  readonly roster = inject(TeacherRoster);
  readonly classes = this.roster.classes;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  private readonly router = inject(Router);
  search = '';
  status = '';
  readonly localClass = computed(() =>
    this.classes.offerings().find((c) => c.localId === this.roster.classId()),
  );
  readonly localBatch = computed(() =>
    this.classes
      .batches()
      .find(
        (b) => b.parentId === this.localClass()?.localId && b.localId === this.roster.batchId(),
      ),
  );
  readonly localBatches = computed(() =>
    this.classes.batches().filter((b) => b.parentId === this.localClass()?.localId),
  );
  constructor() {
    effect(() => {
      const params = this.params();
      this.roster.select(params.get('classId') ?? '', params.get('batchId') ?? '');
      this.search = '';
      this.status = '';
    });
    this.classes.refresh();
  }
  select(classId: string, batchId = ''): void {
    void this.router.navigate(['/teacher/students'], {
      queryParams: { classId: classId || null, batchId: batchId || null },
    });
  }
  statuses(): string[] {
    return [...new Set(this.roster.snapshot()?.students.map((s) => s.enrollmentLabel) ?? [])];
  }
  filtered() {
    return (this.roster.snapshot()?.students ?? []).filter(
      (s) =>
        s.displayName.toLocaleLowerCase().includes(this.search.trim().toLocaleLowerCase()) &&
        (!this.status || s.enrollmentLabel === this.status),
    );
  }
}
