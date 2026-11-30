import { Component, EventEmitter, HostListener, Input, Output, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  BarChart2,
  BookOpen,
  Calendar,
  HelpCircle,
  Home,
  Library,
  LucideAngularModule,
  LucideIconData,
  MessageSquare,
  Network,
  Search,
  Settings,
  Sparkles,
  SquareCheck,
} from 'lucide-angular';

export interface StudentSidebarItem {
  label: string;
  path: string;
  matchPrefixes: string[];
  icon: LucideIconData;
}

export interface StudentSidebarGroup {
  heading: string;
  items: StudentSidebarItem[];
}

export const STUDENT_SIDEBAR_GROUPS: StudentSidebarGroup[] = [
  {
    heading: 'LEARNING',
    items: [
      {
        label: 'Home',
        path: '/student/dashboard',
        matchPrefixes: ['/student/dashboard'],
        icon: Home,
      },
      {
        label: 'Explore',
        path: '/student/subjects',
        matchPrefixes: ['/student/subjects', '/student/teachers', '/student/demo-videos', '/student/matching', '/student/saved'],
        icon: Search,
      },
      {
        label: 'My Classes',
        path: '/student/classes',
        matchPrefixes: ['/student/classes', '/student/live-class', '/student/enrollment'],
        icon: BookOpen,
      },
      {
        label: 'Forum',
        path: '/student/forum',
        matchPrefixes: ['/student/forum'],
        icon: MessageSquare,
      },
    ],
  },
  {
    heading: 'YOUR WORKSPACE',
    items: [
      {
        label: 'Learning Resources',
        path: '/student/materials',
        matchPrefixes: ['/student/materials'],
        icon: Library,
      },
      {
        label: 'Assessments',
        path: '/student/assignments',
        matchPrefixes: ['/student/assignments', '/student/xact', '/student/xact-attempt', '/student/xact-results'],
        icon: SquareCheck,
      },
      {
        label: 'My Progress',
        path: '/student/progress',
        matchPrefixes: ['/student/progress'],
        icon: BarChart2,
      },
      {
        label: 'AI Learning Assistant',
        path: '/student/ai-assistant',
        matchPrefixes: ['/student/ai-assistant'],
        icon: Sparkles,
      },
      {
        label: 'Exam Readiness',
        path: '/student/exam-readiness',
        matchPrefixes: ['/student/exam-readiness'],
        icon: Calendar,
      },
      {
        label: 'Career Counselling',
        path: '/student/extended-services',
        matchPrefixes: ['/student/extended-services'],
        icon: Network,
      },
      {
        label: 'Settings',
        path: '/student/account-settings',
        matchPrefixes: ['/student/account-settings', '/student/payments'],
        icon: Settings,
      },
      {
        label: 'Help & Support',
        path: '/student/support',
        matchPrefixes: ['/student/support'],
        icon: HelpCircle,
      },
    ],
  },
];

