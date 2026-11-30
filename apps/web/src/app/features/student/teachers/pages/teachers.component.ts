import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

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
  `]
})
export class TeachersPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  activeSubScreen: 'DS-04' | 'DS-03' | 'DS-05' = 'DS-04';

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['screen'] && ['DS-04', 'DS-03', 'DS-05'].includes(params['screen'])) {
        this.activeSubScreen = params['screen'] as any;
      }
    });
  }

  setSubScreen(screen: 'DS-04' | 'DS-03' | 'DS-05'): void {
    this.activeSubScreen = screen;
  }
}
