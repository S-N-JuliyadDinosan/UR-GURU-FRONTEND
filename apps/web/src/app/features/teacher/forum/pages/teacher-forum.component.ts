import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import {
  BIOLOGY_SUBJECT,
  COMBINED_MATHEMATICS_SUBJECT,
  type CurriculumSubjectOption,
} from '../../../student/shared/curriculum-fallback.data';
import {
  ForumSubjectLoadState,
  SubjectForumWorkspaceComponent,
} from '../../../shared/forum/subject-forum-workspace.component';
import type { TeacherApplicationApiDto } from '../../teacher-api.adapters';

interface TeacherApplicationSubjectDto {
  id: string;
  code: string;
  name: string;
}

@Component({
  selector: 'ur-teacher-forum',
  standalone: true,
  imports: [SubjectForumWorkspaceComponent],
  template: `
    <ur-subject-forum-workspace
      role="teacher"
      [subjects]="subjects()"
      [subjectState]="subjectState()"
      [subjectStateMessage]="subjectStateMessage()"
      setupRoute="/teacher/profile"
      setupActionLabel="Update teaching profile"
      [isPreviewMode]="isPreviewMode()"
      [initialSubjectId]="initialSubjectId()"
      (retrySubjects)="loadSubjects()"
    />
  `,
})
export class TeacherForumPageComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);

  readonly subjects = signal<CurriculumSubjectOption[]>([]);
  readonly subjectState = signal<ForumSubjectLoadState>('loading');
  readonly subjectStateMessage = signal('');
  readonly initialSubjectId = signal('');

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    const requestedSubject = this.route.snapshot.queryParamMap.get('subjectId')?.trim() ?? '';
    this.initialSubjectId.set(requestedSubject);

    if (this.isPreviewMode()) {
      this.subjects.set([BIOLOGY_SUBJECT, COMBINED_MATHEMATICS_SUBJECT]);
      this.subjectState.set('ready');
      return;
    }

    this.loadSubjects();
  }

  loadSubjects(): void {
    if (this.isPreviewMode()) return;

    this.subjectState.set('loading');
    this.subjectStateMessage.set('');

    this.api.get<TeacherApplicationApiDto>('/teachers/me/application').subscribe({
      next: (app) => {
        const streamCode = app?.streamCode?.trim().toUpperCase();
        const assignedIds = app?.subjectIds ?? [];
        const assignedNames = app?.subjectNames ?? [];

        if (streamCode === 'BIO' || streamCode === 'MATHS') {
          const q = new URLSearchParams({ streamCode });
          this.api.get<TeacherApplicationSubjectDto[]>(`/teachers/me/application/subjects?${q.toString()}`).subscribe({
            next: (catalog) => {
              const all: CurriculumSubjectOption[] = (catalog ?? []).map((item) => ({
                id: item.id,
                code: item.code,
                name: item.name,
                streamId: '',
                streamCode,
                streamName: streamCode === 'BIO' ? 'Biological Science (Bio)' : 'Physical Science (Maths)',
              }));
              const idSet = new Set(assignedIds);
              const matched = idSet.size > 0 ? all.filter((s) => idSet.has(s.id)) : all;
              const resolved = matched.length > 0 ? matched : all;
              this.applyResolvedSubjects(resolved);
            },
            error: (err) => {
              if (assignedIds.length > 0 && assignedIds.length === assignedNames.length) {
                this.applyResolvedSubjects(
                  assignedIds.map((id, idx) => ({
                    id,
                    code: '',
                    name: assignedNames[idx],
                    streamId: '',
                    streamCode,
                    streamName: streamCode === 'BIO' ? 'Biological Science (Bio)' : 'Physical Science (Maths)',
                  })),
                );
                return;
              }
              this.subjects.set([]);
              this.subjectState.set('error');
              this.subjectStateMessage.set(this.extractError(err, 'Unable to load teaching subjects.'));
            },
          });
          return;
        }

        if (assignedIds.length > 0 && assignedIds.length === assignedNames.length) {
          this.applyResolvedSubjects(
            assignedIds.map((id, idx) => ({
              id,
              code: '',
              name: assignedNames[idx],
              streamId: '',
              streamCode: streamCode || '',
              streamName: '',
            })),
          );
          return;
        }

        this.subjects.set([]);
        this.subjectState.set('missing-setup');
        this.subjectStateMessage.set(
          'Complete your teaching stream, subjects, and medium in your profile to open subject discussions.',
        );
      },
      error: (err) => {
        this.subjects.set([]);
        this.subjectState.set('error');
        this.subjectStateMessage.set(this.extractError(err, 'Unable to load teacher application profile.'));
      },
    });
  }

  private applyResolvedSubjects(resolved: CurriculumSubjectOption[]): void {
    this.subjects.set(resolved);
    if (resolved.length === 0) {
      this.subjectState.set('no-subjects');
      this.subjectStateMessage.set('No active curriculum subjects matched your teaching setup.');
    } else {
      this.subjectState.set('ready');
    }
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      return err.error?.detail || err.error?.message || fallback;
    }
    return fallback;
  }
}
