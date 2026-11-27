import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-student-support',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <!-- Top Mode Switcher Bar matching Prototype Screen IDs -->
    <div class="proto-screen-selector">
      <div class="screen-tabs">
        <button [class.active]="activeSubScreen === 'SP-01'" (click)="setSubScreen('SP-01')">SP-01 Help & Support</button>
        <button [class.active]="activeSubScreen === 'SP-02'" (click)="setSubScreen('SP-02')">SP-02 New Request</button>
        <button [class.active]="activeSubScreen === 'SP-03'" (click)="setSubScreen('SP-03')">SP-03 Request Status</button>
        <button [class.active]="activeSubScreen === 'FB-02'" (click)="setSubScreen('FB-02')">FB-02 Report Teacher / Concern</button>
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
      gap: 6px;
      overflow-x: auto;
      max-width: 100%;
    }
    .screen-tabs button {
      padding: 6px 12px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 999px;
      font-size: 11px;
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
export class SupportPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  activeSubScreen: 'SP-01' | 'SP-02' | 'SP-03' | 'FB-02' = 'SP-01';

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['screen']) {
        this.activeSubScreen = params['screen'] as any;
      }
    });
  }

  setSubScreen(screen: any): void {
    this.activeSubScreen = screen;
  }
}
