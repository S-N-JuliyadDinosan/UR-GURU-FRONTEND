import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-account-settings',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <!-- Top Mode Switcher Bar matching Prototype Screen IDs -->
    <div class="proto-screen-selector">
      <div class="screen-tabs">
        <button [class.active]="activeSubScreen === 'AC-01'" (click)="setSubScreen('AC-01')">AC-01 Settings</button>
        <button [class.active]="activeSubScreen === 'AC-02'" (click)="setSubScreen('AC-02')">AC-02 Language & Accessibility</button>
        <button [class.active]="activeSubScreen === 'AC-03'" (click)="setSubScreen('AC-03')">AC-03 Security & Privacy</button>
        <button [class.active]="activeSubScreen === 'AC-04'" (click)="setSubScreen('AC-04')">AC-04 Account Closure</button>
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
export class AccountSettingsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  activeSubScreen: 'AC-01' | 'AC-02' | 'AC-03' | 'AC-04' = 'AC-01';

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
