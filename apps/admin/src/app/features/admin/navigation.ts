import { NavItem } from '@ur/ui/layouts/portal-shell.component';
export const navigation: NavItem[] = [
  {
    "path": "dashboard",
    "label": "Dashboard",
    "roles": [
      "admin",
      "operations",
      "academic-reviewer",
      "finance-reviewer"
    ]
  },
  {
    "path": "users",
    "label": "Users",
    "roles": [
      "admin",
      "operations"
    ]
  },
  {
    "path": "teacher-approvals",
    "label": "Teacher approvals",
    "roles": [
      "admin",
      "operations"
    ]
  },
  {
    "path": "curriculum",
    "label": "Curriculum",
    "roles": [
      "admin",
      "academic-reviewer"
    ]
  },
  {
    "path": "demo-moderation",
    "label": "Demo moderation",
    "roles": [
      "admin",
      "operations"
    ]
  },
  {
    "path": "class-management",
    "label": "Class management",
    "roles": [
      "admin",
      "operations"
    ]
  },
  {
    "path": "payments-refunds",
    "label": "Payments & refunds",
    "roles": [
      "admin",
      "finance-reviewer"
    ]
  },
  {
    "path": "payouts",
    "label": "Payouts",
    "roles": [
      "admin",
      "finance-reviewer"
    ]
  },
  {
    "path": "question-bank",
    "label": "Question bank",
    "roles": [
      "admin",
      "academic-reviewer"
    ]
  },
  {
    "path": "xact-review",
    "label": "XACT review",
    "roles": [
      "admin",
      "academic-reviewer"
    ]
  },
  {
    "path": "safety-reports",
    "label": "Safety reports",
    "roles": [
      "admin",
      "operations"
    ]
  },
  {
    "path": "support",
    "label": "Support cases",
    "roles": [
      "admin",
      "operations"
    ]
  },
  {
    "path": "audit-logs",
    "label": "Audit logs",
    "roles": [
      "admin"
    ]
  },
  {
    "path": "notifications",
    "label": "Notifications",
    "roles": [
      "admin",
      "operations",
      "academic-reviewer",
      "finance-reviewer"
    ]
  }
];
