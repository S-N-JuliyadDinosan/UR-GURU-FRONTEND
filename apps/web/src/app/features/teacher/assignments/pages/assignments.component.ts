import { TutorTextPipe } from '../../tutor-text.pipe';
import { AssignmentStore } from '../../assignment-store.service';
import { SessionAssets } from '../../session-assets.service';
import { DocumentPreviewComponent } from '../../document-preview.component';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { XactAssignmentComponent } from './xact-assignment.component';

interface Assessment {
  id: string;
  title: string;
  subject: string;
  due: string;
  marks: number;
  instructions: string;
  question: string;
}

function isAssessment(value: unknown): value is Assessment {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    ['id', 'title', 'subject', 'due', 'instructions', 'question'].every(
      (key) => typeof row[key] === 'string' && row[key].trim().length > 0,
    ) &&
    typeof row['marks'] === 'number' &&
    Number.isSafeInteger(row['marks']) &&
    row['marks'] > 0
  );
}

@Component({
  selector: 'ur-teacher-assignments',
  imports: [TutorTextPipe, RouterLink, DocumentPreviewComponent, XactAssignmentComponent],
  templateUrl: './assignments.component.html',
  styleUrl: './assignments.component.css',
})
export class AssignmentsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly preview = inject(SessionService).previewRole;
  private readonly session = inject(SessionService);
  protected readonly privateDraftAccess = computed(
    () =>
      this.preview() === 'teacher' ||
      (!!this.session.current?.()?.identity && this.session.hasRole(['teacher'])),
  );
  protected readonly page = computed(() => this.params().get('step'));
  protected readonly store = inject(AssignmentStore);
  private readonly files = inject(SessionAssets);
  protected readonly subjects = this.store.subjects;
  protected readonly assignments = this.store.visible;
  protected readonly submissions = computed(() =>
    this.store.submissions().filter((row) => row.assignmentId === this.selected()?.id),
  );
  protected busy = false;
  protected readonly selected = computed(() =>
    this.assignments().find((a) => a.id === this.params().get('id')),
  );
  protected readonly message = signal('');

  protected save(event: SubmitEvent): void {
    event.preventDefault();
    if (!this.privateDraftAccess()) return;
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    const draft = {
      id: crypto.randomUUID(),
      title: field('title'),
      subject: field('subject'),
      due: field('due'),
      marks: Number(field('marks')),
      instructions: field('instructions'),
      question: field('question'),
    };
    if (!isAssessment(draft) || !this.subjects().includes(draft.subject)) {
      this.message.set('Complete all fields and enter a positive whole number for total marks.');
      return;
    }
    this.store.drafts.update((rows) => [draft, ...rows]);
    this.message.set('Assignment draft saved in this browser.');
    void this.router.navigate(['/teacher/assignments']);
  }

  protected count(id: string): number {
    return this.store.submissions().filter((row) => row.assignmentId === id).length;
  }
  protected async addSubmission(event: SubmitEvent, picker: HTMLInputElement): Promise<void> {
    event.preventDefault();
    const assignment = this.selected();
    if (!assignment || this.preview() !== 'teacher') return;
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const learner = String(data.get('learner') ?? '').trim();
    const answer = String(data.get('answer') ?? '').trim();
    const file = picker.files?.[0];
    if (!learner || (!answer && !file)) {
      this.message.set('Enter a learner name and an answer or a supporting file.');
      return;
    }
    if (
      file &&
      (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
        file.size > 5 * 1024 * 1024)
    ) {
      this.message.set('Choose a PDF, JPG or PNG up to 5 MB.');
      return;
    }
    this.busy = true;
    try {
      const asset = file ? await this.files.save(file) : undefined;
      this.store.submissions.update((rows) => [
        ...rows,
        {
          id: crypto.randomUUID(),
          assignmentId: assignment.id,
          learner,
          answer,
          assetId: asset?.id,
          marks: null,
          feedback: '',
          received: new Date().toISOString().slice(0, 10),
        },
      ]);
      form.reset();
      this.message.set('Submission added for local review. Nothing was sent to a server.');
    } catch {
      this.message.set(this.files.error());
    } finally {
      this.busy = false;
    }
  }
  protected grade(event: SubmitEvent, id: string): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const raw = String(data.get('marks') ?? '');
    if (!raw.trim() || !this.store.grade(id, Number(raw), String(data.get('feedback') ?? ''))) {
      this.message.set('Enter marks within the assignment total and add feedback.');
      return;
    }
    this.message.set('Marks and feedback saved locally.');
  }
  protected exportResults(): void {
    const cell = (value: unknown) =>
      '"' +
      String(value ?? '')
        .replace(/^([=+@-])/, "'$1")
        .replaceAll('"', '""') +
      '"';
    const rows = [
      ['Learner', 'Marks', 'Total', 'Feedback'],
      ...this.submissions().map((row) => [
        row.learner,
        row.marks ?? '',
        this.selected()?.marks,
        row.feedback,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map((row) => row.map(cell).join(',')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'assignment-results.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
