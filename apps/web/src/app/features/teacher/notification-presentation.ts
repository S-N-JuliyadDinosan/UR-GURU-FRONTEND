import { NoticeCategory } from './teacher-notifications.model';
import { NoticeLoadState, NoticeMutationState } from './teacher-notifications.service';
export const categoryLabels: Record<NoticeCategory, string> = {
  account: 'Account & verification',
  approval: 'Teacher approval',
  demo: 'Demo moderation',
  class: 'Classes & enrollment',
  live: 'Live sessions',
  schedule: 'Schedule changes',
  finance: 'Payments & payouts',
  assignment: 'XACT assignments',
  support: 'Authorized support',
  unknown: 'General notification',
};
export const categoryIcons: Record<NoticeCategory, string> = {
  account: '♙',
  approval: '✓',
  demo: '▷',
  class: '▣',
  live: '◉',
  schedule: '▦',
  finance: '▤',
  assignment: '▧',
  support: '?',
  unknown: '♧',
};
export const noticeStateText = (state: NoticeLoadState): string =>
  ({
    unavailable: 'Notification integration is unavailable.',
    unauthorized: 'Sign in with an authenticated Tutor account to view notifications.',
    loading: 'Loading authorized notifications…',
    ready: 'Backend-confirmed notification inbox',
    error: 'Notifications could not be retrieved. Retry the read safely.',
    invalid: 'Notification data could not be verified. Refresh the inbox.',
    denied: 'Notification access denied. Refresh account permissions.',
  })[state];
export const mutationText = (state: NoticeMutationState, kind: 'read' | 'preferences'): string =>
  state === 'idle'
    ? ''
    : {
        pending: 'Waiting for backend confirmation…',
        uncertain: 'Outcome unknown. Reconcile using an authorized read before trying again.',
        reconciling: 'Reconciling the operation…',
        confirmed:
          kind === 'read' ? 'Read status confirmed.' : 'Notification preferences confirmed.',
        'not-applied': 'The backend confirmed that the operation was not applied.',
      }[state];
