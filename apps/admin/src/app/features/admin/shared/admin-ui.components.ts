import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ColomboTimePipe } from './colombo-time.pipe';

@Component({
  selector: 'ur-admin-page-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <header class="page-head">
      <div>
        @if (backRoute) {
          <a class="back-link" [routerLink]="backRoute">← {{ backLabel }}</a>
        }
        <h1>{{ title }}</h1>
        @if (subtitle) {
          <p class="subtitle">{{ subtitle }}</p>
        }
      </div>
      <div class="head-actions">
        <ng-content />
      </div>
    </header>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
    .back-link { display: inline-flex; align-items: center; min-height: 36px; font-size: 13px; font-weight: 600; color: #0d47ff; text-decoration: none; margin-bottom: 4px; }
    h1 { margin: 0; font-size: clamp(22px, 3vw, 28px); font-weight: 800; color: #0f172a; }
    .subtitle { margin: 4px 0 0; font-size: 14px; color: #475569; }
    .head-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  `],
})
export class AdminPageHeaderComponent {
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() backRoute = '';
  @Input() backLabel = 'Back to queue';
}

@Component({
  selector: 'ur-admin-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="badge" [attr.data-tone]="tone">{{ label }}</span>`,
  styles: [`
    .badge { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
    .badge[data-tone="success"] { background: #dcfce7; color: #166534; }
    .badge[data-tone="warning"] { background: #fef3c7; color: #92400e; }
    .badge[data-tone="danger"] { background: #fee2e2; color: #991b1b; }
    .badge[data-tone="info"] { background: #dbeafe; color: #1e40af; }
    .badge[data-tone="neutral"] { background: #f1f5f9; color: #334155; }
  `],
})
export class AdminStatusBadgeComponent {
  @Input({ required: true }) label!: string;
  @Input() tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' = 'neutral';
}

@Component({
  selector: 'ur-admin-state-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (mode === 'loading') {
      <div class="adm-card state-box" aria-busy="true" aria-live="polite">
        <div class="skeleton line-lg"></div>
        <div class="skeleton line-md"></div>
        <div class="skeleton line-sm"></div>
      </div>
    } @else if (mode === 'error' || mode === 'forbidden' || mode === 'not-found' || mode === 'unavailable') {
      <div class="adm-card state-box" [attr.role]="mode === 'error' || mode === 'forbidden' ? 'alert' : 'status'">
        <h2>{{ heading }}</h2>
        <p>{{ message }}</p>
        @if (showRetry) {
          <button type="button" class="adm-btn primary" (click)="retry.emit()">Retry</button>
        }
      </div>
    } @else if (mode === 'empty') {
      <div class="adm-card state-box" role="status">
        <h2>{{ heading }}</h2>
        <p>{{ message }}</p>
      </div>
    }
  `,
  styles: [`
    .state-box { display: grid; gap: 10px; justify-items: start; }
    .state-box h2 { margin: 0; font-size: 17px; color: #0f172a; }
    .state-box p { margin: 0; font-size: 14px; color: #475569; }
    .skeleton { height: 14px; border-radius: 8px; background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: shimmer 1.2s infinite; }
    .line-lg { width: 65%; height: 18px; } .line-md { width: 85%; } .line-sm { width: 45%; }
    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
  `],
})
export class AdminStatePanelComponent {
  @Input({ required: true }) mode!: 'loading' | 'empty' | 'error' | 'forbidden' | 'not-found' | 'unavailable';
  @Input() heading = 'Status';
  @Input() message = '';
  @Input() showRetry = false;
  @Output() retry = new EventEmitter<void>();
}

@Component({
  selector: 'ur-admin-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (totalPages > 1) {
      <nav class="pager" aria-label="Pagination">
        <span class="meta">Page {{ page }} of {{ totalPages }} ({{ totalCount }} total)</span>
        <div class="pager-btns">
          <button type="button" class="adm-btn" [disabled]="page <= 1" (click)="pageChange.emit(page - 1)">Previous</button>
          <button type="button" class="adm-btn" [disabled]="page >= totalPages" (click)="pageChange.emit(page + 1)">Next</button>
        </div>
      </nav>
    }
  `,
  styles: [`
    .pager { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 16px; }
    .meta { font-size: 13px; color: #475569; }
    .pager-btns { display: flex; gap: 8px; }
  `],
})
export class AdminPaginationComponent {
  @Input() page = 1;
  @Input() totalPages = 0;
  @Input() totalCount = 0;
  @Output() pageChange = new EventEmitter<number>();
}

@Component({
  selector: 'ur-admin-confirm-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (open) {
      <div class="backdrop" (keydown.escape)="cancel.emit()">
        <div class="dialog" role="dialog" aria-modal="true" [attr.aria-labelledby]="'dlg-title'">
          <h2 id="dlg-title">{{ title }}</h2>
          <p class="summary">{{ summary }}</p>
          @if (requireReason) {
            <label class="field">
              <span>Reason (required)</span>
              <textarea class="adm-textarea" [(ngModel)]="reasonText" name="dialogReason" required minlength="3" maxlength="500" placeholder="Enter audit reason..."></textarea>
            </label>
          }
          @if (errorText) {
            <p class="err" role="alert">{{ errorText }}</p>
          }
          <div class="dlg-actions">
            <button type="button" class="adm-btn" [disabled]="busy" (click)="cancel.emit()">Cancel</button>
            <button type="button" class="adm-btn" [class.danger]="tone === 'danger'" [class.primary]="tone !== 'danger'"
              [disabled]="busy || (requireReason && reasonText.trim().length < 3)"
              (click)="confirm.emit(reasonText.trim())">
              {{ busy ? 'Processing...' : confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: grid; place-items: center; padding: 16px; z-index: 1000; }
    .dialog { width: min(500px, 100%); background: #fff; border-radius: 16px; padding: 24px; display: grid; gap: 14px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
    .dialog h2 { margin: 0; font-size: 19px; color: #0f172a; }
    .summary { margin: 0; font-size: 14px; color: #334155; line-height: 1.5; }
    .field { display: grid; gap: 6px; font-size: 13px; font-weight: 600; color: #334155; }
    .err { margin: 0; color: #b91c1c; font-size: 13px; }
    .dlg-actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }
  `],
})
export class AdminConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm action';
  @Input() summary = '';
  @Input() confirmLabel = 'Confirm';
  @Input() tone: 'primary' | 'danger' = 'primary';
  @Input() requireReason = true;
  @Input() busy = false;
  @Input() errorText = '';
  @Output() confirm = new EventEmitter<string>();
  @Output() cancel = new EventEmitter<void>();
  reasonText = '';
}

export interface TimelineEntry {
  title: string;
  actor: string;
  atUtc: string;
  detail?: string;
}

@Component({
  selector: 'ur-admin-timeline',
  standalone: true,
  imports: [CommonModule, ColomboTimePipe],
  template: `
    <ul class="timeline">
      @for (item of items; track $index) {
        <li>
          <div class="tl-head">
            <strong>{{ item.title }}</strong>
            <span class="tl-time">{{ item.atUtc | colomboTime }}</span>
          </div>
          <div class="tl-actor">Actor: {{ item.actor }}</div>
          @if (item.detail) {
            <p class="tl-detail">{{ item.detail }}</p>
          }
        </li>
      } @empty {
        <li class="tl-empty">No recorded history yet.</li>
      }
    </ul>
  `,
  styles: [`
    .timeline { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
    .timeline li { padding: 12px 14px; border-left: 3px solid #0d47ff; background: #f8fafc; border-radius: 0 10px 10px 0; }
    .tl-head { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 14px; }
    .tl-time { font-size: 12px; color: #475569; }
    .tl-actor { font-size: 12px; color: #64748b; margin-top: 2px; }
    .tl-detail { margin: 6px 0 0; font-size: 13px; color: #1e293b; }
    .tl-empty { border-left-color: #cbd5e1 !important; color: #64748b; font-size: 13px; }
  `],
})
export class AdminTimelineComponent {
  @Input() items: TimelineEntry[] = [];
}
