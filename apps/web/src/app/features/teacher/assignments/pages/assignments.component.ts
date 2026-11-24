import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { teachingStreams } from '../../teaching-streams';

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
const sample: Assessment = {
  id: 'sample-algebra', title: 'Algebra – Unit 01 Quiz', subject: 'Grade 12 Combined Mathematics',
  due: '2026-11-09', marks: 20, instructions: 'Show your working.', question: 'Solve 2x + 4 = 10.',
};
const examples: Assessment[] = [sample, {
  id: 'sample-trigonometry', title: 'Trigonometry Practice', subject: 'Grade 13 Combined Mathematics',
  due: '2026-11-12', marks: 100, instructions: 'Show each step.', question: 'Sketch one period of the sine function.',
}];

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
  protected readonly subjects = [12, 13].flatMap(grade =>
    [...new Set(teachingStreams.flatMap(stream => stream.subjects))].map(subject => 'Grade ' + grade + ' ' + subject));
  protected readonly assessments = signal<Assessment[]>(examples);
  protected readonly selected = computed(() => this.assessments().find(a => a.id === this.params().get('id')));
  protected readonly message = signal('');
  protected readonly publishedId = sample.id;
  protected readonly sampleResults = [
    { student: 'Kavitha S.', score: '18 / 20', status: 'Graded' },
    { student: 'Nimal P.', score: '—', status: 'Pending' },
  ];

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
      this.assessments.set([...saved, ...examples]);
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
    if (!isAssessment(draft) || !this.subjects.includes(draft.subject)) {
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
    this.message.set('Assessment draft saved in this browser.');
    void this.router.navigate(['/teacher/assignments']);
  }
}
