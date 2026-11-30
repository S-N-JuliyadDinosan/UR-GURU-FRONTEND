import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, forkJoin, of, startWith, switchMap } from 'rxjs';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { AuthService } from '@ur/core/auth/auth.service';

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
      <svg class="bg-wave" viewBox="0 0 600 260" fill="none" aria-hidden="true">
        <path d="M180 0H600V220C470 185 350 95 180 0Z" fill="#DDF2FC" opacity="0.75"/>
        <path d="M320 0H600V165C500 138 415 70 320 0Z" fill="#C2E9FA" opacity="0.55"/>
      </svg>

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
              <span class="selection-counter" role="status" aria-live="polite">
                {{ selectedSubjectIds.length }} of {{ eligibleSubjects.length }} selected
              </span>
            </div>

            <div class="focus-body">
              @if (loadingSubjects) {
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
              } @else if (eligibleSubjects.length === 0) {
                <p class="empty-text" role="status">No eligible subjects are available for this selection.</p>
              } @else {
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
            [disabled]="setupForm.invalid || loadingSubjects || !!subjectsError || isSaving">
            {{ isSaving ? 'Saving...' : 'Save and continue →' }}
          </button>
        </form>
      </div>
    </main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .onboarding-page {
      position: relative;
      min-height: 100vh;
      background: linear-gradient(180deg, #F5FAFD 0%, #EFF7FC 100%);
      padding: 28px 20px 56px;
      box-sizing: border-box;
      overflow-x: hidden;
    }
    .bg-wave {
      position: absolute;
      top: 0;
      right: 0;
      width: min(520px, 80vw);
      height: auto;
      pointer-events: none;
      z-index: 0;
    }
    .onboarding-container {
      position: relative;
      z-index: 1;
      max-width: 680px;
      margin: 0 auto;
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

  private readonly baseUrl = this.settings.apiBaseUrl.replace(/\/$/, '');
  private readonly criteria$ = new Subject<void>();

  streams: StreamItem[] = [];
  eligibleSubjects: SubjectItem[] = [];
  selectedSubjectIds: string[] = [];
  loadingSubjects = false;
  subjectsError: string | null = null;
  isSaving = false;
  isError = false;
  feedbackMessage: string | null = null;

  setupForm: FormGroup = this.fb.group({
    grade: [12, [Validators.required]],
    medium: ['Tamil', [Validators.required]],
    streamId: ['', [Validators.required]]
  });

  ngOnInit(): void {
    forkJoin({
      me: this.authService.getMe().pipe(catchError(() => of(null))),
      streams: this.http.get<StreamItem[]>(`${this.baseUrl}/curriculum/streams`).pipe(
        catchError(() => of([] as StreamItem[]))
      )
    }).subscribe(({ me, streams }) => {
      this.streams = streams;
      const profile = (me as any)?.studentProfile || me;
      if (profile) {
        if (profile.grade) this.setupForm.patchValue({ grade: profile.grade }, { emitEvent: false });
        if (profile.medium) this.setupForm.patchValue({ medium: profile.medium }, { emitEvent: false });
        if (profile.streamId) this.setupForm.patchValue({ streamId: profile.streamId }, { emitEvent: false });
        if (Array.isArray(profile.subjectIds)) {
          this.selectedSubjectIds = [...profile.subjectIds];
        }
      }
      if (!this.setupForm.value.streamId && streams.length > 0) {
        this.setupForm.patchValue({ streamId: streams[0].id }, { emitEvent: false });
      }
      this.criteria$.next();
    });

    combineLatest([
      this.criteria$,
      this.setupForm.valueChanges.pipe(startWith(this.setupForm.value))
    ]).pipe(
      switchMap(() => {
        const { streamId, grade, medium } = this.setupForm.value;
        if (!streamId || !grade || !medium) return of([] as SubjectItem[]);
        this.loadingSubjects = true;
        this.subjectsError = null;
        return this.http.get<SubjectItem[]>(`${this.baseUrl}/curriculum/subjects`, {
          params: { streamId, grade: String(grade), medium }
        }).pipe(
          catchError(() => {
            this.subjectsError = 'Could not load eligible subjects. Please try again.';
            return of([] as SubjectItem[]);
          })
        );
      })
    ).subscribe((subjects) => {
      this.loadingSubjects = false;
      this.eligibleSubjects = subjects;
      const validIds = new Set(subjects.map(s => s.id));
      this.selectedSubjectIds = this.selectedSubjectIds.filter(id => validIds.has(id));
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
    if (this.isSubjectSelected(subjectId)) {
      this.selectedSubjectIds = this.selectedSubjectIds.filter(id => id !== subjectId);
    } else {
      this.selectedSubjectIds = [...new Set([...this.selectedSubjectIds, subjectId])];
    }
  }

  onSave(): void {
    if (this.isSaving || this.setupForm.invalid || this.loadingSubjects || !!this.subjectsError) return;

    this.isSaving = true;
    this.isError = false;
    this.feedbackMessage = null;
    const { grade, medium, streamId } = this.setupForm.value;

    this.http.put(`${this.baseUrl}/students/me/academic-profile`, {
      grade: Number(grade),
      medium,
      streamId,
      subjectIds: [...new Set(this.selectedSubjectIds)]
    }).subscribe({
      next: () => {
        this.isSaving = false;
        this.authService.getMe().pipe(catchError(() => of(null))).subscribe(() => {
          void this.router.navigate(['/student/subjects']);
        });
      },
      error: (err) => {
        this.isSaving = false;
        this.isError = true;
        if (err?.status === 409) {
          this.feedbackMessage = err?.error?.error || 'Active enrollments prevent changing your academic selections.';
        } else {
          this.feedbackMessage = err?.error?.error || 'Could not save your academic profile. Please try again.';
        }
      }
    });
  }
}
