import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiClient } from '@ur/api/http/api-client.service';
import { SessionService } from '@ur/core/auth/session.service';

export type StudentNotificationFilter = 'All' | 'Unread' | 'Classes' | 'Payments';

interface BackendNotificationDto {
  id: string;
  type: string;
  title: string;
  message: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  isRead: boolean;
  createdAtUtc: string;
}

interface BackendNotificationPage {
  items: BackendNotificationDto[];
}

export interface StudentNotificationItem {
  readonly id: string;
  readonly group: 'today' | 'earlier';
  readonly category: 'Classes' | 'Payments';
  readonly icon: string;
  readonly titleKey: string;
  readonly descKey: string;
  readonly route: string;
}

export interface StudentNotificationPreferences {
  readonly reminders: boolean;
  readonly payments: boolean;
  readonly tips: boolean;
}

export const DEFAULT_STUDENT_NOTIFICATIONS: readonly StudentNotificationItem[] = [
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

@Injectable({ providedIn: 'root' })
export class StudentNotificationsService {
  private readonly api = inject(ApiClient, { optional: true });
  private readonly session = inject(SessionService, { optional: true });

  readonly items = signal<readonly StudentNotificationItem[]>(DEFAULT_STUDENT_NOTIFICATIONS);
  readonly readIds = signal<Record<string, boolean>>({ n3: true });
  readonly loading = signal(false);
  readonly error = signal('');
  readonly preferences = signal<StudentNotificationPreferences>({
    reminders: true,
    payments: true,
    tips: false,
  });

  readonly unreadCount = computed(
    () => this.items().filter((item) => !this.readIds()[item.id]).length,
  );

  load(): void {
    const current = this.session?.current();
    if (!this.api || !current?.accessToken || this.session?.previewRole()) return;
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.api.get<BackendNotificationPage>('/notifications/?page=1&pageSize=50').subscribe({
      next: (page) => {
        this.loading.set(false);
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        const readMap: Record<string, boolean> = {};
        const mapped: StudentNotificationItem[] = (page?.items ?? []).map((n) => {
          if (n.isRead) readMap[n.id] = true;
          const isToday = now - Date.parse(n.createdAtUtc) < oneDayMs;
          const lowerType = (n.type || '').toLowerCase();
          const isPayment = lowerType.includes('payment') || lowerType.includes('refund') || lowerType.includes('order');
          return {
            id: n.id,
            group: isToday ? 'today' : 'earlier',
            category: isPayment ? 'Payments' : 'Classes',
            icon: isPayment ? '▤' : '◷',
            titleKey: n.title,
            descKey: n.message,
            route: isPayment ? '/student/payments' : '/student/classes',
          };
        });
        this.items.set(mapped);
        this.readIds.set(readMap);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.detail || err?.error?.error || 'Could not load notifications.');
      },
    });
  }

  filterItems(filter: StudentNotificationFilter): readonly StudentNotificationItem[] {
    const read = this.readIds();
    return this.items().filter((item) => {
      if (filter === 'Unread') return !read[item.id];
      if (filter === 'Classes') return item.category === 'Classes';
      if (filter === 'Payments') return item.category === 'Payments';
      return true;
    });
  }

  markRead(id: string): void {
    if (this.readIds()[id]) return;
    this.readIds.update((curr) => ({ ...curr, [id]: true }));
    const current = this.session?.current();
    if (this.api && current?.accessToken && !this.session?.previewRole()) {
      this.api.patch(`/notifications/${encodeURIComponent(id)}/read`, {}).subscribe({ error: () => {} });
    }
  }

  markAllRead(): void {
    const unread = this.items().filter((item) => !this.readIds()[item.id]);
    const next: Record<string, boolean> = { ...this.readIds() };
    for (const item of this.items()) {
      next[item.id] = true;
    }
    this.readIds.set(next);
    const current = this.session?.current();
    if (this.api && current?.accessToken && !this.session?.previewRole()) {
      for (const item of unread) {
        this.api.patch(`/notifications/${encodeURIComponent(item.id)}/read`, {}).subscribe({ error: () => {} });
      }
    }
  }

  setPreference(key: keyof StudentNotificationPreferences, enabled: boolean): void {
    this.preferences.update((curr) => ({ ...curr, [key]: enabled }));
  }

  resetForTesting(
    items: readonly StudentNotificationItem[] = DEFAULT_STUDENT_NOTIFICATIONS,
    readIds: Record<string, boolean> = { n3: true },
  ): void {
    this.items.set(items);
    this.readIds.set(readIds);
    this.preferences.set({ reminders: true, payments: true, tips: false });
  }
}
