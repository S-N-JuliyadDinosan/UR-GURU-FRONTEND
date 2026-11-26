import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { TutorDraftService } from '../../tutor-draft.service';

interface Assessment {
  id: string;
  title: string;
  subject: string;
  due: string;
  marks: number;
  instructions: string;
  question: string;
}

const storagePrefix = 'ur-guru.teacher-preview.assessment.';
function isAssessment(value: unknown): value is Assessment {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return ['id', 'title', 'subject', 'due', 'instructions', 'question'].every(key =>
    typeof row[key] === 'string' && row[key].trim().length > 0) &&
    typeof row['marks'] === 'number' && Number.isSafeInteger(row['marks']) && row['marks'] > 0;
}

@Component({
  selector: 'ur-teacher-assignments',
  imports: [RouterLink],
  templateUrl: './assignments.component.html',
  styleUrl: './assignments.component.css',
})
export class AssignmentsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly preview = inject(SessionService).previewRole;
  protected readonly page = computed(() => this.params().get('step'));
  private readonly tutor = inject(TutorDraftService);
  protected readonly subjects = computed(() => this.tutor.preferences().grades.length
    ? this.tutor.preferences().grades.flatMap(grade => this.tutor.subjects().map(subject => grade + ' ' + subject))
    : this.tutor.subjects());
  private readonly assessments = signal<Assessment[]>([]);
  protected readonly assignments = computed(() => this.assessments().filter(item => this.subjects().includes(item.subject)));
  protected readonly selected = computed(() => this.assignments().find(a => a.id === this.params().get('id')));
  protected readonly message = signal('');

  constructor() {
    if (this.preview() !== 'teacher') return;
    try {
      const saved: Assessment[] = [];
      for (const key of Object.keys(localStorage).filter(key => key.startsWith(storagePrefix))) {
        try {
          const row: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
          if (isAssessment(row) && key === storagePrefix + row.id) saved.push(row);
        } catch { /* Ignore unreadable drafts without affecting the other records. */ }
      }
      this.assessments.set(saved.filter(row => !row.id.startsWith('sample-')));
    } catch {
      this.message.set('Browser storage is unavailable.');
    }
  }

  protected save(event: SubmitEvent): void {
    event.preventDefault();
    if (this.preview() !== 'teacher') return;
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    const draft = { id: crypto.randomUUID(), title: field('title'), subject: field('subject'),
      due: field('due'), marks: Number(field('marks')), instructions: field('instructions'), question: field('question') };
    if (!isAssessment(draft) || !this.subjects().includes(draft.subject)) {
      this.message.set('Complete all fields and enter a positive whole number for total marks.');
      return;
    }
    try {
      localStorage.setItem(storagePrefix + draft.id, JSON.stringify(draft));
    } catch {
      this.message.set('Draft could not be saved. Check available browser storage and try again.');
      return;
    }
    this.assessments.update(rows => [draft, ...rows]);
    this.message.set('Assignment draft saved in this browser.');
    void this.router.navigate(['/teacher/assignments']);
  }
}
