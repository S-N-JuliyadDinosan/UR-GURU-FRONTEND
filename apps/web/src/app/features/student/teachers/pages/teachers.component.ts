import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

interface TeacherSummaryDto {
  id: string;
  displayName: string;
  headline: string;
  subjects: string[];
  mediums: string[];
}

interface TeacherDetailDto {
  id: string;
  displayName: string;
  headline: string;
  biography: string;
}

@Component({
  selector: 'ur-student-teachers',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <!-- Top Mode Switcher Bar matching Prototype Screen IDs -->
    <div class="proto-screen-selector">
      <div class="screen-tabs">
        <button [class.active]="activeSubScreen === 'DS-04'" (click)="setSubScreen('DS-04')">
          DS-04 Teacher Results
        </button>
        <button [class.active]="activeSubScreen === 'DS-03'" (click)="setSubScreen('DS-03')">
          DS-03 Filter & Sort Sheet
        </button>
        <button [class.active]="activeSubScreen === 'DS-05'" (click)="setSubScreen('DS-05')">
          DS-05 Teacher Profile
        </button>
      </div>
    </div>

    @if (!isPreviewMode()) {
      <section class="live-teachers" aria-label="Verified teachers directory">
        <div class="live-head">
          <h3>Live Teacher Directory</h3>
          <span>{{ teachers().length }} teachers loaded</span>
        </div>
        @if (teachers().length > 0) {
          <div class="teacher-grid">
            @for (t of teachers(); track t.id) {
              <button type="button" class="teacher-card" (click)="loadTeacherDetail(t.id)">
                <strong>{{ t.displayName }}</strong>
                <span>{{ t.headline }}</span>
              </button>
            }
          </div>
        }
        @if (selectedTeacher(); as detail) {
          <div class="teacher-detail">
            <h4>{{ detail.displayName }}</h4>
            <p class="headline">{{ detail.headline }}</p>
            <p>{{ detail.biography }}</p>
          </div>
        }
      </section>
    }

    <!-- Render Prototype-Exact Screen -->
    <ur-proto-screen-renderer [screenId]="activeSubScreen"></ur-proto-screen-renderer>
  `,
  styles: [`
    .proto-screen-selector {
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      padding: 8px 16px;
      display: flex;
      justify-content: center;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .screen-tabs {
      display: flex;
      gap: 8px;
      overflow-x: auto;
    }
    .screen-tabs button {
      padding: 6px 14px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s;
    }
    .screen-tabs button.active {
      background: #0d47ff;
      color: #ffffff;
      border-color: #0d47ff;
    }
    .live-teachers {
      max-width: 960px;
      margin: 16px auto 0;
      padding: 16px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      display: grid;
      gap: 12px;
    }
    .live-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      color: #475569;
    }
    .live-head h3 {
      margin: 0;
      font-size: 15px;
      color: #0f172a;
    }
    .teacher-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 10px;
    }
    .teacher-card {
      text-align: left;
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      display: grid;
      gap: 4px;
      cursor: pointer;
    }
    .teacher-card strong { font-size: 13px; color: #0f172a; }
    .teacher-card span { font-size: 12px; color: #475569; }
    .teacher-detail {
      border-top: 1px solid #e2e8f0;
      padding-top: 12px;
    }
    .teacher-detail h4 { margin: 0 0 4px; color: #0f172a; }
    .teacher-detail .headline { margin: 0 0 6px; font-weight: 600; color: #0d47ff; font-size: 13px; }
    .teacher-detail p { margin: 0; font-size: 13px; color: #334155; }
  `]
})
export class TeachersPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  activeSubScreen: 'DS-04' | 'DS-03' | 'DS-05' = 'DS-04';
  readonly teachers = signal<TeacherSummaryDto[]>([]);
  readonly selectedTeacher = signal<TeacherDetailDto | null>(null);

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['screen'] && ['DS-04', 'DS-03', 'DS-05'].includes(params['screen'])) {
        this.activeSubScreen = params['screen'] as any;
      }
    });

    if (!this.isPreviewMode()) {
      this.api.get<{ items: TeacherSummaryDto[] }>('/teachers?pageNumber=1&pageSize=20').subscribe({
        next: (res) => this.teachers.set(res.items ?? []),
      });
    }
  }

  loadTeacherDetail(teacherId: string): void {
    this.api.get<TeacherDetailDto>(`/teachers/${teacherId}`).subscribe({
      next: (detail) => {
        this.selectedTeacher.set(detail);
        this.activeSubScreen = 'DS-05';
      },
    });
  }

  setSubScreen(screen: 'DS-04' | 'DS-03' | 'DS-05'): void {
    this.activeSubScreen = screen;
  }
}
