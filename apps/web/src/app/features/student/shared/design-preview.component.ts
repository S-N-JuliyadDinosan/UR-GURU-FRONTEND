import { HttpClient } from '@angular/common/http';
import { Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { combineLatest, map, switchMap } from 'rxjs';
import { InterfaceLanguageService } from '../../../interface-language.service';

interface PrototypeScreen {
  title: string;
  mobile: string;
  desktop: string;
}

type ViewMode = 'mobile' | 'desktop';

@Component({
  selector: 'ur-dev3-design-preview',
  imports: [RouterLink, TranslocoPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <link rel="stylesheet" href="/assets/dev3-prototype/theme.css">
    <header class="design-toolbar">
      <label>{{ 'designScreen' | transloco }}
        <select #screenPicker [value]="screenId()" (change)="open(screenPicker.value)">
          @for (entry of screens(); track entry[0]) {
            <option [value]="entry[0]">{{ entry[0] }} · {{ entry[1].title }}</option>
          }
        </select>
      </label>
      <label>{{ 'layout' | transloco }}
        <select #layoutPicker [value]="mode()" (change)="setMode(layoutPicker.value)">
          <option value="mobile">{{ 'mobileLayout' | transloco }}</option>
          <option value="desktop">{{ 'desktopLayout' | transloco }}</option>
        </select>
      </label>
      <span>{{ 'designPreviewSample' | transloco }}</span>
      @if (screenId() === 'PF-01' || screenId() === 'DS-01' || screenId() === 'DS-02') {
        <a [routerLink]="screenId() === 'PF-01' ? '/student/onboarding' : '/student/subjects'">{{ 'openLiveSubjects' | transloco }}</a>
      }
    </header>
    @if (error()) {
      <p class="notice" role="alert">{{ 'designLoadError' | transloco }}</p>
    } @else if (content(); as markup) {
      <div class="design-html" data-ur-role="student" [class.embed-mobile]="mode() === 'mobile'">
        <div class="design-body" [class.web-app-only]="mode() === 'desktop'">
          <div class="device design-device" [class.desktop]="mode() === 'desktop'"
            [innerHTML]="markup" (click)="activate($event)" (keydown.enter)="activate($event)"
            (submit)="$event.preventDefault()"></div>
        </div>
      </div>
    } @else {
      <p class="notice" role="status">{{ (screens().length ? 'selectDesign' : 'loadingDesigns') | transloco }}</p>
    }
  `,
  styles: [`
    :host { display:block; min-height:100dvh; background:#f2f8ff; color:#0b1b45; font:14px system-ui,sans-serif; }
    .design-toolbar { display:flex; align-items:center; flex-wrap:wrap; gap:10px 18px;
      padding:10px 16px; background:#fff; border-bottom:1px solid #d9e6fa; }
    .design-toolbar label { display:flex; align-items:center; gap:7px; font-weight:700; max-width:100%; }
    .design-toolbar select { min-width:0; max-width:100%; padding:6px; font:inherit; color:inherit; }
    .design-toolbar span,.notice { color:#4a628a; }
    .notice { padding:16px; }
    .design-html { min-height:calc(100dvh - 56px); }
    .design-html .design-body { height:auto; min-height:inherit; overflow:visible; }
    .design-html .design-body .design-device { width:100%; max-width:none; min-width:0; height:calc(100dvh - 56px);
      margin:0 auto; border:0; border-radius:0; box-shadow:none; overflow:hidden; }
    .design-html.embed-mobile .design-body { max-width:390px; margin-inline:auto; }
    .design-html .design-body .app-screen :is(.sh-welcome,.web-hero) {
      background:var(--dev3-gradient);
      color:#fff;
    }
    .design-html .design-body .app-screen .web-hero-copy :is(h2,p) { color:#fff; }
    .design-html .design-body .app-screen :is(.btn,.intro-primary):not(.secondary,.ghost,.danger,.welcome-button,:disabled) {
      background:var(--dev3-action-gradient);
      color:#fff;
    }
  `],
})
export class DesignPreviewComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly language = inject(InterfaceLanguageService);
  private readonly transloco = inject(TranslocoService);
  private readonly params = toSignal(this.route.paramMap);
  private readonly catalog = signal<Record<string, PrototypeScreen>>({});
  private readonly localizedCopy = toSignal(this.transloco.langChanges$.pipe(
    switchMap(language => combineLatest([
      this.transloco.selectTranslation('en'),
      this.transloco.selectTranslation(language),
    ]).pipe(map(([english, localized]) => ({
      language,
      copy: new Map(Object.keys(english).flatMap(key => {
        const source = english[key];
        const translation = localized[key];
        return typeof source === 'string' && typeof translation === 'string' && !source.includes('{{')
          ? [[source, translation] as const]
          : [];
      })),
    })))),
  ));

  readonly error = signal(false);
  readonly mode = signal<ViewMode>(window.matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop');
  readonly screenId = computed(() => this.params()?.get('screenId')?.toUpperCase() || 'ST-01');
  readonly screens = computed(() => Object.entries(this.catalog()));
  readonly content = computed(() => {
    const screen = this.catalog()[this.screenId()];
    if (!screen) return null;
    const language = this.language.active();
    const localized = this.localizedCopy();
    const markup = new DOMParser().parseFromString(screen[this.mode()], 'text/html');
    markup.body.querySelector('.app-screen')?.setAttribute('lang', language);
    for (const button of markup.body.querySelectorAll('[data-language]')) {
      const selected = button.getAttribute('data-language') === language;
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    if (localized?.language === language && language !== 'en') {
      const copy = localized.copy;
      const walker = markup.createTreeWalker(markup.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.nodeValue ?? '';
        const label = value.trim();
        const translation = copy.get(label);
        if (translation && !node.parentElement?.closest('[data-language]')) {
          node.nodeValue = value.replace(label, () => translation);
        }
      }
      for (const element of markup.body.querySelectorAll('[aria-label], [placeholder]')) {
        for (const attribute of ['aria-label', 'placeholder']) {
          const label = element.getAttribute(attribute);
          const translation = label && copy.get(label);
          if (translation) element.setAttribute(attribute, translation);
        }
      }
    }
    // Generated from checked-in design markup with scripts and external actions removed.
    return this.sanitizer.bypassSecurityTrustHtml(markup.body.innerHTML);
  });

  constructor() {
    inject(HttpClient).get<Record<string, PrototypeScreen>>('/assets/dev3-prototype/screens.json')
      .pipe(takeUntilDestroyed()).subscribe({
        next: screens => this.catalog.set(screens),
        error: () => this.error.set(true),
      });
  }

  setMode(mode: string): void {
    if (mode === 'mobile' || mode === 'desktop') this.mode.set(mode);
  }

  open(id: string): void {
    if (Object.hasOwn(this.catalog(), id)) void this.router.navigate(['/dev3-designs', id]);
  }

  activate(event: Event): void {
    const element = (event.target as Element | null)?.closest<HTMLElement>('[data-language], [data-design-target], [data-design-back]');
    if (!element) return;
    event.preventDefault();
    const language = element.dataset['language'];
    if (language === 'en' || language === 'ta' || language === 'si') {
      this.language.select(language);
      return;
    }
    if (element.hasAttribute('data-design-back')) {
      const position = this.screens().findIndex(([id]) => id === this.screenId());
      if (position > 0) this.open(this.screens()[position - 1][0]);
      return;
    }
    const id = element.dataset['designTarget'];
    if (id) this.open(id);
  }
}
