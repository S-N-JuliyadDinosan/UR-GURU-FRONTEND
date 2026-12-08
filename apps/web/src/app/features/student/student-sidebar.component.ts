import { Component, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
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

export interface StudentSidebarChild {
  label: string;
  labelKey?: string;
  path: string;
  queryParams?: Record<string, string>;
  screen?: string;
}

export interface StudentSidebarItem {
  label: string;
  labelKey?: string;
  path: string;
  matchPrefixes: string[];
  icon: LucideIconData;
  submenuId?: string;
  defaultScreen?: string;
  children?: StudentSidebarChild[];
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
        labelKey: 'studentNav.learningResources',
        path: '/student/resources',
        matchPrefixes: ['/student/resources', '/student/materials'],
        icon: Library,
        submenuId: 'submenu-learning-resources',
        children: [
          {
            label: 'Sri Lankan A/L Resource Books',
            labelKey: 'studentNav.alResourceBooks',
            path: '/student/resources',
          },
          {
            label: 'Class Study Materials',
            labelKey: 'studentNav.classStudyMaterials',
            path: '/student/materials',
          },
        ],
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
        labelKey: 'studentNav.aiAssistant',
        path: '/student/ai-assistant',
        matchPrefixes: ['/student/ai-assistant'],
        icon: Sparkles,
        submenuId: 'ai-assistant-submenu',
        defaultScreen: 'AI-03',
        children: [
          {
            label: 'Ask AI',
            labelKey: 'studentNav.askAi',
            path: '/student/ai-assistant',
            queryParams: { screen: 'AI-03' },
            screen: 'AI-03',
          },
          {
            label: 'Class Transcripts',
            labelKey: 'studentNav.classTranscripts',
            path: '/student/ai-assistant',
            queryParams: { screen: 'AI-01' },
            screen: 'AI-01',
          },
          {
            label: 'Study Notes',
            labelKey: 'studentNav.studyNotes',
            path: '/student/ai-assistant',
            queryParams: { screen: 'AI-02' },
            screen: 'AI-02',
          },
          {
            label: 'Report Issue',
            labelKey: 'studentNav.reportIssue',
            path: '/student/ai-assistant',
            queryParams: { screen: 'AI-04' },
            screen: 'AI-04',
          },
        ],
      },
      {
        label: 'Exam Readiness',
        path: '/student/exam-readiness',
        matchPrefixes: ['/student/exam-readiness'],
        icon: Calendar,
      },
      {
        label: 'Academic Guidance',
        path: '/student/extended-services',
        matchPrefixes: ['/student/extended-services'],
        icon: Network,
      },
      {
        label: 'Settings',
        labelKey: 'studentNav.settings',
        path: '/student/account-settings',
        matchPrefixes: ['/student/account-settings', '/student/payments'],
        icon: Settings,
        submenuId: 'settings-submenu',
        defaultScreen: 'AC-01',
        children: [
          {
            label: 'Account Settings',
            labelKey: 'studentNav.accountSettings',
            path: '/student/account-settings',
            queryParams: { screen: 'AC-01' },
            screen: 'AC-01',
          },
          {
            label: 'Language & Accessibility',
            labelKey: 'studentNav.languageAccessibility',
            path: '/student/account-settings',
            queryParams: { screen: 'AC-02' },
            screen: 'AC-02',
          },
          {
            label: 'Security & Privacy',
            labelKey: 'studentNav.securityPrivacy',
            path: '/student/account-settings',
            queryParams: { screen: 'AC-03' },
            screen: 'AC-03',
          },
          {
            label: 'Account Closure',
            labelKey: 'studentNav.accountClosure',
            path: '/student/account-settings',
            queryParams: { screen: 'AC-04' },
            screen: 'AC-04',
          },
        ],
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
                  @if (item.children?.length) {
                    <button
                      type="button"
                      class="nav-item nav-group-toggle"
                      [class.group-active]="isActive(item)"
                      [attr.aria-expanded]="isGroupExpanded(item)"
                      [attr.aria-controls]="item.submenuId || 'submenu-' + item.path"
                      (click)="toggleGroup(item)"
                    >
                      <lucide-icon
                        [img]="item.icon"
                        [size]="17"
                        [strokeWidth]="1.85"
                        class="nav-icon"
                        aria-hidden="true"
                      />
                      <span class="nav-label">{{ translateLabel(item.labelKey, item.label) }}</span>
                      <svg
                        class="nav-chevron"
                        [class.expanded]="isGroupExpanded(item)"
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </button>
                    @if (isGroupExpanded(item)) {
                      <ul [id]="item.submenuId || 'submenu-' + item.path" class="nav-sublist">
                        @for (child of item.children; track child.screen ?? child.path) {
                          <li>
                            <a
                              [routerLink]="child.path"
                              [queryParams]="child.queryParams ?? null"
                              class="nav-subitem"
                              [class.active]="isChildActive(item, child)"
                              [attr.aria-current]="isChildActive(item, child) ? 'page' : null"
                              (click)="onNavigate()"
                            >
                              <span class="nav-label">{{ translateLabel(child.labelKey, child.label) }}</span>
                            </a>
                          </li>
                        }
                      </ul>
                    }
                  } @else {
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
                      <span class="nav-label">{{ translateLabel(item.labelKey, item.label) }}</span>
                    </a>
                  }
                </li>
              }
            </ul>
          </div>
        }
      </nav>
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
      overscroll-behavior-y: contain;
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

    .nav-group-toggle {
      width: calc(100% - 22px);
      height: auto;
      min-height: 44px;
      padding: 6px 10px 6px 15px;
      gap: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
      text-align: left;
      font-family: inherit;
    }

    .nav-group-toggle .nav-icon {
      margin-right: 14px;
    }

    .nav-group-toggle .nav-label {
      flex: 1 1 auto;
      min-width: 0;
      white-space: normal;
      overflow: visible;
      text-overflow: clip;
      line-height: 1.25;
    }

    .nav-group-toggle.group-active {
      color: #FFFFFF;
      font-weight: 600;
    }

    .nav-chevron {
      margin-left: 6px;
      flex-shrink: 0;
      color: currentColor;
      transition: transform 160ms ease;
      transform: rotate(0deg);
    }

    .nav-chevron.expanded {
      transform: rotate(90deg);
    }

    .nav-sublist {
      list-style: none;
      margin: 2px 11px 4px;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .nav-subitem {
      display: flex;
      align-items: center;
      min-height: 38px;
      padding: 6px 12px 6px 46px;
      border-radius: 11px;
      color: #DCE4F8;
      text-decoration: none;
      font-size: 12.5px;
      font-weight: 500;
      line-height: 1.25;
      transition: background-color 140ms ease, color 140ms ease;
    }

    .nav-subitem .nav-label {
      white-space: normal;
      overflow: visible;
      text-overflow: clip;
    }

    .nav-subitem:hover:not(.active) {
      background: rgba(255, 255, 255, 0.08);
      color: #FFFFFF;
    }

    .nav-subitem:focus-visible {
      outline: 2px solid #93C5FD;
      outline-offset: 2px;
    }

    .nav-subitem.active {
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
  private readonly transloco = inject(TranslocoService, { optional: true });
  readonly groups = STUDENT_SIDEBAR_GROUPS;
  readonly expandedGroups = signal<Record<string, boolean>>(this.initialExpandedGroups());
  private readonly langTick = signal(0);

  @Input() mobileOpen = false;
  @Output() closeMobile = new EventEmitter<void>();

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.syncExpandedGroupsWithRoute();
      });

    this.transloco?.langChanges$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.langTick.update((n) => n + 1));
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mobileOpen) {
      this.closeMobile.emit();
    }
  }

  isGroupExpanded(item: StudentSidebarItem): boolean {
    return Boolean(this.expandedGroups()[item.path]);
  }

  toggleGroup(item: StudentSidebarItem): void {
    this.expandedGroups.update((state) => ({
      ...state,
      [item.path]: !state[item.path],
    }));
  }

  translateLabel(key: string | undefined, fallback: string): string {
    this.langTick();
    if (!key || !this.transloco) return fallback;
    const translated = this.transloco.translate(key);
    return translated && translated !== key ? translated : fallback;
  }

  isActive(item: StudentSidebarItem): boolean {
    const currentUrl = this.router.url.split('?')[0].split('#')[0];
    return item.matchPrefixes.some(
      (prefix) => currentUrl === prefix || currentUrl.startsWith(`${prefix}/`),
    );
  }

  isChildActive(parent: StudentSidebarItem, child: StudentSidebarChild): boolean {
    if (!child.screen) {
      return this.isRouteMatch(child.path);
    }
    if (!this.isRouteMatch(parent.path)) return false;
    const screen = this.currentScreen(parent.defaultScreen ?? 'AI-03');
    return child.screen === screen;
  }

  onNavigate(): void {
    if (this.mobileOpen) {
      this.closeMobile.emit();
    }
  }

  private initialExpandedGroups(): Record<string, boolean> {
    const initial: Record<string, boolean> = {};
    for (const group of this.groups) {
      for (const item of group.items) {
        if (item.children?.length && this.isActive(item)) {
          initial[item.path] = true;
        }
      }
    }
    return initial;
  }

  private syncExpandedGroupsWithRoute(): void {
    for (const group of this.groups) {
      for (const item of group.items) {
        if (item.children?.length && this.isActive(item)) {
          this.expandedGroups.update((state) => (state[item.path] ? state : { ...state, [item.path]: true }));
        }
      }
    }
  }

  private isRouteMatch(path: string): boolean {
    const currentUrl = this.router.url.split('?')[0].split('#')[0];
    return currentUrl === path || currentUrl.startsWith(`${path}/`);
  }

  private currentScreen(fallback: string): string {
    try {
      const tree = this.router.parseUrl(this.router.url);
      const sc = tree.queryParams['screen'];
      if (typeof sc === 'string' && sc.trim()) {
        return sc;
      }
    } catch {
      /* fallback to default */
    }
    return fallback;
  }
}
