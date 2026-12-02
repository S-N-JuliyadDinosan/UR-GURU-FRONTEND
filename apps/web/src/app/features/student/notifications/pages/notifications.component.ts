import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

type NotificationFilter = 'All' | 'Unread' | 'Classes' | 'Payments';

interface NotificationItem {
  readonly id: string;
  readonly group: 'today' | 'earlier';
  readonly category: 'Classes' | 'Payments';
  readonly icon: string;
  readonly titleKey: string;
  readonly descKey: string;
  readonly titleText?: string;
  readonly descText?: string;
  readonly route: string;
}

interface NotificationDto {
  id: string;
  type: string;
  title: string;
  message: string;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  isRead: boolean;
  createdAtUtc: string;
}

interface NotificationPagedDto {
  items: NotificationDto[];
}

const ITEMS: readonly NotificationItem[] = [
  {
    id: 'n1',
    group: 'today',
    category: 'Classes',
    icon: '◷',
    titleKey: 'notifications.n1Title',
    descKey: 'notifications.n1Desc',
    route: '/student/classes/cls-math-12-active',
  },
  {
    id: 'n2',
    group: 'today',
    category: 'Classes',
    icon: '✓',
    titleKey: 'notifications.n2Title',
    descKey: 'notifications.n2Desc',
    route: '/student/demo-videos',
  },
  {
    id: 'n3',
    group: 'earlier',
    category: 'Payments',
    icon: '▤',
    titleKey: 'notifications.n3Title',
    descKey: 'notifications.n3Desc',
    route: '/student/payments',
  },
];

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
            <input type="checkbox" checked />
          </label>
          <label class="pref-row">
            <div>
              <strong>{{ 'notifications.prefPayments' | transloco }}</strong>
              <small>{{ 'notifications.prefPaymentsDesc' | transloco }}</small>
            </div>
            <input type="checkbox" checked />
          </label>
          <label class="pref-row">
            <div>
              <strong>{{ 'notifications.prefTips' | transloco }}</strong>
              <small>{{ 'notifications.prefTipsDesc' | transloco }}</small>
            </div>
            <input type="checkbox" />
          </label>
        </section>
      }
    </div>
  `,
})
export class NotificationsPageComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);

  readonly filter = signal<NotificationFilter>('All');
  readonly items = signal<readonly NotificationItem[]>(ITEMS);
  readonly readIds = signal<Record<string, boolean>>({ n3: true });
  readonly unreadCount = signal<number | null>(null);
  readonly showPrefs = signal<boolean>(false);

  private readonly filteredItems = computed(() => {
    const f = this.filter();
    const read = this.readIds();
    return this.items().filter((item) => {
      if (f === 'Unread') return !read[item.id];
      if (f === 'Classes') return item.category === 'Classes';
      if (f === 'Payments') return item.category === 'Payments';
      return true;
    });
  });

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
    const wasRead = this.readIds()[id];
    this.readIds.update((curr) => ({ ...curr, [id]: true }));
    if (!wasRead && !this.session.previewRole() && this.session.current()) {
      this.api.patch(`/notifications/${id}/read`, {}).subscribe();
      this.unreadCount.update((c) => (c !== null && c > 0 ? c - 1 : c));
    }
  }

  markAllRead(): void {
    const curr = this.readIds();
    const unread = this.items().filter((i) => !curr[i.id]);
    const nextMap: Record<string, boolean> = { ...curr };
    for (const item of this.items()) {
      nextMap[item.id] = true;
    }
    this.readIds.set(nextMap);
    if (!this.session.previewRole() && this.session.current()) {
      for (const item of unread) {
        this.api.patch(`/notifications/${item.id}/read`, {}).subscribe();
      }
      this.unreadCount.set(0);
    }
  }
}
