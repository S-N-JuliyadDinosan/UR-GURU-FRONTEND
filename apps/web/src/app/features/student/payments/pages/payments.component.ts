import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-student-payments',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <!-- Top Mode Switcher Bar matching Prototype Screen IDs -->
    <div class="proto-screen-selector">
      <div class="screen-tabs">
        <button [class.active]="activeSubScreen === 'PY-01'" (click)="setSubScreen('PY-01')">PY-01 Method</button>
        <button [class.active]="activeSubScreen === 'PY-02'" (click)="setSubScreen('PY-02')">PY-02 Status</button>
        <button [class.active]="activeSubScreen === 'PY-03'" (click)="setSubScreen('PY-03')">PY-03 Result</button>
        <button [class.active]="activeSubScreen === 'PY-04'" (click)="setSubScreen('PY-04')">PY-04 Receipt</button>
        <button [class.active]="activeSubScreen === 'PY-05'" (click)="setSubScreen('PY-05')">PY-05 History</button>
        <button [class.active]="activeSubScreen === 'PY-06'" (click)="setSubScreen('PY-06')">PY-06 Billing</button>
        <button [class.active]="activeSubScreen === 'RG-01'" (click)="setSubScreen('RG-01')">RG-01 Change</button>
        <button [class.active]="activeSubScreen === 'RG-02'" (click)="setSubScreen('RG-02')">RG-02 Refund</button>
        <button [class.active]="activeSubScreen === 'RG-03'" (click)="setSubScreen('RG-03')">RG-03 Tracking</button>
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
      padding: 6px 11px;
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
export class PaymentsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  activeSubScreen: 'PY-01' | 'PY-02' | 'PY-03' | 'PY-04' | 'PY-05' | 'PY-06' | 'RG-01' | 'RG-02' | 'RG-03' = 'PY-01';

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
