import { Component, Input, OnChanges, inject } from '@angular/core';
import { CommonModule, ViewportScroller } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PROTOTYPE_HTML_SCREENS } from '../prototype-screens.data';

/**
 * ProtoScreenRendererComponent
 *
 * Renders prototype HTML screens inside the correct CSS class hierarchy
 * that the prototype styles expect:
 *   .proto-host (device context) > .app-screen > .app-header + .app-content
 *
 * The prototype CSS uses these selectors, so the wrapper MUST match.
 */
@Component({
  selector: 'ur-proto-screen-renderer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Prototype-compatible wrapper: mimics .device > .app-screen > .app-content -->
    <div class="proto-host">
      <div class="app-screen" [attr.data-screen-id]="screenId">
        <!-- App header with back nav and screen label -->
        <div class="app-header" *ngIf="showHeader">
          <button type="button" class="app-back" (click)="goBack()" aria-label="Back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
          </button>
          <span class="app-header-label">{{ screenLabel }}</span>
        </div>
        <!-- Content area - prototype styles target .app-content children -->
        <div class="app-content no-nav" [innerHTML]="safeContent" (click)="navigate($event)" (submit)="$event.preventDefault()"></div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    /* Device / host wrapper - gives prototype CSS the .device context it expects */
    .proto-host {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      position: relative;
      /* Provide the .device context that some CSS selectors target */
    }

    /* Match prototype .app-screen */
    .app-screen {
      position: relative;
      width: 100%;
      height: auto;
      background: transparent;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
    }

    /* Back header */
    .app-header {
      height: 56px;
      background: white;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      border-bottom: 1px solid #f0f2f7;
      position: sticky;
      top: 0;
      z-index: 10;
      flex-shrink: 0;
    }

    .app-back {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: none;
      background: none;
      color: var(--primary, #0D47FF);
      border-radius: 8px;
      cursor: pointer;
    }

    .app-back:hover {
      background: var(--selected, #EAF4FF);
    }

    .app-header-label {
      font-size: 15px;
      font-weight: 700;
      color: var(--text, #0F172A);
      flex: 1;
    }

    /* Match prototype .app-content - the main scrollable content area */
    .app-content {
      flex: 1;
      overflow-y: auto;
      padding: 20px 16px 80px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    /* no-nav variant — full height when there's no bottom nav */
    .app-content.no-nav {
      height: auto;
      background: transparent;
      padding: 20px 16px 32px;
    }

    /* Desktop / wide viewport */
    @media (min-width: 768px) {
      .app-content.no-nav {
        padding: 36px clamp(28px, 5vw, 72px) 60px;
      }
    }
  `]
})
export class ProtoScreenRendererComponent implements OnChanges {
  @Input({ required: true }) screenId!: string;
  @Input() customHtml?: string;
  @Input() showHeader = false;
  @Input() screenLabel = '';

  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly viewportScroller = inject(ViewportScroller);


  safeContent: SafeHtml = '';

  private readonly routeMap: Record<string, string> = {
    'ST-01': '/auth/splash',
    'ST-02': '/auth/language',
    'ST-03': '/auth/welcome',
    'AU-01': '/auth/choice',
    'AU-02': '/student/register',
    'AU-03': '/student/verify-email',
    'AU-04': '/student/login',
    'AU-05': '/auth/recovery',
    'AU-06': '/auth/guardian',
    'PF-01': '/student/onboarding',
    'PF-03': '/student/profile',
    'HO-01': '/student/dashboard',
    'HO-02': '/student/subjects?screen=HO-02',
    'HO-03': '/student/notifications',
    'HO-04': '/student/saved',
    'DS-01': '/student/subjects?screen=DS-01',
    'DS-02': '/student/subjects?screen=DS-02',
    'DS-03': '/student/teachers?screen=DS-03',
    'DS-04': '/student/teachers?screen=DS-04',
    'DS-05': '/student/teachers?screen=DS-05',
    'DS-06': '/student/matching?screen=DS-06',
    'DS-07': '/student/matching?screen=DS-07',
    'DS-08': '/student/matching?screen=DS-08',
    'TR-01': '/student/demo-videos',
    'TR-02': '/student/extended-services?screen=TR-02',
    'TR-03': '/student/extended-services?screen=TR-03',
    'TR-04': '/student/extended-services?screen=TR-04',
    'EN-01': '/student/enrollment?screen=EN-01',
    'EN-02': '/student/enrollment?screen=EN-02',
    'EN-03': '/student/enrollment?screen=EN-03',
    'PY-01': '/student/payments?screen=PY-01',
    'PY-02': '/student/payments?screen=PY-02',
    'PY-03': '/student/payments?screen=PY-03',
    'PY-04': '/student/payments?screen=PY-04',
    'PY-05': '/student/payments?screen=PY-05',
    'PY-06': '/student/payments?screen=PY-06',
    'RG-01': '/student/payments?screen=RG-01',
    'RG-02': '/student/payments?screen=RG-02',
    'RG-03': '/student/payments?screen=RG-03',
    'CM-01': '/student/continuation?screen=CM-01',
    'CM-02': '/student/continuation?screen=CM-02',
    'FB-01': '/student/continuation?screen=FB-01',
    'FB-02': '/student/support?screen=FB-02',
    'SP-01': '/student/support?screen=SP-01',
    'SP-02': '/student/support?screen=SP-02',
    'SP-03': '/student/support?screen=SP-03',
    'AC-01': '/student/account-settings?screen=AC-01',
    'AC-02': '/student/account-settings?screen=AC-02',
    'AC-03': '/student/account-settings?screen=AC-03',
    'AC-04': '/student/account-settings?screen=AC-04',
    'CN-01': '/student/extended-services?screen=CN-01',
    'CN-02': '/student/extended-services?screen=CN-02',
    'CN-03': '/student/extended-services?screen=CN-03',
    'CL-01': '/student/classes',
    'CL-02': '/student/classes/cls-math-12-active',
    'CL-03': '/student/classes/calendar',
    'CL-04': '/student/live-class',
    'CL-05': '/student/live-class',
    'CL-06': '/student/live-class',
    'CL-07': '/student/live-class',
    'CL-08': '/student/live-class',
    'CL-09': '/student/live-class',
    'LM-01': '/student/materials?screen=LM-01',
    'LM-02': '/student/materials?screen=LM-02',
    'LM-03': '/student/materials?screen=LM-03',
    'AI-01': '/student/ai-assistant?screen=AI-01',
    'AI-02': '/student/ai-assistant?screen=AI-02',
    'AI-03': '/student/ai-assistant?screen=AI-03',
    'AI-04': '/student/ai-assistant?screen=AI-04',
    'AS-01': '/student/assignments',
    'AS-02': '/student/xact-attempt',
    'AS-03': '/student/xact-results',
    'AS-04': '/student/assignments',
    'PR-01': '/student/progress?screen=PR-01',
    'PR-02': '/student/progress?screen=PR-02',
    'SF-01': '/student/forum?screen=SF-01',
    'SF-02': '/student/forum?screen=SF-02',
    'SF-03': '/student/forum?screen=SF-03',
    'XA-01': '/student/xact',
  };

  ngOnChanges(): void {
    this.updateContent();
  }
  private updateContent(): void {
    const raw = this.customHtml
      || PROTOTYPE_HTML_SCREENS[this.screenId]
      || `<div class="card soft" style="margin-top:24px;text-align:center;">
            <h3>Screen ${this.screenId}</h3>
            <p class="a-sub">This screen is in scope — content will be added in the next sprint.</p>
          </div>`;
    this.safeContent = this.sanitizer.bypassSecurityTrustHtml(raw);
  }

  navigate(event: MouseEvent): void {
    const targetEl = event.target as HTMLElement | null;
    if (!targetEl) return;

    // Toggle active state for chips and options
    const chip = targetEl.closest('.chip');
    if (chip && chip.parentElement) {
      chip.parentElement.querySelectorAll('.chip').forEach((c: Element) => c.classList.remove('on'));
      chip.classList.add('on');
    }

    const option = targetEl.closest('.option');
    if (option && option.parentElement && !option.getAttribute('onclick')?.includes('go(')) {
      option.parentElement.querySelectorAll('.option').forEach((o: Element) => o.classList.remove('on'));
      option.classList.add('on');
    }

    const designTarget = targetEl.closest<HTMLElement>('[data-design-target], [data-design-back]');
    if (designTarget) {
      event.preventDefault();
      if (designTarget.hasAttribute('data-design-back')) {
        this.goBack();
        return;
      }
      const destination = designTarget.dataset['designTarget'] ?? '';
      const route = this.routeMap[destination];
      if (route) {
        const teacher = destination === 'DS-05'
          ? designTarget.dataset['designTeacher']
          : destination === 'TR-01' && this.screenId === 'DS-05'
            ? this.route.snapshot.queryParamMap.get('sampleTeacher')
            : null;
        const target = this.router.parseUrl(route);
        if (teacher) target.queryParams['sampleTeacher'] = teacher;
        void this.router.navigateByUrl(target).then(navigated => {
          if (navigated && (destination === 'DS-05' || destination === 'TR-01')) {
            this.viewportScroller.scrollToPosition([0, 0]);
          }
        });
      }
      return;
    }

    const onclickEl = targetEl.closest<HTMLElement>('[onclick], button, .option, .subject, .linklike');
    if (!onclickEl) return;
    const onclickAttr = onclickEl.getAttribute('onclick') || '';

    if (onclickAttr.includes('openSubject(')) {
      event.preventDefault();
      event.stopPropagation();
      const argsMatch = onclickAttr.match(/openSubject\(['"][^'"]*['"](?:,\s*['"]([^'"]+)['"])?\)/);
      const dest = (argsMatch && argsMatch[1]) ? argsMatch[1] : 'DS-02';
      if (this.routeMap[dest]) void this.router.navigateByUrl(this.routeMap[dest]);
      return;
    }

    if (onclickAttr.includes('openDistrictTeacher(')) {
      event.preventDefault();
      event.stopPropagation();
      if (this.routeMap['DS-05']) void this.router.navigateByUrl(this.routeMap['DS-05']);
      return;
    }

    const match = onclickAttr.match(/(?:go|attempt)\(['"]([^'"]+)['"]/);
    if (match && match[1] && this.routeMap[match[1]]) {
      event.preventDefault();
      event.stopPropagation();
      void this.router.navigateByUrl(this.routeMap[match[1]]);
    }
  }
  goBack(): void {
    window.history.back();
  }
}
