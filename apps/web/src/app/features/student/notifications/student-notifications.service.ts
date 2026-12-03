import { Injectable, computed, signal } from '@angular/core';

export type StudentNotificationFilter = 'All' | 'Unread' | 'Classes' | 'Payments';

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
  readonly items = signal<readonly StudentNotificationItem[]>(DEFAULT_STUDENT_NOTIFICATIONS);
  readonly readIds = signal<Record<string, boolean>>({ n3: true });
  readonly preferences = signal<StudentNotificationPreferences>({
    reminders: true,
    payments: true,
    tips: false,
  });

  readonly unreadCount = computed(
    () => this.items().filter((item) => !this.readIds()[item.id]).length,
  );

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
  }

  markAllRead(): void {
    const next: Record<string, boolean> = { ...this.readIds() };
    for (const item of this.items()) {
      next[item.id] = true;
    }
    this.readIds.set(next);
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
