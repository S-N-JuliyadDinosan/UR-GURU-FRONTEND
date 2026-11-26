import { TutorTextPipe } from '../../tutor-text.pipe';
import { TutorActivity } from '../../tutor-activity.service';
import { TutorDraftService } from '../../tutor-draft.service';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-students',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './students.component.html',
  styleUrl: './students.component.css',
})
export class StudentsComponent {
  protected readonly previewRole = inject(SessionService).previewRole;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly search = signal('');
  protected readonly subject = signal('');

  protected readonly subjects = inject(TutorDraftService).subjects;
  private readonly enrolledStudents = inject(TutorActivity).enrolled;
  protected readonly selected = computed(() =>
    this.enrolledStudents().find((student) => student.id === this.params().get('student')),
  );
  protected readonly filtered = computed(() =>
    this.enrolledStudents().filter(
      (student) =>
        student.name.toLowerCase().includes(this.search().trim().toLowerCase()) &&
        (!this.subject() || student.subject === this.subject()),
    ),
  );
}
