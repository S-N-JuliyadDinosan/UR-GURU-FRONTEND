import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

type NotificationFilter = 'All' | 'Unread' | 'Classes' | 'Payments';

interface NotificationItem {
  readonly id: string;
  readonly group: 'today' | 'earlier';
  readonly category: 'Classes' | 'Payments';
  readonly icon: string;
  readonly titleKey: string;
  readonly descKey: string;
  readonly route: string;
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
                <b>{{ item.titleKey | transloco }}</b>
                <p>{{ item.descKey | transloco }}</p>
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
                <b>{{ item.titleKey | transloco }}</b>
                <p>{{ item.descKey | transloco }}</p>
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
export class NotificationsPageComponent {
  readonly filter = signal<NotificationFilter>('All');
  readonly readIds = signal<Record<string, boolean>>({ n3: true });
  readonly showPrefs = signal<boolean>(false);

  private readonly filteredItems = computed(() => {
    const f = this.filter();
    const read = this.readIds();
    return ITEMS.filter((item) => {
      if (f === 'Unread') return !read[item.id];
      if (f === 'Classes') return item.category === 'Classes';
      if (f === 'Payments') return item.category === 'Payments';
      return true;
    });
  });

  readonly todayItems = computed(() => this.filteredItems().filter((i) => i.group === 'today'));
  readonly earlierItems = computed(() => this.filteredItems().filter((i) => i.group === 'earlier'));

  markRead(id: string): void {
    this.readIds.update((curr) => ({ ...curr, [id]: true }));
  }

  markAllRead(): void {
    this.readIds.set({ n1: true, n2: true, n3: true });
  }
}
