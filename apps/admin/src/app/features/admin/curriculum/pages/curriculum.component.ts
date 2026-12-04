import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '@ur/core/auth/session.service';
import {
  AdminApiService,
  CurriculumStreamItem,
  CurriculumSubjectItem,
  CurriculumSyllabusItem,
  CurriculumTopicItem,
} from '../../shared/admin-api.service';
import {
  AdminPageHeaderComponent,
  AdminStatePanelComponent,
  AdminStatusBadgeComponent,
} from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-curriculum',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminPageHeaderComponent,
    AdminStatePanelComponent,
    AdminStatusBadgeComponent,
  ],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Curriculum Catalogue"
        subtitle="Inspect active A/L streams, subjects, syllabus versions, and ordered topics (/api/v1/curriculum/*)."
      >
        <button type="button" class="adm-btn" (click)="loadStreams()">Refresh</button>
      </ur-admin-page-header>

      <div class="info-note" role="note">
        <strong>Read-only catalogue:</strong> Curriculum write/CRUD endpoints (creating or editing streams, subjects, syllabuses, or topics) are not exposed in the current backend release.
      </div>

      @if (stateMode() !== 'ready') {
        <ur-admin-state-panel
          [mode]="stateMode() === 'loading' ? 'loading' : stateMode() === 'unavailable' ? 'unavailable' : stateMode() === 'error' ? 'error' : 'empty'"
          [heading]="stateHeading()"
          [message]="errorMsg()"
          [showRetry]="stateMode() === 'error'"
          (retry)="loadStreams()"
        />
      } @else {
        <section class="adm-card filter-bar" aria-label="Curriculum hierarchy selectors">
          <label>
            <span>Stream</span>
            <select class="adm-select" [(ngModel)]="selectedStreamId" name="streamId" (change)="onStreamChange()">
              @for (s of streams(); track s.id) {
                <option [value]="s.id">{{ s.name }} ({{ s.code }})</option>
              }
            </select>
          </label>
          <label>
            <span>Grade</span>
            <select class="adm-select" [(ngModel)]="selectedGrade" name="grade" (change)="loadSubjects()">
              <option [ngValue]="12">Grade 12</option>
              <option [ngValue]="13">Grade 13</option>
            </select>
          </label>
          <label>
            <span>Medium</span>
            <select class="adm-select" [(ngModel)]="selectedMedium" name="medium" (change)="loadSubjects()">
              <option value="English">English</option>
              <option value="Tamil">Tamil</option>
              <option value="Sinhala">Sinhala</option>
            </select>
          </label>
        </section>

        <div class="catalog-grid">
          <section class="adm-card stack">
            <h2>Subjects ({{ subjects().length }})</h2>
            @for (sub of subjects(); track sub.id) {
              <button
                type="button"
                class="item-btn"
                [class.selected]="selectedSubjectId() === sub.id"
                (click)="selectSubject(sub.id)"
              >
                <div>
                  <strong>{{ sub.name }}</strong>
                  <div class="sub">{{ sub.code }}</div>
                </div>
                <ur-admin-status-badge [label]="sub.isMandatory ? 'Mandatory' : 'Elective'" [tone]="sub.isMandatory ? 'info' : 'neutral'" />
              </button>
            } @empty {
              <p class="muted">No active subjects found for this stream/grade/medium.</p>
            }
          </section>

          <section class="adm-card stack">
            <h2>Syllabus Versions ({{ syllabuses().length }})</h2>
            @for (syl of syllabuses(); track syl.id) {
              <button
                type="button"
                class="item-btn"
                [class.selected]="selectedSyllabusId() === syl.id"
                (click)="selectSyllabus(syl.id)"
              >
                <div>
                  <strong>{{ syl.versionName }}</strong>
                  <div class="sub">Effective {{ syl.effectiveYear }}</div>
                </div>
                <ur-admin-status-badge [label]="syl.isCurrent ? 'Current' : 'Archived'" [tone]="syl.isCurrent ? 'success' : 'neutral'" />
              </button>
            } @empty {
              <p class="muted">Select a subject to inspect syllabus versions.</p>
            }
          </section>

          <section class="adm-card stack">
            <h2>Ordered Topics ({{ topics().length }})</h2>
            @if (topics().length > 0) {
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>Unit</th>
                      <th>Order</th>
                      <th>Topic Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (t of topics(); track t.id) {
                      <tr>
                        <td>Unit {{ t.unitNumber }}</td>
                        <td>{{ t.orderIndex }}</td>
                        <td>{{ t.name }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="muted">Select a syllabus version to inspect its ordered topics.</p>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: [`
    .info-note { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 12px 16px; border-radius: 12px; font-size: 13px; margin-bottom: 16px; }
    .filter-bar { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
    .filter-bar label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; min-width: 200px; }
    .catalog-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; align-items: start; }
    .stack { display: grid; gap: 10px; }
    .stack h2 { margin: 0 0 4px; font-size: 17px; color: #0f172a; }
    .item-btn { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 10px 12px; border-radius: 10px; border: 1px solid #e2e8f0; background: #fff; cursor: pointer; font-family: inherit; }
    .item-btn:hover { border-color: #93c5fd; background: #f8fafc; }
    .item-btn.selected { border-color: #0d47ff; background: #eff6ff; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .muted { margin: 0; font-size: 14px; color: #64748b; }
  `],
})
export class CurriculumPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly session = inject(SessionService);

  readonly streams = signal<CurriculumStreamItem[]>([]);
  readonly subjects = signal<CurriculumSubjectItem[]>([]);
  readonly syllabuses = signal<CurriculumSyllabusItem[]>([]);
  readonly topics = signal<CurriculumTopicItem[]>([]);

  selectedStreamId = '';
  selectedGrade = 12;
  selectedMedium = 'English';
  readonly selectedSubjectId = signal<string>('');
  readonly selectedSyllabusId = signal<string>('');

  readonly stateMode = signal<'loading' | 'ready' | 'empty' | 'error' | 'unavailable'>('loading');
  readonly stateHeading = signal('');
  readonly errorMsg = signal('');

  ngOnInit(): void {
    this.loadStreams();
  }

  loadStreams(): void {
    if (this.session.previewRole() || !this.session.current()) {
      this.stateMode.set('unavailable');
      this.stateHeading.set('Unavailable in preview mode');
      this.errorMsg.set('Sign in with a live staff account to browse the live curriculum catalogue.');
      return;
    }

    this.stateMode.set('loading');
    this.api.listCurriculumStreams().subscribe({
      next: (streams) => {
        this.streams.set(streams);
        if (streams.length === 0) {
          this.stateMode.set('empty');
          this.stateHeading.set('No active streams');
          this.errorMsg.set('No launch streams are currently active.');
          return;
        }
        if (!this.selectedStreamId || !streams.some((s) => s.id === this.selectedStreamId)) {
          this.selectedStreamId = streams[0].id;
        }
        this.stateMode.set('ready');
        this.loadSubjects();
      },
      error: (err) => {
        this.stateMode.set('error');
        this.stateHeading.set('Unable to load curriculum');
        this.errorMsg.set(err?.error?.detail || 'Please retry.');
      },
    });
  }

  onStreamChange(): void {
    this.subjects.set([]);
    this.syllabuses.set([]);
    this.topics.set([]);
    this.selectedSubjectId.set('');
    this.selectedSyllabusId.set('');
    this.loadSubjects();
  }

  loadSubjects(): void {
    if (!this.selectedStreamId) return;
    this.api.listCurriculumSubjects(this.selectedStreamId, this.selectedGrade, this.selectedMedium).subscribe({
      next: (subs) => {
        this.subjects.set(subs);
        if (subs.length > 0) {
          this.selectSubject(subs[0].id);
        } else {
          this.selectedSubjectId.set('');
          this.syllabuses.set([]);
          this.topics.set([]);
        }
      },
      error: () => {
        this.subjects.set([]);
      },
    });
  }

  selectSubject(subjectId: string): void {
    this.selectedSubjectId.set(subjectId);
    this.syllabuses.set([]);
    this.topics.set([]);
    this.selectedSyllabusId.set('');
    this.api.listCurriculumSyllabuses(subjectId).subscribe({
      next: (syls) => {
        this.syllabuses.set(syls);
        const current = syls.find((s) => s.isCurrent) ?? syls[0];
        if (current) {
          this.selectSyllabus(current.id);
        }
      },
    });
  }

  selectSyllabus(syllabusVersionId: string): void {
    const subjectId = this.selectedSubjectId();
    if (!subjectId) return;
    this.selectedSyllabusId.set(syllabusVersionId);
    this.api.listCurriculumTopics(subjectId, syllabusVersionId).subscribe({
      next: (topics) => this.topics.set(topics),
    });
  }
}
