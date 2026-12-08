import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Output,
  QueryList,
  ViewChild,
  ViewChildren,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  StudentNotificationFilter,
  StudentNotificationPreferences,
  StudentNotificationsService,
} from './student-notifications.service';

export type NotificationsPanelCloseReason = 'button' | 'escape' | 'outside' | 'navigate';

@Component({
  selector: 'ur-student-notifications-panel',
  imports: [RouterLink, TranslocoPipe],
  template: `
    <section
      #panelRoot
      class="notifications-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby="student-notifications-panel-title"
      tabindex="-1"
    >
      <div class="panel-top">
        <div class="panel-title-group">
          <h2 id="student-notifications-panel-title">{{ 'notifications.title' | transloco }}</h2>
          @if (notifications.unreadCount() > 0) {
            <span class="unread-pill">{{ notifications.unreadCount() }}</span>
          }
        </div>

        <div class="panel-top-actions">
          <button type="button" class="mark-all-btn" (click)="notifications.markAllRead()">
            {{ 'notifications.markAllRead' | transloco }}
          </button>
          <button
            type="button"
            class="close-btn"
            aria-label="Close notifications"
            (click)="closePanel.emit('button')"
          >
            ×
          </button>
        </div>
      </div>

      <div
        class="filter-row"
        role="tablist"
        aria-label="Notification filters"
        (keydown)="onFilterKeydown($event)"
      >
        @for (tab of filters; track tab.id; let idx = $index) {
          <button
            #filterBtn
            type="button"
            role="tab"
            class="filter-chip"
            [class.on]="filter() === tab.id"
            [attr.aria-selected]="filter() === tab.id"
            [attr.tabindex]="filter() === tab.id ? 0 : -1"
            (click)="filter.set(tab.id)"
          >
            {{ tab.labelKey | transloco }}
          </button>
        }
      </div>

      <div class="panel-body">
        @if (todayItems().length > 0) {
          <div class="group-heading">{{ 'notifications.today' | transloco }}</div>
          @for (item of todayItems(); track item.id) {
            <a
              class="notif-row"
              [class.unread]="!notifications.readIds()[item.id]"
              [routerLink]="item.route"
              (click)="onItemClick(item.id)"
            >
              <span class="notif-icon" aria-hidden="true">{{ item.icon }}</span>
              <span class="notif-copy">
                <strong>{{ item.titleKey | transloco }}</strong>
                <span>{{ item.descKey | transloco }}</span>
              </span>
              @if (!notifications.readIds()[item.id]) {
                <span class="unread-dot" aria-label="Unread"></span>
              }
            </a>
          }
        }

        @if (earlierItems().length > 0) {
          <div class="group-heading">{{ 'notifications.earlier' | transloco }}</div>
          @for (item of earlierItems(); track item.id) {
            <a
              class="notif-row"
              [class.unread]="!notifications.readIds()[item.id]"
              [routerLink]="item.route"
              (click)="onItemClick(item.id)"
            >
              <span class="notif-icon" aria-hidden="true">{{ item.icon }}</span>
              <span class="notif-copy">
                <strong>{{ item.titleKey | transloco }}</strong>
                <span>{{ item.descKey | transloco }}</span>
              </span>
              @if (!notifications.readIds()[item.id]) {
                <span class="unread-dot" aria-label="Unread"></span>
              }
            </a>
          }
        }

        @if (todayItems().length === 0 && earlierItems().length === 0) {
          <div class="empty-state">
            {{ 'notifications.emptyFiltered' | transloco }}
          </div>
        }

        <div class="prefs-section">
          <button
            type="button"
            class="prefs-toggle"
            [attr.aria-expanded]="showPrefs()"
            (click)="showPrefs.set(!showPrefs())"
          >
            {{ 'notifications.prefsBtn' | transloco }}
          </button>

          @if (showPrefs()) {
            <div class="prefs-box">
              <h3>{{ 'notifications.prefsTitle' | transloco }}</h3>
              <label class="pref-item">
                <span>
                  <strong>{{ 'notifications.prefReminders' | transloco }}</strong>
                  <small>{{ 'notifications.prefRemindersDesc' | transloco }}</small>
                </span>
                <input
                  type="checkbox"
                  [checked]="notifications.preferences().reminders"
                  (change)="onPrefChange('reminders', $event)"
                />
              </label>
              <label class="pref-item">
                <span>
                  <strong>{{ 'notifications.prefPayments' | transloco }}</strong>
                  <small>{{ 'notifications.prefPaymentsDesc' | transloco }}</small>
                </span>
                <input
                  type="checkbox"
                  [checked]="notifications.preferences().payments"
                  (change)="onPrefChange('payments', $event)"
                />
              </label>
              <label class="pref-item">
                <span>
                  <strong>{{ 'notifications.prefTips' | transloco }}</strong>
                  <small>{{ 'notifications.prefTipsDesc' | transloco }}</small>
                </span>
                <input
                  type="checkbox"
                  [checked]="notifications.preferences().tips"
                  (change)="onPrefChange('tips', $event)"
                />
              </label>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: min(392px, calc(100vw - 32px));
      z-index: 50;
    }

    .notifications-panel {
      display: flex;
      flex-direction: column;
      width: 100%;
      max-height: min(520px, calc(100dvh - 88px));
      background-color: #ffffff;
      background-image:
        linear-gradient(150deg, #f8fbffb3, #edf6ffc7),
        url('/illustrations/bell.svg'),
        url('/assets/ur-guru-top-wave.svg'),
        url('/assets/ur-guru-soft-wave.svg');
      background-position: center, right 16px top 56px, right top, bottom center;
      background-size: cover, 52px, 100% 150px, 100% 96px;
      background-repeat: no-repeat;
      border: 1px solid #c9ddf7;
      border-radius: 16px;
      box-shadow: 0 18px 44px rgba(9, 30, 80, 0.15), 0 4px 12px rgba(9, 30, 80, 0.06);
      color: #0e1d44;
      overflow: hidden;
      box-sizing: border-box;
      outline: none;
    }

    .panel-top {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 14px 10px;
      border-bottom: 1px solid #d0e2f8;
      background: linear-gradient(105deg, #eef5ff 10%, #d5e5fc);
    }

    .panel-title-group {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }

    .panel-title-group h2 {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 800;
      color: #07173f;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .unread-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background: #e8f1ff;
      color: #0d47ff;
      font-size: 0.72rem;
      font-weight: 800;
      flex-shrink: 0;
    }

    .panel-top-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .mark-all-btn {
      min-height: 30px;
      padding: 4px 10px;
      border: 1px solid #cfe0fa;
      border-radius: 9px;
      background: #f5f9ff;
      color: #0733d8;
      font: inherit;
      font-size: 0.75rem;
      font-weight: 750;
      cursor: pointer;
      white-space: nowrap;
    }

    .mark-all-btn:hover {
      background: #eaf3ff;
      border-color: #a9ccfa;
    }

    .close-btn {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      padding: 0;
      border: 1px solid #e2ecf9;
      border-radius: 9px;
      background: #ffffff;
      color: #475569;
      font: inherit;
      font-size: 1.15rem;
      line-height: 1;
      cursor: pointer;
      flex-shrink: 0;
    }

    .close-btn:hover {
      background: #f1f6fe;
      color: #07173f;
    }

    .filter-row {
      flex-shrink: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 9px 14px;
      border-bottom: 1px solid #dce9fb;
    }

    .filter-chip {
      border: 1px solid #d2e3f8;
      background: #ffffff;
      color: #475569;
      border-radius: 999px;
      padding: 5px 11px;
      font: inherit;
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;
      line-height: 1.2;
    }

    .filter-chip.on {
      border-color: #0874ed;
      background: #0874ed;
      color: #ffffff;
    }

    .panel-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      overscroll-behavior: contain;
      padding: 10px 12px 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .group-heading {
      margin: 4px 2px 2px;
      font-size: 0.73rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #526487;
    }

    .notif-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 9px 11px;
      border: 1px solid #e2ecf9;
      border-radius: 12px;
      background: #ffffff;
      color: inherit;
      text-decoration: none;
      transition: background-color 140ms ease, border-color 140ms ease;
      box-sizing: border-box;
    }

    .notif-row:hover {
      background: #f5f9ff;
      border-color: #b7d2fa;
    }

    .notif-row.unread {
      border-left: 3px solid #0d47ff;
      background: #f8fbff;
    }

    .notif-icon {
      width: 32px;
      height: 32px;
      border-radius: 10px;
      background: #e8f4ff;
      color: #0d47ff;
      display: grid;
      place-items: center;
      font-size: 0.92rem;
      font-weight: 700;
      flex-shrink: 0;
      margin-top: 1px;
    }

    .notif-copy {
      flex: 1;
      min-width: 0;
      display: grid;
      gap: 2px;
    }

    .notif-copy strong {
      font-size: 0.81rem;
      font-weight: 750;
      color: #07173f;
      line-height: 1.3;
    }

    .notif-copy span {
      font-size: 0.74rem;
      color: #536784;
      line-height: 1.38;
      overflow-wrap: anywhere;
    }

    .unread-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #0d47ff;
      flex-shrink: 0;
      margin-top: 6px;
    }

    .empty-state {
      padding: 16px 12px;
      text-align: center;
      font-size: 0.8rem;
      color: #536784;
      background: #f8fbff;
      border: 1px dashed #d6e4f8;
      border-radius: 12px;
    }

    .prefs-section {
      margin-top: 4px;
      padding-top: 8px;
      border-top: 1px solid #dce9fb;
    }

    .prefs-toggle {
      width: 100%;
      min-height: 36px;
      padding: 7px 12px;
      border-radius: 10px;
      border: 1px solid #cfe0fa;
      background: #ffffff;
      color: #0733d8;
      font: inherit;
      font-size: 0.78rem;
      font-weight: 750;
      cursor: pointer;
    }

    .prefs-toggle:hover {
      background: #f4f9ff;
    }

    .prefs-box {
      margin-top: 8px;
      padding: 10px 12px;
      border: 1px solid #d6e4f8;
      border-radius: 12px;
      background: #f9fcff;
    }

    .prefs-box h3 {
      margin: 0 0 6px;
      font-size: 0.82rem;
      font-weight: 800;
      color: #07173f;
    }

    .pref-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 7px 0;
      border-bottom: 1px solid #e7effb;
      cursor: pointer;
    }

    .pref-item:last-child {
      border-bottom: 0;
      padding-bottom: 2px;
    }

    .pref-item strong {
      display: block;
      font-size: 0.77rem;
      color: #07173f;
    }

    .pref-item small {
      display: block;
      font-size: 0.69rem;
      color: #536784;
    }

    .pref-item input {
      width: 16px;
      height: 16px;
      accent-color: #0d47ff;
      flex-shrink: 0;
    }

    @media (max-width: 760px) {
      :host {
        position: fixed;
        top: 68px;
        left: 10px;
        right: 10px;
        width: auto;
        max-width: none;
      }

      .notifications-panel {
        max-height: calc(100dvh - 142px - env(safe-area-inset-bottom));
      }

      .panel-top {
        padding: 10px 12px;
      }

      .mark-all-btn {
        padding: 4px 8px;
        font-size: 0.72rem;
      }
    }
  `],
})
export class StudentNotificationsPanelComponent implements AfterViewInit {
  readonly notifications = inject(StudentNotificationsService);

