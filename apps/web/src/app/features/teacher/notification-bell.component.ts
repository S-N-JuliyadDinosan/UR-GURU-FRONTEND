import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LanguagePreference } from '@ur/core/localization/language-preference.service';
import { TutorTextPipe } from './tutor-text.pipe';
import { TeacherNotifications } from './teacher-notifications.service';
import { noticeCopy, TeacherNotice } from './teacher-notifications.model';
import { noticeStateText } from './notification-presentation';
@Component({
  selector: 'ur-teacher-notification-bell',
  imports: [RouterLink, TutorTextPipe],
  template: ` <button
      type="button"
      class="notice-bell"
      [attr.aria-label]="
        ('Notifications' | tutorText) +
        ': ' +
        (countLabel() | tutorText) +
        (notices.unreadCount() === null ? '' : ' ' + notices.unreadCount())
      "
      aria-haspopup="dialog"
      [attr.aria-expanded]="opened()"
      (click)="open()"
    >
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </svg>
      @if (notices.unreadCount() !== null) {
        <span class="notice-count" aria-hidden="true">{{ notices.unreadCount() }}</span>
      }
    </button>
    <dialog #preview [attr.aria-labelledby]="headingId" (close)="opened.set(false)">
      <header>
        <h2 [id]="headingId">{{ 'Notifications' | tutorText }}</h2>
        <button type="button" (click)="close()">{{ 'Close' | tutorText }}</button>
      </header>
      <p role="status">{{ stateText() | tutorText }}</p>
      <p>
        {{ countLabel() | tutorText }}
        @if (notices.unreadCount() !== null) {
          : {{ notices.unreadCount() }}
        }
      </p>
      <h3>{{ 'Loaded notification preview' | tutorText }}</h3>
      <ul>
        @for (n of notices.inbox()?.items?.slice(0, 3) ?? []; track n.id) {
          <li>
            <strong>{{
              copy(n)?.title ?? ('Message unavailable in selected language.' | tutorText)
            }}</strong>
            <p>{{ copy(n)?.summary }}</p>
            <small>{{ (n.readAt ? 'Read' : 'Unread') | tutorText }}</small>
          </li>
        } @empty {
          <li>
            {{
              (notices.state() === 'ready'
                ? 'No loaded notifications.'
                : 'No confirmed preview is available.'
              ) | tutorText
            }}
          </li>
        }
      </ul>
      <a class="notice-center-link" routerLink="/teacher/notifications" (click)="close()">{{
        'Open Notification Center' | tutorText
      }}</a>
    </dialog>`,
  styles: [
    `
      :host {
        display: inline-flex;
        min-width: 0;
      }
      .notice-bell {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 46px;
        min-width: 54px;
        padding: 8px 12px;
        border-radius: 13px;
        background: #f0f6ff;
        color: #164bcc;
        border: 1px solid #a6c7fa;
        cursor: pointer;
      }
      .notice-count {
        font-weight: 750;
      }
      .notice-bell:focus-visible,
      button:focus-visible,
      a:focus-visible {
        outline: 3px solid #16bfff;
        outline-offset: 3px;
      }
      dialog {
        box-sizing: border-box;
        width: min(440px, calc(100vw - 30px));
        max-height: 85vh;
        overflow: auto;
        border: 1px solid #b7d1f8;
        border-radius: 20px;
        padding: 22px;
        background: #f7faff;
        color: #132951;
        overflow-wrap: anywhere;
      }
      dialog::backdrop {
        background: #06153699;
      }
      header {
        display: flex;
        justify-content: space-between;
        gap: 14px;
        align-items: start;
      }
      h2 {
        margin: 0;
        font-size: 21px;
      }
      h3 {
        font-size: 15px;
      }
      button,
      .notice-center-link {
        min-height: 44px;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px solid #b6ccef;
        color: #173f9c;
        background: white;
        font-weight: 650;
      }
      .notice-center-link {
        display: inline-flex;
        align-items: center;
        text-decoration: none;
      }
      ul {
        padding: 0;
        list-style: none;
      }
      li {
        padding: 14px 0;
        border-bottom: 1px solid #dbe6f5;
      }
      p {
        line-height: 1.6;
      }
      small {
        color: #425c83;
      }
    `,
  ],
})
export class NotificationBellComponent {
  private static nextId = 0;
  readonly headingId = 'notice-preview-' + ++NotificationBellComponent.nextId;
  readonly notices = inject(TeacherNotifications);
  private readonly router = inject(Router);
  private readonly language = inject(LanguagePreference);
  readonly opened = signal(false);
  @ViewChild('preview', { static: true }) private preview!: ElementRef<HTMLDialogElement>;
  readonly countLabel = computed(() =>
    this.notices.state() === 'loading'
      ? 'Unread count loading'
      : this.notices.unreadCount() === null
        ? 'Unread count unavailable'
        : 'Unread notifications',
  );
  readonly stateText = computed(() => noticeStateText(this.notices.state()));
  constructor() {
    effect(() => {
      if (!this.notices.authorized() || this.notices.state() === 'denied') this.close();
    });
  }
  ngOnInit(): void {
    this.notices.ensure();
  }
  copy(n: TeacherNotice) {
    return noticeCopy(n, this.language.current());
  }
  open(): void {
    if (!this.notices.available || !this.notices.authorized()) {
      void this.router.navigate(['/teacher/notifications']);
      return;
    }
    this.notices.ensure();
    this.preview.nativeElement.showModal();
    this.opened.set(true);
  }
  close(): void {
    if (this.preview?.nativeElement.open) this.preview.nativeElement.close();
    this.opened.set(false);
  }
}
