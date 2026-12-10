import { NavItem } from '@ur/ui/layouts/portal-shell.component';

export type TutorNavGroupId = 'Workspace' | 'Teaching' | 'Account';

export interface TutorNavItem extends NavItem {
  group: TutorNavGroupId;
  icon:
    | 'dashboard'
    | 'inbox'
    | 'forum'
    | 'students'
    | 'attendance'
    | 'classes'
    | 'batches'
    | 'demo-videos'
    | 'live-sessions'
    | 'xact'
    | 'assignments'
    | 'xact-reports'
    | 'explanation-videos'
    | 'verification'
    | 'profile'
    | 'resources'
    | 'earnings'
    | 'notifications'
    | 'settings';
}

export const TUTOR_NAV_GROUPS: readonly TutorNavGroupId[] = ['Workspace', 'Teaching', 'Account'];

export const navigation: TutorNavItem[] = [
  { path: 'dashboard', label: 'Dashboard', roles: ['teacher'], group: 'Workspace', icon: 'dashboard' },
  { path: 'inbox', label: 'Tutor Inbox', roles: ['teacher'], group: 'Workspace', icon: 'inbox' },
  { path: 'forum', label: 'Subject Forum', roles: ['teacher'], group: 'Workspace', icon: 'forum' },

  { path: 'students', label: 'My Students', roles: ['teacher'], group: 'Teaching', icon: 'students' },
  { path: 'attendance', label: 'Attendance', roles: ['teacher'], group: 'Teaching', icon: 'attendance' },
  { path: 'classes', label: 'Classes', roles: ['teacher'], group: 'Teaching', icon: 'classes' },
  { path: 'batches', label: 'Batches', roles: ['teacher'], group: 'Teaching', icon: 'batches' },
  { path: 'demo-videos', label: 'Demo videos', roles: ['teacher'], group: 'Teaching', icon: 'demo-videos' },
  { path: 'live-sessions', label: 'Live sessions', roles: ['teacher'], group: 'Teaching', icon: 'live-sessions' },
  { path: 'xact', label: 'XACT paper builder', roles: ['teacher'], group: 'Teaching', icon: 'xact' },
  { path: 'assignments', label: 'Assignments', roles: ['teacher'], group: 'Teaching', icon: 'assignments' },
  { path: 'xact-reports', label: 'XACT reports', roles: ['teacher'], group: 'Teaching', icon: 'xact-reports' },
  {
    path: 'explanation-videos',
    label: 'Explanation videos',
    roles: ['teacher'],
    group: 'Teaching',
    icon: 'explanation-videos',
  },

  { path: 'verification', label: 'Verification', roles: ['teacher'], group: 'Account', icon: 'verification' },
  { path: 'profile', label: 'Profile', roles: ['teacher'], group: 'Account', icon: 'profile' },
  { path: 'resources', label: 'Resources', roles: ['teacher'], group: 'Account', icon: 'resources' },
  { path: 'earnings', label: 'Earnings', roles: ['teacher'], group: 'Account', icon: 'earnings' },
  { path: 'notifications', label: 'Notifications', roles: ['teacher'], group: 'Account', icon: 'notifications' },
  { path: 'settings', label: 'Settings & Support', roles: ['teacher'], group: 'Account', icon: 'settings' },
];
