import { Component, DestroyRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import {
  BIO_STREAM_ID,
  BIOLOGY_SUBJECT,
  COMBINED_MATHEMATICS_SUBJECT,
  FALLBACK_CURRICULUM_STREAMS,
  MATHS_STREAM_ID,
} from '../../shared/curriculum-fallback.data';
import {
  ForumSubjectLoadState,
  type ForumSubjectOption,
  SubjectForumWorkspaceComponent,
} from '../../../shared/forum/subject-forum-workspace.component';
import {
  CommunityForumService,
  type ForumFilterStreamDto,
  type ForumPostDto,
} from '../../../shared/forum/community-forum.service';

@Component({
  selector: 'ur-student-forum',
  standalone: true,
  imports: [SubjectForumWorkspaceComponent],
  template: `
    <ur-subject-forum-workspace
      #workspace
      role="student"
      [enableStreamFilter]="true"
      [streams]="streams()"
      [subjects]="subjects()"
      [subjectState]="subjectState()"
      [subjectStateMessage]="subjectStateMessage()"
      setupRoute="/student/subjects"
      setupActionLabel="Complete academic setup"
      [isPreviewMode]="isPreviewMode()"
      [initialStreamId]="initialStreamId()"
      [initialSubjectId]="initialSubjectId()"
      (retrySubjects)="loadFilters()"
      (filterChange)="onFilterChange($event)"
    />
  `,
})
export class ForumPageComponent implements OnInit {
  private readonly forumService = inject(CommunityForumService);
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly workspace = viewChild<SubjectForumWorkspaceComponent>('workspace');

  readonly streams = signal<ForumFilterStreamDto[]>([]);
  readonly subjects = signal<ForumSubjectOption[]>([]);
  readonly subjectState = signal<ForumSubjectLoadState>('loading');
  readonly subjectStateMessage = signal('');
  readonly initialStreamId = signal('');
  readonly initialSubjectId = signal('');

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  // Convenience proxies for existing test ergonomics
  posts() {
    return this.workspace()?.posts() ?? [];
  }
  comments() {
    return this.workspace()?.comments() ?? [];
  }
  set newPostTitle(v: string) {
    const ws = this.workspace();
    if (ws) ws.newPostTitle = v;
  }
  set newPostContent(v: string) {
    const ws = this.workspace();
    if (ws) ws.newPostContent = v;
  }
  set newCommentContent(v: string) {
    const ws = this.workspace();
    if (ws) ws.newCommentContent = v;
  }
  createPost(): void {
    this.workspace()?.createPost();
  }
  selectPost(post: ForumPostDto): void {
    this.workspace()?.selectPost(post);
  }
  addComment(): void {
    this.workspace()?.addComment();
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.initialStreamId.set(params.get('streamId')?.trim() ?? '');
      this.initialSubjectId.set(params.get('subjectId')?.trim() ?? '');
    });

    if (this.isPreviewMode()) {
      this.streams.set(
        FALLBACK_CURRICULUM_STREAMS.slice(0, 2).map((s, idx) => ({
          id: s.id,
          code: idx === 0 ? 'BIO' : 'MATHS',
          name: s.name,
        })),
      );
      this.subjects.set([
        { ...BIOLOGY_SUBJECT, code: 'BIO', streamIds: [BIO_STREAM_ID] },
        { ...COMBINED_MATHEMATICS_SUBJECT, code: 'CMATH', streamIds: [MATHS_STREAM_ID] },
      ]);
      this.subjectState.set('ready');
      return;
    }

    this.loadFilters();
  }

  onFilterChange(filter: { streamId: string; subjectId: string }): void {
    const currentStream = this.route.snapshot.queryParamMap.get('streamId')?.trim() ?? '';
    const currentSubject = this.route.snapshot.queryParamMap.get('subjectId')?.trim() ?? '';
    if (currentStream === filter.streamId && currentSubject === filter.subjectId) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        streamId: filter.streamId || null,
        subjectId: filter.subjectId || null,
      },
      queryParamsHandling: 'merge',
    });
  }

  loadFilters(): void {
    if (this.isPreviewMode()) return;

    this.subjectState.set('loading');
    this.subjectStateMessage.set('');

    this.forumService.getFilterOptions().subscribe({
      next: (res) => {
        const streams = res?.streams ?? [];
        const subjects = (res?.subjects ?? []).map((s) => ({
          id: s.id,
          code: s.code,
          name: s.name,
          streamIds: s.streamIds ?? [],
        }));
        this.streams.set(streams);
        this.subjects.set(subjects);
        if (subjects.length === 0) {
          this.subjectState.set('no-subjects');
          this.subjectStateMessage.set('No active curriculum subjects are available for the forum.');
        } else {
          this.subjectState.set('ready');
        }
      },
      error: (err) => {
        this.streams.set([]);
        this.subjects.set([]);
        this.subjectState.set('error');
        this.subjectStateMessage.set(this.extractError(err, 'Unable to load forum filter options.'));
      },
    });
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      return err.error?.detail || err.error?.message || fallback;
    }
    return fallback;
  }
}
