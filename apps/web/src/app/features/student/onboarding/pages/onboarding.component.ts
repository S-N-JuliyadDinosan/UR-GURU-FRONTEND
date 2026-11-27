import { TranslocoPipe } from '@jsverse/transloco';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService } from '@ur/core/auth/session.service';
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
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslocoPipe],
  template: `
    <main class="page-container">
      <div class="card-box">
        <div class="header-area">
          <a class="back" routerLink="/student/subjects">{{ 'back' | transloco }}</a>
          <h1 class="title">{{ 'academicTitle' | transloco }}</h1>
          <p class="subtitle">{{ 'academicHint' | transloco }}</p>
        </div>

        @if (loadingSetup) { <p role="status">{{ 'loadingAcademic' | transloco }}</p> }
        @if (setupError) {
          <p class="alert-box alert-error" role="alert">{{ setupError }}</p>
          <button class="btn secondary" type="button" (click)="loadSetup()">{{ 'retry' | transloco }}</button>
        }
        @if (ready) {
        <form [formGroup]="setupForm" (ngSubmit)="onSave()" class="setup-form">
          <div class="field-section">
            <label class="section-label">{{ 'targetGrade' | transloco }} <span class="req">*</span></label>
            <div class="pill-group" role="group" [attr.aria-label]="'targetGrade' | transloco">
              <button type="button" class="pill-btn" [disabled]="isSaving" [class.active]="setupForm.get('grade')?.value === 12" (click)="setGrade(12)">
                {{ 'grade12Year' | transloco }}
              </button>
              <button type="button" class="pill-btn" [disabled]="isSaving" [class.active]="setupForm.get('grade')?.value === 13" (click)="setGrade(13)">
                {{ 'grade13Year' | transloco }}
              </button>
            </div>
          </div>

          <div class="field-section">
            <label class="section-label">{{ 'learningMedium' | transloco }} <span class="req">*</span></label>
            <div class="pill-group" role="group" [attr.aria-label]="'learningMedium' | transloco">
              <button type="button" class="pill-btn" [disabled]="isSaving" [class.active]="setupForm.get('medium')?.value === 'Tamil'" (click)="setMedium('Tamil')">
                தமிழ் (Tamil)
              </button>
              <button type="button" class="pill-btn" [disabled]="isSaving" [class.active]="setupForm.get('medium')?.value === 'Sinhala'" (click)="setMedium('Sinhala')">
                සිංහල (Sinhala)
              </button>
              <button type="button" class="pill-btn" [disabled]="isSaving" [class.active]="setupForm.get('medium')?.value === 'English'" (click)="setMedium('English')">
                {{ 'english' | transloco }}
              </button>
            </div>
          </div>

          <div class="field-section">
            <label class="section-label">{{ 'stream' | transloco }} <span class="req">*</span></label>
            <div class="pill-group" role="group" [attr.aria-label]="'stream' | transloco">
              @for (s of streams; track s.id) {
                <button type="button" class="pill-btn" [disabled]="isSaving" [class.active]="setupForm.get('streamId')?.value === s.id" (click)="setStream(s.id)">
                  {{ s.name }}
                </button>
              }
            </div>
          </div>

          <div class="field-section">
            <div class="label-row">
              <label class="section-label">{{ 'subjects' | transloco }} <span class="req">*</span></label>
              <span class="count-badge" [class.valid-count]="selectedSubjectIds.length > 0">
                {{ 'selectedSubjects' | transloco: { selected: selectedSubjectIds.length, total: eligibleSubjects.length } }}
              </span>
            </div>
            <p class="hint">{{ 'selectSubjectsHint' | transloco }}</p>

            @if (loadingSubjects) {
              <p class="hint" role="status">{{ 'loadingEligible' | transloco }}</p>
            } @else if (subjectsError) {
              <div class="alert-box alert-error">{{ subjectsError }}</div>
            } @else {
              <div class="interests-grid" role="group" [attr.aria-label]="'subjects' | transloco">
                @for (subj of eligibleSubjects; track subj.id) {
                  <button
                    type="button"
                    class="chip-btn" [disabled]="isSaving"
                    [class.selected]="isSubjectSelected(subj.id)"
                    [attr.aria-pressed]="isSubjectSelected(subj.id)"
                    (click)="toggleSubject(subj.id)">
                    {{ subj.name }}
                  </button>
                }
              </div>
              @if (selectedSubjectIds.length === 0) {
                <div class="error-msg">{{ (eligibleSubjects.length ? 'selectOneSubject' : 'noEligibleSubjects') | transloco }}</div>
              }
            }
          </div>

          @if (feedbackMessage) {
            <div class="alert-box" [ngClass]="isError ? 'alert-error' : 'alert-success'" role="alert">
              {{ feedbackMessage }}
            </div>
          }

          <div class="submit-row">
            <button type="submit" class="btn-primary" [disabled]="setupForm.invalid || loadingSubjects || !!subjectsError || selectedSubjectIds.length === 0 || isSaving">
              {{ (isSaving ? 'saving' : 'saveContinue') | transloco }}
            </button>
          </div>
        </form>
        }
      </div>
    </main>
  `,
  styles: [`
    .page-container { min-height: 100vh; display: flex; align-items: flex-start; justify-content: center; padding: 32px clamp(16px, 5vw, 56px); box-sizing: border-box; }
    .card-box { max-width: 680px; width: 100%; background: #fff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); padding: 32px; box-sizing: border-box; }
    .header-area { margin-bottom: 24px; }
    .back { display:inline-block; color:var(--dev3-blue); font-weight:750; margin-bottom:18px; }
    .title { font-size: clamp(1.65rem,4vw,2.4rem); font-weight: 850; color: #0F172A; margin: 0 0 6px; }
    .subtitle { font-size: 14px; color: #475569; margin: 0; }
    .setup-form { display: flex; flex-direction: column; gap: 22px; }
    .field-section { display: flex; flex-direction: column; gap: 8px; }
    .label-row { display: flex; justify-content: space-between; align-items: center; }
    .section-label { font-size: 13px; font-weight: 600; color: #334155; }
    .req { color: #ef4444; }
    .hint { font-size: 12px; color: #64748b; margin: -2px 0 6px; }
    .count-badge { font-size: 12px; font-weight: 600; color: #ea580c; background: #ffedd5; padding: 2px 8px; border-radius: 6px; }
    .valid-count { color: #16a34a; background: #dcfce7; }
    .pill-group { display: flex; gap: 10px; flex-wrap: wrap; }
    .pill-btn { min-height: 44px; padding: 8px 15px; border-radius: 999px; border: 1.5px solid #cbd5e1; background: #fff; color: #334155; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s ease; }
    .pill-btn.active { border-color: var(--primary, #0D47FF); background: var(--dev3-action-gradient); color: #fff; }
    .interests-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip-btn { min-height: 44px; padding: 8px 14px; border-radius: 20px; border: 1px solid #cbd5e1; background: #fff; color: #475569; font-size: 12px; cursor: pointer; transition: all 0.15s ease; }
    .chip-btn.selected { background: var(--primary, #0D47FF); border-color: var(--primary, #0D47FF); color: #fff; font-weight: 600; }
    .error-msg { font-size: 12px; color: #dc2626; }
    .alert-box { padding: 10px 14px; border-radius: 8px; font-size: 13px; }
    .alert-success { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }
    .alert-error { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
    .submit-row { margin-top: 10px; }
    .btn-primary { width: 100%; padding: 12px; border-radius: 12px; background: var(--dev3-action-gradient); color: #fff; font-size: 15px; font-weight: 600; border: none; cursor: pointer; }
    .btn-primary:disabled { background: #cbd5e1; cursor: not-allowed; }
  `]
})
export class OnboardingPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly baseUrl = inject(APP_SETTINGS).apiBaseUrl.replace(/\/$/, '');

  streams: StreamItem[] = [];
  eligibleSubjects: SubjectItem[] = [];
  selectedSubjectIds: string[] = [];
  ready = false;
  loadingSetup = false;
  loadingSubjects = false;
  setupError = '';
  subjectsError = '';
  isSaving = false;
  isError = false;
  feedbackMessage = '';

  readonly setupForm = this.fb.nonNullable.group({
    grade: [12, Validators.required],
    medium: ['Tamil', Validators.required],
    streamId: ['', Validators.required],
  });

  ngOnInit(): void {
    this.setupForm.valueChanges.pipe(
      switchMap(() => {
        const { streamId, grade, medium } = this.setupForm.getRawValue();
        if (!streamId) return of({ subjects: [] as SubjectItem[], loading: false, error: '' });
        return this.http.get<SubjectItem[]>(this.baseUrl + '/curriculum/subjects', {
          params: { streamId, grade, medium },
        }).pipe(
          map(subjects => ({ subjects, loading: false, error: '' })),
          startWith({ subjects: [] as SubjectItem[], loading: true, error: '' }),
          catchError(() => of({ subjects: [] as SubjectItem[], loading: false, error: 'Could not load eligible subjects. Select the stream again to retry.' })),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ subjects, loading, error }) => {
      this.eligibleSubjects = subjects;
      this.loadingSubjects = loading;
      this.subjectsError = error;
      if (!loading && !error) {
        const eligible = new Set(subjects.map(subject => subject.id));
        this.selectedSubjectIds = this.selectedSubjectIds.filter(id => eligible.has(id));
      }
    });
    this.loadSetup();
  }

  loadSetup(): void {
    if (this.loadingSetup) return;
    if (!this.session.current()) {
      this.setupError = 'Sign in with your student account to edit academic selections.';
      return;
    }
    this.loadingSetup = true;
    this.setupError = '';
    forkJoin({
      profile: this.auth.getMe(),
      streams: this.http.get<StreamItem[]>(this.baseUrl + '/curriculum/streams'),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ profile, streams }) => {
        this.loadingSetup = false;
        this.ready = true;
        this.streams = streams;
        this.selectedSubjectIds = [...(profile.subjectIds ?? [])];
        this.setupForm.reset({
          grade: profile.grade ?? 12,
          medium: profile.medium ?? 'Tamil',
          streamId: streams.some(stream => stream.id === profile.streamId) ? profile.streamId! : '',
        });
      },
      error: () => {
        this.loadingSetup = false;
        this.setupError = 'Could not load your academic profile and streams. Please try again.';
      },
    });
  }

  setGrade(grade: number): void { this.setupForm.patchValue({ grade }); }
  setMedium(medium: string): void { this.setupForm.patchValue({ medium }); }
  setStream(streamId: string): void { this.setupForm.patchValue({ streamId }); }

  isSubjectSelected(subjectId: string): boolean {
    return this.selectedSubjectIds.includes(subjectId);
  }

  toggleSubject(subjectId: string): void {
    if (this.isSaving || this.loadingSubjects || !this.eligibleSubjects.some(subject => subject.id === subjectId)) return;
    this.selectedSubjectIds = this.isSubjectSelected(subjectId)
      ? this.selectedSubjectIds.filter(id => id !== subjectId)
      : [...this.selectedSubjectIds, subjectId];
  }

  onSave(): void {
    if (!this.ready || this.isSaving || this.loadingSubjects || this.subjectsError ||
      this.setupForm.invalid || !this.selectedSubjectIds.length) return;

    this.isSaving = true;
    this.feedbackMessage = '';
    this.http.put<{ grade: number; medium: string; streamId: string; subjectIds: string[] }>(
      this.baseUrl + '/students/me/academic-profile',
      { ...this.setupForm.getRawValue(), subjectIds: this.selectedSubjectIds },
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: profile => {
        this.session.updateUserProfile(profile);
        this.isSaving = false;
        void this.router.navigate(['/student/subjects']);
      },
      error: err => {
        this.isSaving = false;
        this.isError = true;
        this.feedbackMessage = err?.error?.error || 'Could not save your academic profile. Please try again.';
      },
    });
  }
}
