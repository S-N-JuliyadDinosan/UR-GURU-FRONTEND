import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '@ur/core/auth/session.service';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';
import { sampleTeacherMarkup } from '../sample-teacher-profile';
import { TeacherDiscoveryComponent } from './teacher-discovery.component';

@Component({
  selector: 'ur-student-teachers',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent, TeacherDiscoveryComponent],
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

    <ur-teacher-discovery
      [attr.data-screen-id]="activeSubScreen"
      [view]="discoveryView()"
      (filtersApplied)="showFilteredResults()"
    />
    @if (discoveryView() === 'hidden') {
      <ur-proto-screen-renderer [screenId]="activeSubScreen" [customHtml]="activeSubScreen === 'DS-05' ? sampleProfileHtml : undefined"></ur-proto-screen-renderer>
    }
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
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      max-width: 100%;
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
      max-inline-size: 100%;
      transition: all 0.15s;
    }
    .screen-tabs button.active {
      background: #0d47ff;
      color: #ffffff;
      border-color: #0d47ff;
    }
  `]
})
export class TeachersPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  activeSubScreen: 'DS-04' | 'DS-03' | 'DS-05' = 'DS-04';
  sampleProfileHtml = sampleTeacherMarkup('DS-05', null);
  private usedDiscovery = false;

  isPreviewMode(): boolean {
    return Boolean(this.session.previewRole()) || !this.session.current();
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const screen = params.get('screen');
      const teacher = params.get('sampleTeacher');
      this.activeSubScreen = screen === 'DS-03' || screen === 'DS-05' ? screen : 'DS-04';
      this.sampleProfileHtml = sampleTeacherMarkup('DS-05', teacher);
    });

  }

  discoveryView(): 'hidden' | 'filters' | 'results' {
    if (this.activeSubScreen === 'DS-03') return 'filters';
    if (this.activeSubScreen === 'DS-04' && (this.usedDiscovery || !this.isPreviewMode())) return 'results';
    return 'hidden';
  }

  showFilteredResults(): void {
    this.usedDiscovery = true;
    this.setSubScreen('DS-04');
  }

  setSubScreen(screen: 'DS-04' | 'DS-03' | 'DS-05'): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { screen } });
  }
}
