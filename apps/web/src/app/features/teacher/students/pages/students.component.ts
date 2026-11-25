import { TutorDraftService } from '../../tutor-draft.service';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';

@Component({
  selector: 'ur-teacher-students',
  imports: [RouterLink],
  templateUrl: './students.component.html',
  styleUrl: './students.component.css',
})
export class StudentsComponent {
  protected readonly previewRole = inject(SessionService).previewRole;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  protected readonly search = signal('');
  protected readonly subject = signal('');
  protected readonly sampleStudents = [
    { id: '1', name: 'Kavitha S.', grade: 12, subject: 'Combined Mathematics', progress: 82, attendance: 94 },
    { id: '2', name: 'Nimal P.', grade: 13, subject: 'Combined Mathematics', progress: 75, attendance: 89 },
    { id: '3', name: 'Tharushi R.', grade: 12, subject: 'Combined Mathematics', progress: 91, attendance: 98 },
    { id: '4', name: 'Arun S.', grade: 12, subject: 'Combined Mathematics', progress: 67, attendance: 80 },
  ];
  protected readonly subjects = inject(TutorDraftService).subjects;
  private readonly enrolledStudents = computed(() =>
    this.sampleStudents.filter(student => this.subjects().includes(student.subject)));
  protected readonly selected = computed(() =>
    this.enrolledStudents().find(student => student.id === this.params().get('student')));
  protected readonly filtered = computed(() => this.enrolledStudents().filter(student =>
    student.name.toLowerCase().includes(this.search().trim().toLowerCase()) &&
    (!this.subject() || student.subject === this.subject())));
}
