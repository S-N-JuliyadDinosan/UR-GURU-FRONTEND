import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  StudentNotificationFilter,
  StudentNotificationPreferences,
  StudentNotificationsService,
} from '../student-notifications.service';

@Component({
  selector: 'ur-student-notifications',
  imports: [RouterLink, TranslocoPipe],
  styleUrl: '../notifications.styles.scss',
  template: `
    <div class="notifications-page">
      <div class="header-row">
        <div>
          <div class="a-kicker">{{ 'notifications.kicker' | transloco }}</div>
          <h2 class="a-title">{{ 'notifications.title' | transloco }}</h2>
          <p class="a-sub">{{ 'notifications.subtitle' | transloco }}</p>
        </div>
        <button type="button" class="btn small" (click)="markAllRead()">
          {{ 'notifications.markAllRead' | transloco }}
        </button>
      </div>

      <div class="chips" role="tablist" aria-label="Notification filters">
        <button type="button" class="chip" [class.on]="filter() === 'All'" (click)="filter.set('All')">
          {{ 'notifications.filterAll' | transloco }}
        </button>
        <button type="button" class="chip" [class.on]="filter() === 'Unread'" (click)="filter.set('Unread')">
          {{ 'notifications.filterUnread' | transloco }}
        </button>
        <button type="button" class="chip" [class.on]="filter() === 'Classes'" (click)="filter.set('Classes')">
          {{ 'notifications.filterClasses' | transloco }}
        </button>
        <button type="button" class="chip" [class.on]="filter() === 'Payments'" (click)="filter.set('Payments')">
          {{ 'notifications.filterPayments' | transloco }}
        </button>
      </div>

      @if (todayItems().length > 0) {
        <div class="a-sec">{{ 'notifications.today' | transloco }}</div>
        @for (item of todayItems(); track item.id) {
          <a
            class="card"
            [class.unread]="!readIds()[item.id]"
            [routerLink]="item.route"
            (click)="markRead(item.id)"
          >
            <div class="row-start">
              <span class="icon-round" aria-hidden="true">{{ item.icon }}</span>
              <div>
                <b>{{ item.titleText ?? (item.titleKey | transloco) }}</b>
                <p>{{ item.descText ?? (item.descKey | transloco) }}</p>
              </div>
            </div>
            @if (!readIds()[item.id]) {
              <span class="unread-dot" aria-label="Unread"></span>
            }
          </a>
        }
      }

      @if (earlierItems().length > 0) {
        <div class="a-sec">{{ 'notifications.earlier' | transloco }}</div>
        @for (item of earlierItems(); track item.id) {
          <a
            class="card"
            [class.unread]="!readIds()[item.id]"
            [routerLink]="item.route"
            (click)="markRead(item.id)"
          >
            <div class="row-start">
              <span class="icon-round" aria-hidden="true">{{ item.icon }}</span>
              <div>
                <b>{{ item.titleText ?? (item.titleKey | transloco) }}</b>
                <p>{{ item.descText ?? (item.descKey | transloco) }}</p>
              </div>
            </div>
            @if (!readIds()[item.id]) {
              <span class="unread-dot" aria-label="Unread"></span>
            }
          </a>
        }
      }

      @if (todayItems().length === 0 && earlierItems().length === 0) {
        <div class="card">
          <p style="margin: 0; font-size: 13px; color: #536784;">
            {{ 'notifications.emptyFiltered' | transloco }}
          </p>
        </div>
      }

      <button type="button" class="btn full" (click)="showPrefs.set(!showPrefs())">
        {{ 'notifications.prefsBtn' | transloco }}
      </button>

      @if (showPrefs()) {
        <section class="prefs-panel">
          <h3>{{ 'notifications.prefsTitle' | transloco }}</h3>
          <label class="pref-row">
            <div>
              <strong>{{ 'notifications.prefReminders' | transloco }}</strong>
              <small>{{ 'notifications.prefRemindersDesc' | transloco }}</small>
            </div>
            <input
              type="checkbox"
              [checked]="preferences().reminders"
              (change)="onPrefChange('reminders', $event)"
            />
          </label>
          <label class="pref-row">
            <div>
              <strong>{{ 'notifications.prefPayments' | transloco }}</strong>
              <small>{{ 'notifications.prefPaymentsDesc' | transloco }}</small>
            </div>
            <input
              type="checkbox"
              [checked]="preferences().payments"
              (change)="onPrefChange('payments', $event)"
            />
          </label>
          <label class="pref-row">
            <div>
              <strong>{{ 'notifications.prefTips' | transloco }}</strong>
              <small>{{ 'notifications.prefTipsDesc' | transloco }}</small>
            </div>
            <input
              type="checkbox"
              [checked]="preferences().tips"
              (change)="onPrefChange('tips', $event)"
            />
          </label>
        </section>
      }
    </div>
  `,
})
export class NotificationsPageComponent {
  private readonly notificationsService = inject(StudentNotificationsService);

  readonly filter = signal<StudentNotificationFilter>('All');
  readonly readIds = this.notificationsService.readIds;
  readonly preferences = this.notificationsService.preferences;
  readonly showPrefs = signal<boolean>(false);

  private readonly filteredItems = computed(() =>
    this.notificationsService.filterItems(this.filter()),
  );

  readonly todayItems = computed(() => this.filteredItems().filter((i) => i.group === 'today'));
  readonly earlierItems = computed(() => this.filteredItems().filter((i) => i.group === 'earlier'));

  ngOnInit(): void {
    if (this.session.previewRole() || !this.session.current()) {
      return;
    }

    this.api.get<NotificationPagedDto>('/notifications?page=1&pageSize=20').subscribe({
      next: (res) => {
        const nowDay = new Date().toDateString();
        const mapped: NotificationItem[] = (res.items ?? []).map((n) => {
          const isToday = new Date(n.createdAtUtc).toDateString() === nowDay;
          const isPayment = (n.type || '').toLowerCase().includes('payment');
          return {
            id: n.id,
            group: isToday ? 'today' : 'earlier',
            category: isPayment ? 'Payments' : 'Classes',
            icon: isPayment ? '▤' : '◷',
            titleKey: '',
            descKey: '',
            titleText: n.title,
            descText: n.message,
            route: isPayment ? '/student/payments' : '/student/classes',
          };
        });
        this.items.set(mapped);
        const readMap: Record<string, boolean> = {};
        for (const n of res.items ?? []) {
          readMap[n.id] = n.isRead;
        }
        this.readIds.set(readMap);
      },
    });

    this.api.get<{ unreadCount: number }>('/notifications/unread-count').subscribe({
      next: (res) => this.unreadCount.set(res.unreadCount),
    });
  }

  markRead(id: string): void {
    this.notificationsService.markRead(id);
  }

  markAllRead(): void {
    this.notificationsService.markAllRead();
  }

  onPrefChange(key: keyof StudentNotificationPreferences, event: Event): void {
    const target = event.target as HTMLInputElement | null;
    if (!target) return;
    this.notificationsService.setPreference(key, target.checked);
  }
}