@Component({
  selector: 'ur-student-sidebar',
  imports: [RouterLink, LucideAngularModule],
  template: `
    @if (mobileOpen) {
      <div class="sidebar-backdrop" (click)="closeMobile.emit()" aria-hidden="true"></div>
    }

    <aside
      class="student-sidebar"
      [class.mobile-open]="mobileOpen"
      aria-label="Student portal navigation"
    >
      <a routerLink="/student/dashboard" class="sidebar-brand" (click)="onNavigate()">
        <img src="/assets/ur-guru-logo-clean.png" alt="UR GURU" width="36" height="36" />
        <span>UR GURU</span>
      </a>

      <nav class="sidebar-nav" aria-label="Primary">
        @for (group of groups; track group.heading) {
          <div class="nav-group">
            <h2 class="group-heading">{{ group.heading }}</h2>
            <ul class="nav-list">
              @for (item of group.items; track item.path) {
                <li>
                  <a
                    [routerLink]="item.path"
                    class="nav-item"
                    [class.active]="isActive(item)"
                    [attr.aria-current]="isActive(item) ? 'page' : null"
                    (click)="onNavigate()"
                  >
                    <lucide-icon
                      [img]="item.icon"
                      [size]="17"
                      [strokeWidth]="1.85"
                      class="nav-icon"
                      aria-hidden="true"
                    />
                    <span class="nav-label">{{ item.label }}</span>
                  </a>
                </li>
              }
            </ul>
          </div>
        }
      </nav>

      <div class="student-info-card">
        <p class="card-title">UR GURU Student</p>
        <p class="card-subtitle">
          G.C.E. A/L · Grades 12–13 ·<br />
          Sri Lankan syllabus
        </p>
      </div>
    </aside>
  `,
  styles: [`
    :host {
      display: block;
    }

    .student-sidebar {
      width: 222px;
      height: 100dvh;
      position: sticky;
      top: 0;
      display: flex;
      flex-direction: column;
      background: linear-gradient(180deg, #0D2254 0%, #081638 100%);
      color: #DCE4F8;
      overflow-y: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;
      flex-shrink: 0;
    }

    .student-sidebar::-webkit-scrollbar {
      display: none;
    }

    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 26px 20px 22px;
      text-decoration: none;
      color: #FFFFFF;
      flex-shrink: 0;
    }

    .sidebar-brand img {
      width: 36px;
      height: 36px;
      object-fit: contain;
      flex-shrink: 0;
    }

    .sidebar-brand span {
      font-size: 19px;
      font-weight: 700;
      line-height: 1;
      letter-spacing: 0.01em;
      color: #FFFFFF;
      white-space: nowrap;
    }

    .sidebar-nav {
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding-bottom: 16px;
    }

    .group-heading {
      margin: 0 0 8px;
      padding: 0 24px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: #A5B2D4;
      line-height: 1.2;
    }

    .nav-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 14px;
      height: 44px;
      margin: 0 11px;
      padding: 0 15px;
      border-radius: 11px;
      color: #DCE4F8;
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      transition: background-color 140ms ease, color 140ms ease;
    }

    .nav-item:hover:not(.active) {
      background: rgba(255, 255, 255, 0.08);
      color: #FFFFFF;
    }

    .nav-item:focus-visible {
      outline: 2px solid #93C5FD;
      outline-offset: 2px;
    }

    .nav-item.active {
      background: #2458DD;
      color: #FFFFFF;
      font-weight: 600;
    }

    .nav-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: currentColor;
    }

    .nav-label {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .student-info-card {
      margin: auto 20px 32px;
      width: 182px;
      padding: 14px;
      background: #353467;
      border: 1px solid rgba(165, 178, 212, 0.22);
      border-radius: 14px;
      flex-shrink: 0;
    }

    .card-title {
      margin: 0 0 6px;
      font-size: 12px;
      font-weight: 700;
      color: #FFFFFF;
      line-height: 1.3;
    }

    .card-subtitle {
      margin: 0;
      font-size: 11px;
      font-weight: 400;
      color: #DCE4F8;
      line-height: 1.45;
    }

    .sidebar-backdrop {
      display: none;
    }

    @media (max-width: 760px) {
      .sidebar-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 40;
        background: rgba(8, 22, 56, 0.48);
      }

      .student-sidebar {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 50;
        transform: translateX(-100%);
        transition: transform 200ms ease;
      }

      .student-sidebar.mobile-open {
        transform: translateX(0);
      }
    }
  `],
})
export class StudentSidebarComponent {
  private readonly router = inject(Router);
  readonly groups = STUDENT_SIDEBAR_GROUPS;

  @Input() mobileOpen = false;
  @Output() closeMobile = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mobileOpen) {
      this.closeMobile.emit();
    }
  }

  isActive(item: StudentSidebarItem): boolean {
    const currentUrl = this.router.url.split('?')[0].split('#')[0];
    return item.matchPrefixes.some(
      (prefix) => currentUrl === prefix || currentUrl.startsWith(`${prefix}/`),
    );
  }

  onNavigate(): void {
    if (this.mobileOpen) {
      this.closeMobile.emit();
    }
  }
}
