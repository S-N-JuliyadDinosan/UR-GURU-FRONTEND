import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, forkJoin, merge, of, switchMap } from 'rxjs';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';
import { SessionService } from '@ur/core/auth/session.service';
import { UserMe } from '@ur/models/session';
import {
  BIO_STREAM_ID,
  FALLBACK_CURRICULUM_STREAMS,
  getFallbackSubjectsForStream,
} from '../../shared/curriculum-fallback.data';

interface StreamItem {
  id: string;
  name: string;
}

interface SubjectItem {
  id: string;
  name: string;
}

@Component({
  selector: 'ur-student-onboarding',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <main class="onboarding-page">
      <div class="onboarding-container">
        <a class="back-link" routerLink="/student/dashboard">‹ Back</a>

        <header class="intro-section">
          <h1 class="page-title">Tell us about your studies</h1>
          <p class="page-subtitle">Your interests will help us recommend courses and classes in the future.</p>
        </header>

        <form [formGroup]="setupForm" (ngSubmit)="onSave()" class="setup-form">
          <section class="form-section" aria-labelledby="grade-heading">
            <h2 id="grade-heading" class="section-heading">Current grade <span class="req" aria-hidden="true">*</span></h2>
            <div class="pill-group" role="radiogroup" aria-labelledby="grade-heading">
              <button
                type="button"
                class="pill-btn"
                [class.selected]="setupForm.get('grade')?.value === 12"
                [attr.aria-checked]="setupForm.get('grade')?.value === 12"
                role="radio"
                (click)="setGrade(12)">
                Grade 12 (Year 1)
              </button>
              <button
                type="button"
                class="pill-btn"
                [class.selected]="setupForm.get('grade')?.value === 13"
                [attr.aria-checked]="setupForm.get('grade')?.value === 13"
                role="radio"
                (click)="setGrade(13)">
                Grade 13 (Exam Year)
              </button>
            </div>
          </section>

          <section class="form-section" aria-labelledby="medium-heading">
            <h2 id="medium-heading" class="section-heading">Learning medium <span class="req" aria-hidden="true">*</span></h2>
            <div class="pill-group" role="radiogroup" aria-labelledby="medium-heading">
              <button
                type="button"
                class="pill-btn"
                [class.selected]="setupForm.get('medium')?.value === 'Tamil'"
                [attr.aria-checked]="setupForm.get('medium')?.value === 'Tamil'"
                role="radio"
                (click)="setMedium('Tamil')">
                Tamil
              </button>
              <button
                type="button"
                class="pill-btn"
                [class.selected]="setupForm.get('medium')?.value === 'Sinhala'"
                [attr.aria-checked]="setupForm.get('medium')?.value === 'Sinhala'"
                role="radio"
                (click)="setMedium('Sinhala')">
                Sinhala
              </button>
              <button
                type="button"
                class="pill-btn"
                [class.selected]="setupForm.get('medium')?.value === 'English'"
                [attr.aria-checked]="setupForm.get('medium')?.value === 'English'"
                role="radio"
                (click)="setMedium('English')">
                English
              </button>
            </div>
          </section>

          <section class="form-section" aria-labelledby="stream-heading">
            <h2 id="stream-heading" class="section-heading">A/L stream <span class="req" aria-hidden="true">*</span></h2>
            @if (loadingSetup) {
              <p class="empty-text" role="status">Loading your academic profile and streams…</p>
            } @else if (setupError) {
              <div class="state-box error-box" role="alert">
                <span>{{ setupError }}</span>
                <button type="button" class="pill-btn retry-btn" (click)="loadSetup()">Retry</button>
              </div>
            } @else if (!streams.length) {
              <p class="empty-text" role="status">No academic streams are available.</p>
            }
            <div class="pill-group" role="radiogroup" aria-labelledby="stream-heading">
              @for (s of streams; track s.id) {
                <button
                  type="button"
                  class="pill-btn"
                  [class.selected]="setupForm.get('streamId')?.value === s.id"
                  [attr.aria-checked]="setupForm.get('streamId')?.value === s.id"
                  role="radio"
                  (click)="setStream(s.id)">
                  {{ s.name }}
                </button>
              }
            </div>
          </section>

          <section class="focus-card" aria-labelledby="focus-heading">
            <div class="focus-header">
              <div class="focus-title-row">
                <div class="bookmark-box" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
                    <path d="M5 3.5h14v18l-7-5-7 5v-18Z"/>
                  </svg>
                </div>
                <div class="focus-copy">
                  <div class="focus-heading-line">
                    <h2 id="focus-heading" class="focus-heading">Focus subjects</h2>
                    <span class="optional-tag">(optional)</span>
                  </div>
                  <p class="focus-subtitle">Choose the subjects you want to focus on.</p>
                </div>
              </div>
              @if (!loadingSubjects && !subjectsError && eligibleSubjects.length > 0) {
                <span class="selection-counter" role="status" aria-live="polite">
                  {{ selectedSubjectIds.length }} of {{ eligibleSubjects.length }} selected
                </span>
              }
            </div>

            <div class="focus-body">
              @if (loadingSetup || loadingSubjects) {
                <div class="skeleton-row" role="status" aria-label="Loading eligible subjects">
                  <span class="skeleton-pill"></span>
                  <span class="skeleton-pill"></span>
                  <span class="skeleton-pill"></span>
                </div>
              } @else if (subjectsError) {
                <div class="state-box error-box" role="alert">
                  <span>{{ subjectsError }}</span>
                  <button type="button" class="pill-btn retry-btn" (click)="retrySubjects()">Retry</button>
                </div>
              } @else if (!setupError && !setupForm.controls.streamId.value) {
                <p class="empty-text">Choose an A/L stream to see its subjects.</p>
              } @else if (!setupError && eligibleSubjects.length === 0) {
                <p class="empty-text" role="status">No eligible subjects are available for this selection.</p>
              } @else if (eligibleSubjects.length) {
                <div class="pill-group" role="group" aria-labelledby="focus-heading">
                  @for (subj of eligibleSubjects; track subj.id) {
                    <button
                      type="button"
                      class="pill-btn"
                      [class.selected]="isSubjectSelected(subj.id)"
                      [attr.aria-pressed]="isSubjectSelected(subj.id)"
                      (click)="toggleSubject(subj.id)">
                      {{ subj.name }}
                    </button>
                  }
                </div>
              }
            </div>
          </section>

          <div class="curriculum-banner">Curriculum: Sri Lankan national syllabus</div>

          @if (feedbackMessage) {
            <div class="state-box" [ngClass]="isError ? 'error-box' : 'success-box'" role="alert">
              {{ feedbackMessage }}
            </div>
          }

          <button
            type="submit"
            class="save-btn"
            [disabled]="!canSave">
            {{ isSaving ? 'Saving...' : 'Save and continue →' }}
          </button>
        </form>
      </div>
    </main>
  `,
  styles: [`
    :host { display: block; }
    .onboarding-page {
      --onboarding-art-wash: #f5fafd6b;
      min-height: calc(100dvh - 68px);
      background-color: #eff7fc;
      background-image:
        linear-gradient(var(--onboarding-art-wash), var(--onboarding-art-wash)),
        url('/assets/subject-selection/subject-selection-background.png'),
        linear-gradient(180deg, #f5fafd, #eff7fc);
      background-repeat: no-repeat;
      background-attachment: fixed, fixed, scroll;
      background-position: center, right bottom, center;
      background-size: cover, auto 100dvh, cover;
      padding: 28px clamp(20px, 5vw, 80px) 56px;
      box-sizing: border-box;
    }
    .onboarding-container {
      max-width: 680px;
      margin: 0 auto;
    }
    @media (min-width: 1120px) {
      .onboarding-container { width: 57%; margin-inline: 0 auto; }
    }
    @media (max-width: 760px) {
      .onboarding-page {
        --onboarding-art-wash: #f5fafdb8;
        min-height: calc(100dvh - 64px);
        background-position: center, right bottom calc(68px + env(safe-area-inset-bottom)), center;
        background-size: cover, auto 65dvh, cover;
      }
    }
    .back-link {
      display: inline-block;
      margin-bottom: 16px;
      color: #1954B7;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }
    .back-link:hover { text-decoration: underline; }
    .intro-section { margin-bottom: 32px; }
    .page-title {
      font-size: clamp(26px, 4vw, 33px);
      font-weight: 800;
      color: #0C1B43;
      line-height: 1.2;
      margin: 0 0 12px;
      letter-spacing: -0.5px;
    }
    .page-title::after {
      content: '';
      display: block;
      width: min(220px, 60%);
      height: 2px;
      margin-top: 10px;
      background: linear-gradient(90deg, #c58a28, transparent);
    }
    .page-subtitle {
      font-size: 16px;
      font-weight: 400;
      color: #526B91;
      line-height: 1.6;
      margin: 0;
    }
    .setup-form { display: flex; flex-direction: column; gap: 28px; }
    .form-section { display: flex; flex-direction: column; gap: 14px; }
    .section-heading {
      font-size: 20px;
      font-weight: 800;
      color: #0C1B43;
      margin: 0;
    }
    .req { color: #dc2626; font-weight: 700; }
    .pill-group { display: flex; flex-wrap: wrap; gap: 10px 12px; }
    .pill-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 46px;
      padding: 10px 18px;
      border-radius: 999px;
      background: #EAF4FC;
      border: 1px solid #C5DEFF;
      color: #1954B7;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .pill-btn:hover { background: #DCECFD; }
    .pill-btn:focus-visible { outline: 3px solid #84BBFA; outline-offset: 2px; }
    .pill-btn.selected {
      background: #1644FF;
      border-color: #1644FF;
      color: #FFFFFF;
      font-weight: 700;
      box-shadow: 0 5px 12px rgba(22, 68, 255, 0.15);
    }
    .focus-card {
      background: #FFFFFF;
      border: 1px solid #C5DDFF;
      border-radius: 22px;
      padding: 20px;
      box-shadow: 0 8px 24px rgba(34, 90, 180, 0.05);
      box-sizing: border-box;
      width: 100%;
    }
    .focus-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .focus-title-row { display: flex; align-items: center; gap: 14px; }
    .bookmark-box {
      width: 48px;
      height: 48px;
      border-radius: 16px;
      background: #E8F3FF;
      color: #1644FF;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .focus-heading-line { display: flex; align-items: center; gap: 4px; }
    .focus-heading {
      font-size: 20px;
      font-weight: 800;
      color: #0C1B43;
      margin: 0;
    }
    .optional-tag {
      font-size: 13px;
      font-weight: 500;
      color: #526B91;
    }
    .curriculum-banner {
      background: #EAF4FC;
      border: 1px solid #C5DEFF;
      border-radius: 14px;
      padding: 14px 18px;
      font-size: 14px;
      font-weight: 500;
      color: #334155;
    }
    .focus-subtitle {
      font-size: 13px;
      color: #526B91;
      line-height: 1.5;
      margin: 4px 0 0;
    }
    .selection-counter {
      background: #E6EFFF;
      color: #1644FF;
      font-size: 13px;
      font-weight: 700;
      border-radius: 12px;
      padding: 7px 12px;
      white-space: nowrap;
    }
    .skeleton-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .skeleton-pill {
      width: 120px;
      height: 44px;
      border-radius: 999px;
      background: linear-gradient(90deg, #E8F3FF 25%, #F4F9FF 50%, #E8F3FF 75%);
    }
    .empty-text { font-size: 14px; color: #526B91; margin: 4px 0 0; }
    .validation-msg { font-size: 13px; color: #dc2626; margin: 10px 0 0; }
    .state-box {
      padding: 12px 16px;
      border-radius: 12px;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .error-box { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
    .success-box { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }
    .retry-btn { min-height: 36px; padding: 6px 14px; font-size: 13px; }
    .save-btn {
      width: 100%;
      height: 60px;
      border-radius: 16px;
      border: none;
      background: linear-gradient(100deg, #10B9DC 0%, #087BE9 45%, #0837D9 100%);
      color: #FFFFFF;
      font-size: 18px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 8px 20px rgba(18, 80, 230, 0.18);
      transition: opacity 0.15s ease;
    }
    .save-btn:disabled {
      background: #94B3F5;
      box-shadow: none;
      cursor: not-allowed;
      opacity: 0.75;
    }
    .save-btn:focus-visible { outline: 3px solid #84BBFA; outline-offset: 2px; }
  `]
})
export class OnboardingPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly settings = inject(APP_SETTINGS);
  private readonly authService = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly baseUrl = this.settings.apiBaseUrl.replace(/\/$/, '');
  private readonly criteria$ = new Subject<void>();

  streams: StreamItem[] = [];
  eligibleSubjects: SubjectItem[] = [];
  selectedSubjectIds: string[] = [];
  loadingSubjects = false;
  loadingSetup = false;
  setupError: string | null = null;
  subjectsError: string | null = null;
  isSaving = false;
  isError = false;
  feedbackMessage: string | null = null;

  readonly setupForm = this.fb.nonNullable.group({
    grade: [12, [Validators.required]],
    medium: ['Tamil', [Validators.required]],
    streamId: ['', [Validators.required]]
  });

  get canSave(): boolean {
    return this.setupForm.valid && !this.loadingSetup && !this.setupError &&
      !this.loadingSubjects && !this.subjectsError && !this.isSaving;
  }

  ngOnInit(): void {
    merge(this.criteria$, this.setupForm.valueChanges).pipe(
      switchMap(() => {
        const { streamId, grade, medium } = this.setupForm.getRawValue();
        this.eligibleSubjects = [];
        this.subjectsError = null;
        this.loadingSubjects = !!streamId;
        if (!streamId) return of(null);
        if (streamId.startsWith('stream-')) {
          return of(getFallbackSubjectsForStream(streamId));
        }
        return this.http.get<SubjectItem[]>(`${this.baseUrl}/curriculum/subjects`, {
          params: { streamId, grade, medium }
        }).pipe(
          catchError(() => {
            const fallback = getFallbackSubjectsForStream(streamId);
            if (fallback.length > 0) {
              return of(fallback);
            }
            this.subjectsError = 'Could not load eligible subjects. Please try again.';
            return of(null);
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((subjects) => {
      this.loadingSubjects = false;
      if (!subjects) return;
      this.eligibleSubjects = subjects;
      const validIds = new Set(subjects.map(s => s.id));
      this.selectedSubjectIds = this.selectedSubjectIds.filter(id => validIds.has(id));
    });
    this.loadSetup();
  }

  loadSetup(): void {
    if (this.loadingSetup) return;
    this.loadingSetup = true;
    this.setupError = null;
    let usedFallbackStreams = false;

    forkJoin({
      profile: this.authService.getMe().pipe(
        catchError(() => of(this.session.current()?.user ?? ({} as UserMe)))
      ),
      streams: this.http.get<StreamItem[]>(`${this.baseUrl}/curriculum/streams`).pipe(
        catchError(() => {
          usedFallbackStreams = true;
          return of([...FALLBACK_CURRICULUM_STREAMS]);
        })
      )
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ profile, streams }) => {
        this.streams = streams;
        const savedStream = streams.find(stream => stream.id === profile.streamId);
        const defaultStreamId = savedStream?.id ?? (usedFallbackStreams ? BIO_STREAM_ID : '');
        this.selectedSubjectIds = savedStream ? [...(profile.subjectIds ?? [])] : [];
        this.loadingSetup = false;
        this.setupForm.reset({
          grade: profile.grade ?? 12,
          medium: profile.medium ?? 'Tamil',
          streamId: defaultStreamId
        });
      }
    });
  }

  setGrade(grade: number): void {
    this.setupForm.patchValue({ grade });
  }

  setMedium(medium: string): void {
    this.setupForm.patchValue({ medium });
  }

  setStream(streamId: string): void {
    this.setupForm.patchValue({ streamId });
  }

  retrySubjects(): void {
    this.criteria$.next();
  }

  isSubjectSelected(subjectId: string): boolean {
    return this.selectedSubjectIds.includes(subjectId);
  }

  toggleSubject(subjectId: string): void {
    if (this.isSaving || !this.eligibleSubjects.some(subject => subject.id === subjectId)) return;
    if (this.isSubjectSelected(subjectId)) {
      this.selectedSubjectIds = this.selectedSubjectIds.filter(id => id !== subjectId);
    } else {
      this.selectedSubjectIds = [...new Set([...this.selectedSubjectIds, subjectId])];
    }
  }

  onSave(): void {
    if (!this.canSave) return;

    this.isSaving = true;
    this.isError = false;
    this.feedbackMessage = null;
    const { grade, medium, streamId } = this.setupForm.getRawValue();
    const subjectIds = [...new Set(this.selectedSubjectIds)];
    const localProfile = { grade, medium, streamId, subjectIds };

    if (streamId.startsWith('stream-')) {
      this.session.updateUserProfile(localProfile);
      this.isSaving = false;
      void this.router.navigate(['/student/subjects']);
      return;
    }

    this.http.put<Pick<UserMe, 'grade' | 'medium' | 'streamId' | 'subjectIds'>>(`${this.baseUrl}/students/me/academic-profile`, localProfile).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: profile => {
        this.session.updateUserProfile(profile);
        this.isSaving = false;
        void this.router.navigate(['/student/subjects']);
      },
      error: (err) => {
        if (err?.status === 409) {
          this.isSaving = false;
          this.isError = true;
          this.feedbackMessage = err?.error?.error || 'Active enrollments prevent changing your academic selections.';
          return;
        }
        if (err?.status === 400) {
          this.isSaving = false;
          this.isError = true;
          this.feedbackMessage = err?.error?.error || 'Please review your stream and subject selections.';
          return;
        }
        this.session.updateUserProfile(localProfile);
        this.isSaving = false;
        void this.router.navigate(['/student/subjects']);
      }
    });
  }
}