  @Output() readonly closePanel = new EventEmitter<NotificationsPanelCloseReason>();
  @ViewChild('panelRoot') private readonly panelRoot?: ElementRef<HTMLElement>;
  @ViewChildren('filterBtn') private readonly filterButtons?: QueryList<ElementRef<HTMLButtonElement>>;

  readonly filters: readonly { id: StudentNotificationFilter; labelKey: string }[] = [
    { id: 'All', labelKey: 'notifications.filterAll' },
    { id: 'Unread', labelKey: 'notifications.filterUnread' },
    { id: 'Classes', labelKey: 'notifications.filterClasses' },
    { id: 'Payments', labelKey: 'notifications.filterPayments' },
  ];

  readonly filter = signal<StudentNotificationFilter>('All');
  readonly showPrefs = signal(false);

  private readonly filteredItems = computed(() => this.notifications.filterItems(this.filter()));
  readonly todayItems = computed(() => this.filteredItems().filter((i) => i.group === 'today'));
  readonly earlierItems = computed(() => this.filteredItems().filter((i) => i.group === 'earlier'));

  ngAfterViewInit(): void {
    this.panelRoot?.nativeElement.focus({ preventScroll: true });
  }

  onItemClick(id: string): void {
    this.notifications.markRead(id);
    this.closePanel.emit('navigate');
  }

  onPrefChange(key: keyof StudentNotificationPreferences, event: Event): void {
    const target = event.target as HTMLInputElement | null;
    if (!target) return;
    this.notifications.setPreference(key, target.checked);
  }

  onFilterKeydown(event: KeyboardEvent): void {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const currentIdx = this.filters.findIndex((f) => f.id === this.filter());
    let nextIdx = currentIdx;
    if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % this.filters.length;
    else if (event.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + this.filters.length) % this.filters.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = this.filters.length - 1;

    this.filter.set(this.filters[nextIdx].id);
    this.filterButtons?.get(nextIdx)?.nativeElement.focus({ preventScroll: true });
  }
}
