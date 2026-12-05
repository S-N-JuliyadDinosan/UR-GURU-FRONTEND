import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherNotifications } from '../../teacher-notifications.service';
import {
  NoticeCategory,
  NoticeQuery,
  TeacherNotice,
  noticeCopy,
  noticeRoute,
  validNoticeQuery,
} from '../../teacher-notifications.model';
import {
  categoryIcons,
  categoryLabels,
  mutationText,
  noticeStateText,
} from '../../notification-presentation';
@Component({
  selector: 'ur-teacher-notifications',
  imports: [TutorTextPipe, RouterLink],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsPageComponent {
  protected readonly notices = inject(TeacherNotifications);
  private readonly language = inject(LanguagePreference);
  protected get categoryLabels(): Record<NoticeCategory, string> {
    return categoryLabels;
  }
  protected get icons(): Record<NoticeCategory, string> {
    return categoryIcons;
  }
  protected readonly route = noticeRoute;
  protected readonly validation = signal('');
  protected readonly stateText = computed(() => noticeStateText(this.notices.state()));
  protected readonly readText = computed(() => mutationText(this.notices.readState(), 'read'));
  protected readonly saveText = computed(() =>
    mutationText(this.notices.saveState(), 'preferences'),
  );
  protected readonly prefText = computed(() =>
    this.notices.preferenceState() === 'ready'
      ? 'Backend-confirmed notification preferences.'
      : this.notices.preferenceState() === 'unavailable'
        ? 'Notification preferences unavailable.'
        : noticeStateText(this.notices.preferenceState()),
  );
  protected readonly emptyText = computed(() =>
    this.notices.inbox()?.total === 0
      ? this.notices.query().read !== 'all' ||
        this.notices.query().category ||
        this.notices.query().from
        ? 'No notifications match these filters.'
        : 'Your authorized inbox is empty.'
      : 'No loaded notifications. The full inbox size is not confirmed.',
  );
  @ViewChild('detail', { static: true }) private detail!: ElementRef<HTMLDialogElement>;
  private opener: HTMLElement | null = null;
  constructor() {
    effect(() => {
      if (!this.notices.selected() && this.detail?.nativeElement.open)
        this.detail.nativeElement.close();
    });
  }
  ngOnInit(): void {
    this.notices.ensure();
    if (this.notices.preferenceState() !== 'ready' && this.notices.preferenceState() !== 'loading')
      this.notices.loadPreferences();
  }
  protected copy(n: TeacherNotice) {
    return noticeCopy(n, this.language.current());
  }
  protected date(value: string): string {
    return new Intl.DateTimeFormat(this.language.current(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Colombo',
    }).format(Date.parse(value));
  }
  protected open(id: string, event: Event): void {
    if (this.notices.select(id)) {
      this.opener = event.currentTarget as HTMLElement;
      this.detail.nativeElement.showModal();
    }
  }
  protected close(): void {
    this.detail.nativeElement.close();
    this.closed();
  }
  protected closed(): void {
    this.notices.closeDetail();
    if (this.opener?.isConnected) this.opener.focus();
    this.opener = null;
  }
  protected filter(event: SubmitEvent): void {
    event.preventDefault();
    const f = event.currentTarget as HTMLFormElement;
    const value = (key: string) =>
      (f.elements.namedItem(key) as HTMLInputElement | HTMLSelectElement)?.value ?? '';
    const q: NoticeQuery = {
      read: value('read') as NoticeQuery['read'],
      category: (value('category') || null) as NoticeCategory | null,
      from: value('from') || null,
      to: value('to') || null,
      cursor: null,
    };
    this.validation.set(
      !validNoticeQuery(q)
        ? 'Choose a valid complete date range.'
        : this.notices.filter(q)
          ? ''
          : 'These notification filters are unavailable.',
    );
  }
}
