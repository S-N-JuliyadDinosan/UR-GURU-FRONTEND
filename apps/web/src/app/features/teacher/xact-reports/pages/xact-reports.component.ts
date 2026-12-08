import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, Injector, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { TeacherWorkspace } from '../../workspace';

interface TeacherPaperSummary {
  paperId: string;
  title: string;
  status: string;
  questionCount?: number;
}

interface AssignmentStudentResult {
  studentId: string;
  studentName?: string;
  attemptStatus: string;
  score?: number | null;
}

@Component({
  selector: 'ur-teacher-xact-reports',
  imports: [TutorTextPipe, RouterLink, FormsModule],
  templateUrl: './xact-reports.component.html',
  styleUrl: '../../workspace.css',
})
export class XactReportsPageComponent {
  protected readonly workspace = inject(TeacherWorkspace);
  private readonly injector = inject(Injector);
  private readonly session = inject(SessionService);
  private get api(): ApiClient | null {
    return this.injector.get(ApiClient, null, { optional: true });
  }
  protected readonly live = computed(
    () => !this.session.previewRole?.() && Boolean(this.session.current?.()?.accessToken),
  );
  protected selection = '';
  protected assignmentId = '';
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly serverPapers = signal<TeacherPaperSummary[]>([]);
  protected readonly results = signal<AssignmentStudentResult[] | null>(null);

  constructor() {
    if (this.live() && this.api) {
      queueMicrotask(() => this.loadPapers());
    }
  }

  protected loadPapers(): void {
    if (!this.api) return;
    this.loading.set(true);
    this.error.set('');
    this.api.get<{ items?: TeacherPaperSummary[] }>('/xact/teacher/papers').subscribe({
      next: (res) => {
        this.loading.set(false);
        this.serverPapers.set(res?.items ?? []);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Could not load XACT papers.');
      },
    });
  }

  protected loadAssignmentResults(): void {
    const id = this.assignmentId.trim();
    if (!this.api || !id) return;
    this.results.set(null);
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
      this.error.set('Enter a valid assignment ID.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.api
      .get<{ students: AssignmentStudentResult[] }>(
        `/xact/teacher/assignments/${encodeURIComponent(id)}/results`,
      )
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          this.results.set(res.students);
        },
        error: (err) => {
          this.loading.set(false);
          this.results.set(null);
          this.error.set(err?.error?.detail || 'Could not load assignment results.');
        },
      });
  }
}
