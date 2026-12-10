import { Component, OnInit, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';
import { sampleTeacherMarkup } from '../../teachers/sample-teacher-profile';

interface PublicClassDto {
  id: string;
  title: string;
  grade: number;
  medium: string;
  teacher?: { name: string };
}

interface PublicDemoDto {
  id: string;
  title: string;
  description?: string | null;
  durationSeconds?: number | null;
}

@Component({
  selector: 'ur-student-demo-videos',
  standalone: true,
  imports: [ProtoScreenRendererComponent, RouterLink],
  template: `
    @if (isPreviewSample()) {
      <ur-proto-screen-renderer screenId="TR-01" [customHtml]="previewHtml()"></ur-proto-screen-renderer>
    } @else {
      <div class="demo-page">
        <div class="demo-head">
          <h2>Teaching Previews &amp; Demo Videos</h2>
          <p>Watch approved sample lessons from verified A/L tutors before enrolling.</p>
        </div>

        @if (loading()) {
          <p class="card" role="status">Loading demo videos...</p>
        } @else if (error()) {
          <div class="card" role="alert">
            <p>{{ error() }}</p>
            <button type="button" class="btn secondary" (click)="loadClasses()">Retry</button>
          </div>
        } @else if (demos().length === 0) {
          <div class="card">
            <p>No approved demo videos found for the selected classes yet.</p>
            <a class="btn" routerLink="/student/teachers">Discover Teachers</a>
          </div>
        } @else {
          @if (playbackUrl()) {
            <div class="card player-card">
              <h3>{{ activeDemoTitle() }}</h3>
              <video controls autoplay [src]="playbackUrl()!" class="demo-video"></video>
            </div>
          }

          <div class="demo-grid">
            @for (item of demos(); track item.demo.id) {
              <article class="card demo-card">
                <h3>{{ item.demo.title }}</h3>
                <p class="muted">{{ item.classTitle }}</p>
                @if (item.demo.description) {
                  <p>{{ item.demo.description }}</p>
                }
                <div class="actions">
                  <button type="button" class="btn" [disabled]="loadingPlayback()" (click)="playDemo(item.demo)">
                    Play Demo
                  </button>
                  <a class="btn secondary" routerLink="/student/enrollment" [queryParams]="{ classId: item.classId }">
                    Enroll
                  </a>
                </div>
              </article>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .demo-page { max-width: 1084px; margin: 0 auto; padding: 24px clamp(16px, 4vw, 48px) 48px; color: #0b1b45; }
    .demo-head h2 { margin: 0 0 6px; font-size: clamp(1.5rem, 3vw, 2rem); }
    .demo-head p, .muted { color: #465b83; }
    .card { padding: 18px; border: 1px solid #cfdef4; border-radius: 16px; background: #fff; margin-bottom: 14px; }
    .demo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .player-card { margin-bottom: 20px; }
    .demo-video { width: 100%; max-height: 440px; border-radius: 12px; background: #000; margin-top: 10px; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
  `],
})
export class DemoVideosPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly previewHtml = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => sampleTeacherMarkup('TR-01', params.get('sampleTeacher'))),
    ),
    { requireSync: true },
  );

  readonly isPreviewSample = signal(false);
  readonly loading = signal(false);
  readonly loadingPlayback = signal(false);
  readonly error = signal('');
  readonly demos = signal<{ classId: string; classTitle: string; demo: PublicDemoDto }[]>([]);
  readonly playbackUrl = signal<string | null>(null);
  readonly activeDemoTitle = signal('');

  private targetClassId: string | null = null;

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const sample = params.get('sampleTeacher');
      this.isPreviewSample.set(Boolean(sample) || (Boolean(this.session.previewRole()) && !params.get('classId')));
      this.targetClassId = params.get('classId');
      if (!this.isPreviewSample()) {
        this.loadClasses();
      }
    });
  }

  loadClasses(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.demos.set([]);

    if (this.targetClassId) {
      this.api.get<PublicDemoDto[]>(`/classes/${encodeURIComponent(this.targetClassId)}/demos`).subscribe({
        next: (list) => {
          this.loading.set(false);
          this.demos.set((list ?? []).map((demo) => ({ classId: this.targetClassId!, classTitle: 'Class Demo', demo })));
        },
        error: () => {
          this.loading.set(false);
          this.demos.set([]);
        },
      });
      return;
    }

    this.api.get<{ items: PublicClassDto[] }>('/classes?page=1&pageSize=12').subscribe({
      next: (page) => {
        const classes = page?.items ?? [];
        if (classes.length === 0) {
          this.loading.set(false);
          return;
        }
        let pending = classes.length;
        const collected: { classId: string; classTitle: string; demo: PublicDemoDto }[] = [];
        for (const cls of classes) {
          this.api.get<PublicDemoDto[]>(`/classes/${encodeURIComponent(cls.id)}/demos`).subscribe({
            next: (list) => {
              for (const demo of list ?? []) {
                collected.push({ classId: cls.id, classTitle: cls.title, demo });
              }
            },
            complete: () => {
              pending--;
              if (pending === 0) {
                this.loading.set(false);
                this.demos.set(collected);
              }
            },
            error: () => {
              pending--;
              if (pending === 0) {
                this.loading.set(false);
                this.demos.set(collected);
              }
            },
          });
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.detail || 'Could not load demo videos.');
      },
    });
  }

  playDemo(demo: PublicDemoDto): void {
    if (this.loadingPlayback()) return;
    this.loadingPlayback.set(true);
    this.error.set('');
    this.api.get<{ url: string }>(`/demos/${encodeURIComponent(demo.id)}/playback`).subscribe({
      next: (res) => {
        this.loadingPlayback.set(false);
        this.activeDemoTitle.set(demo.title);
        this.playbackUrl.set(res.url);
      },
      error: (err) => {
        this.loadingPlayback.set(false);
        this.error.set(err?.error?.detail || 'Demo video playback is currently unavailable.');
      },
    });
  }
}
