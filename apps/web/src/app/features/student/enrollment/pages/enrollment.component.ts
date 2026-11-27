import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-student-enrollment',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <!-- Top Mode Switcher Bar matching Prototype Screen IDs -->
    <div class="proto-screen-selector">
      <div class="screen-tabs">
        <button [class.active]="activeSubScreen === 'EN-01'" (click)="setSubScreen('EN-01')">
          EN-01 Batch / Class Detail
        </button>
        <button [class.active]="activeSubScreen === 'EN-02'" (click)="setSubScreen('EN-02')">
          EN-02 Enrollment Review
        </button>
        <button [class.active]="activeSubScreen === 'EN-03'" (click)="setSubScreen('EN-03')">
          EN-03 Enrollment Result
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
export class EnrollmentPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  activeSubScreen: 'EN-01' | 'EN-02' | 'EN-03' = 'EN-01';

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['screen'] && ['EN-01', 'EN-02', 'EN-03'].includes(params['screen'])) {
        this.activeSubScreen = params['screen'] as any;
      }
    });
  }

  setSubScreen(screen: 'EN-01' | 'EN-02' | 'EN-03'): void {
    this.activeSubScreen = screen;
  }
}
