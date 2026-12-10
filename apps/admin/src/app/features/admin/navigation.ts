import { PortalRole } from '@ur/models/session';

export interface AdminNavItem {
  path: string;
  labelKey: string;
  fallbackLabel: string;
  roles: PortalRole[];
}

export interface AdminNavGroup {
  groupKey: string;
  fallbackGroup: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    groupKey: 'admin.groups.overview',
    fallbackGroup: 'Overview',
    items: [
      { path: 'dashboard', labelKey: 'admin.nav.dashboard', fallbackLabel: 'Operations Dashboard', roles: ['admin', 'hr', 'operations', 'academic-reviewer', 'finance-reviewer'] },
      { path: 'notifications', labelKey: 'admin.nav.notifications', fallbackLabel: 'Notifications', roles: ['admin', 'hr', 'operations', 'academic-reviewer', 'finance-reviewer'] },
    ],
  },
  {
    groupKey: 'admin.groups.people',
    fallbackGroup: 'People & Verification',
    items: [
      { path: 'teacher-approvals', labelKey: 'admin.nav.teacherReviews', fallbackLabel: 'Teacher Reviews', roles: ['admin', 'hr', 'operations'] },
      { path: 'teachers', labelKey: 'admin.nav.teachers', fallbackLabel: 'Teacher Directory', roles: ['admin', 'operations'] },
      { path: 'users', labelKey: 'admin.nav.users', fallbackLabel: 'User Directory', roles: ['admin', 'operations'] },
    ],
  },
  {
    groupKey: 'admin.groups.learning',
    fallbackGroup: 'Learning & Moderation',
    items: [
      { path: 'class-management', labelKey: 'admin.nav.classes', fallbackLabel: 'Class Offerings', roles: ['admin', 'operations'] },
      { path: 'demo-moderation', labelKey: 'admin.nav.demos', fallbackLabel: 'Demo Moderation', roles: ['admin', 'operations'] },
    ],
  },
  {
    groupKey: 'admin.groups.finance',
    fallbackGroup: 'Finance',
    items: [
      { path: 'payments-refunds', labelKey: 'admin.nav.refunds', fallbackLabel: 'Refunds', roles: ['admin', 'finance-reviewer'] },
      { path: 'payouts', labelKey: 'admin.nav.payouts', fallbackLabel: 'Payouts', roles: ['admin', 'finance-reviewer'] },
    ],
  },
  {
    groupKey: 'admin.groups.oversight',
    fallbackGroup: 'Oversight & Account',
    items: [
      { path: 'audit-logs', labelKey: 'admin.nav.auditLogs', fallbackLabel: 'Audit Activity', roles: ['admin'] },
    ],
  },
  {
    groupKey: 'admin.groups.modules',
    fallbackGroup: 'Platform Modules',
    items: [
      { path: 'curriculum', labelKey: 'admin.nav.curriculum', fallbackLabel: 'Curriculum', roles: ['admin', 'academic-reviewer'] },
      { path: 'al-resources', labelKey: 'admin.nav.alResources', fallbackLabel: 'A/L Resource Catalog', roles: ['admin'] },
      { path: 'question-bank', labelKey: 'admin.nav.questionBank', fallbackLabel: 'Question Bank', roles: ['admin', 'academic-reviewer'] },
      { path: 'xact-review', labelKey: 'admin.nav.xactReview', fallbackLabel: 'XACT Review', roles: ['admin', 'academic-reviewer'] },
      { path: 'safety-reports', labelKey: 'admin.nav.safetyReports', fallbackLabel: 'Safety Reports', roles: ['admin', 'operations'] },
      { path: 'support', labelKey: 'admin.nav.support', fallbackLabel: 'Support Cases', roles: ['admin', 'operations'] },
    ],
  },
  {
    groupKey: 'admin.groups.preferences',
    fallbackGroup: 'Preferences',
    items: [
      { path: 'settings', labelKey: 'admin.nav.settings', fallbackLabel: 'Settings', roles: ['admin', 'hr', 'operations', 'academic-reviewer', 'finance-reviewer'] },
    ],
  },
];
