import { Component, OnInit, inject, signal } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { forkJoin, map, of, switchMap } from 'rxjs';

type MaterialView = 'LM-01' | 'LM-02' | 'LM-03';
type MaterialFilter = 'All' | 'Documents' | 'Videos' | 'Notes';

interface BackendMaterialDto {
  id: string;
  title: string;
  fileName: string;
}

interface LiveMaterialItem {
  classTitle: string;
  material: BackendMaterialDto;
}

@Component({
  selector: 'ur-student-materials',
  host: { '[class.study-library-view]': "view() === 'LM-01'" },
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../materials.styles.scss',
  template: `
    <div class="materials-page">
      <div class="a-kicker">{{ 'materials.kicker' | transloco }} · {{ view() }}</div>

      @switch (view()) {
        @case ('LM-01') {
          <div class="study-library-page">
            <section class="sl-hero">
              <div class="sl-hero-copy">
                <h2>{{ 'materials.heroTitle' | transloco }}</h2>
                <p>{{ 'materials.heroSub' | transloco }}</p>
              </div>
              <svg class="sl-hero-art" viewBox="0 0 140 113" aria-hidden="true">
                <defs>
                  <linearGradient id="slPaper" x2="1" y2="1">
                    <stop stop-color="#fff" />
                    <stop offset="1" stop-color="#b8dcff" />
                  </linearGradient>
                  <linearGradient id="slCap" x2="1" y2="1">
                    <stop stop-color="#56b9ff" />
                    <stop offset="1" stop-color="#0b49d8" />
                  </linearGradient>
                </defs>
                <path d="M10 85h75l-6 15H4l6-15Z" fill="#fff" stroke="#58a8eb" stroke-width="2" />
                <path d="M13 72h75l-5 14H8l5-14Z" fill="#86c7ff" stroke="#58a8eb" stroke-width="2" />
                <path d="M48 17h67l-6 76H42l6-76Z" fill="url(#slPaper)" stroke="#eaf8ff" stroke-width="2" />
                <path d="M59 36h42m-43 11h40m-41 11h37m-38 11h32" stroke="#65b0f0" stroke-width="3" stroke-linecap="round" />
                <path d="m75 7 35 2 23 16-36 7L75 7Z" fill="url(#slCap)" stroke="#8ac4ff" stroke-width="2" />
                <path d="M96 27v12c11 8 22 8 32-2V26" fill="#0a4fce" />
                <path d="M133 25v23" stroke="#ffd043" stroke-width="2" />
                <circle cx="133" cy="50" r="3" fill="#ffd043" />
                <path d="m26 20 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="#d4f9ff" />
              </svg>
            </section>

            <div class="sl-filters" role="group" aria-label="Resource category">
              <button type="button" class="sl-filter" [class.active]="filter() === 'All'" (click)="filter.set('All')">
                {{ 'materials.filterAll' | transloco }}
              </button>
              <button type="button" class="sl-filter" [class.active]="filter() === 'Documents'" (click)="filter.set('Documents')">
                {{ 'materials.filterDocuments' | transloco }}
              </button>
              <button type="button" class="sl-filter" [class.active]="filter() === 'Videos'" (click)="filter.set('Videos')">
                {{ 'materials.filterVideos' | transloco }}
              </button>
              <button type="button" class="sl-filter" [class.active]="filter() === 'Notes'" (click)="filter.set('Notes')">
                {{ 'materials.filterNotes' | transloco }}
              </button>
            </div>

            @if (isLiveStudent()) {
              <section class="sl-lesson-section">
                <h3 class="sl-section-heading">Enrolled Class Materials</h3>
                @if (loadingLive()) {
                  <p class="sl-resource-copy" role="status">Loading your class materials...</p>
                } @else if (liveError()) {
                  <div class="warn-card" role="alert">
                    <p>{{ liveError() }}</p>
                    <button type="button" class="btn secondary" (click)="loadLiveMaterials()">Retry</button>
                  </div>
                } @else if (liveMaterials().length === 0) {
                  <p class="sl-resource-copy">No materials uploaded for your enrolled classes yet.</p>
                } @else {
                  <div class="sl-resources">
                    @for (item of liveMaterials(); track item.material.id) {
                      <button
                        type="button"
                        class="sl-resource"
                        [disabled]="downloadingId() === item.material.id"
                        (click)="downloadLiveMaterial(item.material)"
                      >
                        <span class="sl-resource-icon pdf" aria-hidden="true">PDF</span>
                        <span class="sl-resource-copy">
                          <strong>{{ item.material.title }}</strong>
                          <span>{{ item.classTitle }} · {{ item.material.fileName }}</span>
                        </span>
                      </button>
                    }
                  </div>
                }
              </section>
            } @else if (filter() !== 'Notes') {
              <section class="sl-lesson-section">
                <h3 class="sl-section-heading">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" />
                  </svg>
                  {{ 'materials.lessonHeading' | transloco }}
                </h3>

                <div class="sl-resources">
                  @if (filter() === 'All' || filter() === 'Documents') {
                    <button type="button" class="sl-resource" (click)="openResource('LM-02')">
                      <span class="sl-resource-icon pdf" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path d="M6 2h9l4 4v16H6V2Z" />
                          <path d="M15 2v5h4M9 11h7m-7 4h7m-7 4h5" />
                        </svg>
                      </span>
                      <span class="sl-resource-copy">
                        <strong>{{ 'materials.slidesTitle' | transloco }}</strong>
                        <small>{{ 'materials.slidesMeta' | transloco }}</small>
                      </span>
                      <span class="sl-resource-arrow" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                      </span>
                    </button>

                    <button type="button" class="sl-resource" (click)="openResource('LM-02', true)">
                      <span class="sl-resource-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <rect x="5" y="3" width="14" height="18" rx="2" />
                          <path d="M8 8h8M8 12h8M8 16h5" />
                        </svg>
                      </span>
                      <span class="sl-resource-copy">
                        <strong>{{ 'materials.worksheetTitle' | transloco }}</strong>
                        <small>{{ 'materials.worksheetMeta' | transloco }}</small>
                      </span>
                      <span class="sl-resource-arrow" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                      </span>
                    </button>
                  }

                  @if (filter() === 'All' || filter() === 'Videos') {
                    <button type="button" class="sl-resource" (click)="openResource('LM-03')">
                      <span class="sl-resource-icon recording" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="m7 4 13 8-13 8V4Z" /></svg>
                      </span>
                      <span class="sl-resource-copy">
                        <strong>{{ 'materials.recordingTitle' | transloco }}</strong>
                        <small>{{ 'materials.recordingMeta' | transloco }}</small>
                      </span>
                      <span class="sl-resource-arrow" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                      </span>
                    </button>
                  }
                </div>
              </section>
            }

            @if (filter() === 'All' || filter() === 'Notes') {
              <section class="sl-ai-section">
                <h3 class="sl-section-heading">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z" />
                  </svg>
                  {{ 'materials.aiHeading' | transloco }}
                </h3>
                <div class="sl-ai-card">
                  <div class="sl-ai-top">
                    <span class="sl-ai-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z" />
                      </svg>
                    </span>
                    <div class="sl-ai-copy">
                      <strong>{{ 'materials.aiTitle' | transloco }}</strong>
                      <small>{{ 'materials.aiMeta' | transloco }}</small>
                    </div>
                    <span class="sl-ai-badge">{{ 'materials.aiBadge' | transloco }}</span>
                  </div>
                  <a class="btn" routerLink="/student/ai-assistant" [queryParams]="{ screen: 'AI-02', from: 'study-library' }">
                    {{ 'materials.openAiBtn' | transloco }}
                  </a>
                </div>
              </section>
            }
          </div>
        }

        @case ('LM-02') {
          <div class="resource-detail">
            <header class="resource-heading">
              <h2>{{ (worksheet() ? 'materials.worksheetTitle' : 'materials.slidesTitle') | transloco }}</h2>
              <p>{{ 'materials.viewerSub' | transloco }}</p>
            </header>
            <div class="fake-doc">
              <div class="report-tag">{{ 'materials.viewerTag' | transloco }}</div>
              <h3>{{ 'materials.lessonHeading' | transloco }}</h3>
              @if (worksheet()) {
                <ol class="worksheet-questions">
                  <li lang="en">Solve <b>x² − 5x + 6 = 0</b> by factoring.</li>
                  <li lang="en">Find the discriminant of <b>2x² + 3x − 2 = 0</b>.</li>
                  <li lang="en">Check your answers by substituting into the original equations.</li>
                </ol>
              } @else {
                <p>1. A quadratic equation has the form <b>ax² + bx + c = 0</b>.</p>
                <p>2. Identify the coefficients before substituting into the formula.</p>
                <p>3. Review the worked example from your teacher.</p>
              }
              <hr style="border: 0; border-top: 1px solid #e1e9f5; margin: 14px 0;" />
              <p style="margin: 0; font-size: 12px; color: #607490;">{{ 'materials.viewerNote' | transloco }}</p>
            </div>
            <button type="button" class="btn secondary" (click)="openResource('LM-01')">
              {{ 'materials.backToLibrary' | transloco }}
            </button>
          </div>
        }

        @case ('LM-03') {
          <div class="resource-detail">
            <header class="resource-heading">
              <h2>{{ 'materials.recordingPageTitle' | transloco }}</h2>
              <p>{{ 'materials.recordingPageSub' | transloco }}</p>
            </header>
            <div class="video-placeholder">
              <div>
                <div style="font-size: 40px; margin-bottom: 6px;">▷</div>
                <b>{{ 'materials.recordingDemoTitle' | transloco }}</b>
                <p style="margin: 4px 0 0; font-size: 12px; color: #c0cbec;">
                  {{ 'materials.lessonHeading' | transloco }}
                </p>
              </div>
            </div>
            <div class="warn-card">
              <span class="warn-badge">{{ 'materials.conditionalBadge' | transloco }}</span>
              <p>{{ 'materials.recordingPolicyNote' | transloco }}</p>
            </div>
            <button type="button" class="btn secondary" (click)="openResource('LM-01')">
              {{ 'materials.backToLibrary' | transloco }}
            </button>
          </div>
        }
      }
    </div>
  `,
})
export class MaterialsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly viewportScroller = inject(ViewportScroller);
  private readonly api = inject(ApiClient, { optional: true });
  private readonly http = inject(HttpClient, { optional: true });
  private readonly session = inject(SessionService, { optional: true });

  readonly view = signal<MaterialView>('LM-01');
  readonly filter = signal<MaterialFilter>('All');
  readonly worksheet = signal(false);
  readonly loadingLive = signal(false);
  readonly liveError = signal('');
  readonly liveMaterials = signal<readonly LiveMaterialItem[]>([]);
  readonly downloadingId = signal<string | null>(null);

  isLiveStudent(): boolean {
    return Boolean(this.session?.current()?.accessToken) && !this.session?.previewRole();
  }

  openResource(view: MaterialView, worksheet = false): void {
    this.worksheet.set(worksheet);
    this.view.set(view);
    this.viewportScroller.scrollToPosition([0, 0]);
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sc = params.get('screen');
      if (sc === 'LM-01' || sc === 'LM-02' || sc === 'LM-03') {
        this.view.set(sc);
      }
    });
    if (this.isLiveStudent()) {
      this.loadLiveMaterials();
    }
  }

  loadLiveMaterials(): void {
    const api = this.api;
    if (!api || this.loadingLive()) return;
    this.loadingLive.set(true);
    this.liveError.set('');
    api.get<{ items: { isAccessActive: boolean; class: { id: string; title: string; status: string } }[] }>(
      '/students/me/enrollments?page=1&pageSize=50&status=Active',
    ).pipe(switchMap(({ items }) => {
      const classes = new Map(items
        .filter((enrollment) => enrollment.isAccessActive && enrollment.class.status !== 'Archived')
        .map(({ class: offering }) => [offering.id, offering.title]));
      if (!classes.size) return of([]);
      return forkJoin(Array.from(classes, ([id, classTitle]) => api
        .get<BackendMaterialDto[]>(`/classes/${encodeURIComponent(id)}/materials`)
        .pipe(map((materials) => materials.map((material) => ({ classTitle, material })))),
      )).pipe(map((materials) => materials.flat()));
    })).subscribe({
      next: (materials) => {
        this.loadingLive.set(false);
        this.liveMaterials.set(materials);
      },
      error: (err) => {
        this.loadingLive.set(false);
        this.liveError.set(err?.error?.detail || 'Could not load class materials.');
      },
    });
  }

  downloadLiveMaterial(item: BackendMaterialDto): void {
    if (!this.api || !this.http || this.downloadingId()) return;
    this.downloadingId.set(item.id);
    this.liveError.set('');
    this.api.get<{ url: string }>(`/materials/${encodeURIComponent(item.id)}/download`).subscribe({
      next: (res) => {
        this.http!.get(res.url, { responseType: 'blob' }).subscribe({
          next: (blob) => {
            this.downloadingId.set(null);
            const objectUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = objectUrl;
            a.download = item.fileName || `${item.title}.pdf`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
          },
          error: () => {
            this.downloadingId.set(null);
            this.liveError.set('Could not download the material file.');
          },
        });
      },
      error: (err) => {
        this.downloadingId.set(null);
        this.liveError.set(err?.error?.detail || 'Download authorization failed.');
      },
    });
  }
}
