import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, OnInit, forwardRef, ViewEncapsulation, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

interface Screen { id:string; name:string; desc:string; module:string; journeys?:string[]; }
interface Step { id:string; action:string; screens:string[]; behavior:string; }
interface Journey { id:string; name:string; steps:Step[]; }
interface AdminData { screens:Screen[]; journeys:Journey[]; }
interface PrototypeData { admin: AdminData; }

const START = 'AD-LOGIN';

@Component({
  selector: 'ur-prototype-explorer',
  standalone: true,
  imports: [forwardRef(() => ExactPrototypeScreenComponent)],
  template: `
  @if (data()) {
    <div class="explorer" [class.menu-open]="menuOpen()">
      <button class="shade" (click)="menuOpen.set(false)" aria-label="Close navigation"></button>
      <aside class="left">
        <div class="brand"><img src="assets/ur-guru-logo-clean.png" alt="UR GURU"><div><strong>UR GURU</strong><small>Admin Workspace</small></div></div>
        <div class="counts"><span>{{admin().journeys.length}} journeys</span><span>{{admin().screens.length}} screens</span><span>G.C.E. A/L · 12–13</span></div>
        <div class="search"><input #query type="search" placeholder="Search journey or screen ID..." (input)="search.set(query.value)" aria-label="Search screens"></div>
        <nav class="journeys" aria-label="Journey explorer"><p class="caption">Journey Explorer</p>
          @for (journey of filteredJourneys(); track journey.id) {
            <section class="journey">
              <button class="journey-head" [class.active]="journeyOpen(journey)" (click)="toggleJourney(journey.id)"><b>{{journey.id}}</b><span>{{journey.name}}</span><i>{{journeyOpen(journey) ? '⌄' : '›'}}</i></button>
              @if (journeyOpen(journey)) { <div class="steps">
                @for (screen of screensFor(journey); track screen.id) { <button class="step" [class.active]="screen.id === current().id" (click)="select(screen.id)"><strong>{{screen.name}}</strong><small>{{screen.id}} · {{screen.desc}}</small></button> }
              </div> }
            </section>
          }
        </nav>
      </aside>
      <main class="main">
        <header class="top">
          <button class="menu" (click)="menuOpen.set(true)" aria-label="Open navigation">☰</button>
          <div class="heading"><span>UR GURU · ADMIN WORKSPACE</span><h1>{{current().name}}</h1><p>{{current().desc}}</p></div>
        </header>
        <section class="canvas">
          <exact-prototype-screen [screenId]="current().id" (navigate)="select($event)" (back)="goBack($event)" />
        </section>
      </main>
    </div>
  } @else { <div class="boot"><img src="assets/ur-guru-logo-clean.png" alt="UR GURU"><p>Loading admin workspace…</p></div> }
  `,
  styleUrl: './prototype-explorer.component.scss'
})
export class PrototypeExplorerComponent implements OnInit {
  private http = inject(HttpClient);
  readonly data = signal<PrototypeData | null>(null);
  readonly selectedId = signal(START);
  readonly openJourney = signal<string | null>(null);
  readonly search = signal('');
  readonly menuOpen = signal(false);
  readonly admin = computed(() => this.data()?.admin ?? {screens:[],journeys:[]});
  readonly current = computed(() => this.admin().screens.find(s => s.id === this.selectedId()) ?? this.admin().screens[0] ?? {id:'',name:'',desc:'',module:''});
  readonly filteredJourneys = computed(() => { const q=this.search().trim().toLowerCase(); return !q ? this.admin().journeys : this.admin().journeys.filter(j => `${j.id} ${j.name} ${j.steps.map(s=>`${s.id} ${s.action} ${s.screens.join(' ')}`).join(' ')}`.toLowerCase().includes(q)); });
  /** Screens visited before the current one, so prototype "Back" buttons return to where the user came from. */
  private readonly visited: string[] = [];

  ngOnInit() {
    this.http.get<PrototypeData>('prototype-data.json').subscribe(data => {
      this.data.set(data);
      const requested = decodeURIComponent(location.hash.slice(1));
      this.selectedId.set(data.admin.screens.some(s => s.id === requested) ? requested : START);
    });
    // Browser back/forward and edited URLs (#screen-id) open the matching screen.
    addEventListener('hashchange', () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id && id !== this.selectedId()) this.select(id, false, false);
    });
  }

  goBack(fallback?: string) {
    const previous = this.visited.pop() ?? fallback;
    if (previous) this.select(previous, false);
  }
  select(id: string, remember = true, updateUrl = true) {
    if (!this.admin().screens.some(s => s.id === id)) return;
    if (remember && id !== this.selectedId()) this.visited.push(this.selectedId());
    this.selectedId.set(id);
    this.openJourney.set(this.admin().journeys.find(j => j.steps.some(s => s.screens.includes(id)))?.id ?? null);
    this.menuOpen.set(false);
    // New screens get a browser history entry so the browser's Back/Forward buttons move between screens.
    if (updateUrl) {
      const url = `${location.pathname}${location.search}#${encodeURIComponent(id)}`;
      if (remember) history.pushState(null, '', url); else history.replaceState(null, '', url);
    }
  }
  toggleJourney(id:string){this.openJourney.set(this.openJourney()===id?'none':id);}
  journeyOpen(journey:Journey){return this.openJourney()===journey.id || (this.openJourney()===null && journey.steps.some(s=>s.screens.includes(this.current().id))) || !!this.search();}
  screensFor(journey:Journey){const ids=[...new Set(journey.steps.flatMap(s=>s.screens))];return ids.map(id=>this.admin().screens.find(s=>s.id===id)).filter((s):s is Screen=>!!s);}
}

// ---------------------------------------------------------------------------------------------
// Exact prototype screen
//
// Renders a screen generated by scripts/generate-exact-screens.mjs from PROTOTYPE/MergedScreens2.html:
// the prototype's own markup and stylesheet inside a Shadow DOM, plus a click map recorded by running
// the prototype's own handlers. Clicking an element with `data-ux` replays what the prototype did.

interface ExactState { html: Record<string, string>; body: Record<string, string>; markup: string; }
type ExactAction =
  | { nav: string }
  | { back: 1; fallback?: string }
  | { state: number }
  | { flash: number }
  | { close: 1 }
  | { export: string }
  | { form: { empty: ExactAction | null; filled: ExactAction | null } }
  | { select: Record<string, ExactAction> };
interface ExactScreen { states: ExactState[]; actions: Record<string, ExactAction>[]; }

const NOT_FILLABLE = new Set(['hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image', 'range', 'color']);
const AGREE = /agree|terms|accept|confirm|consent/i;
const FLASH_MS = 2600;

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const attrs = (record: Record<string, string>) => Object.entries(record).map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('');

@Component({
  selector: 'exact-prototype-screen',
  standalone: true,
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<link rel="stylesheet" [href]="cssHref"><div #frame class="ug-frame" (click)="onClick($event)" (change)="onChange($event)" (submit)="$event.preventDefault()" (keydown.escape)="closeOverlay($event)" (cancel)="closeOverlay($event)"></div>@if (missing()) { <p class="ug-missing">This screen has not been generated yet. Run <code>node scripts/generate-exact-screens.mjs</code>.</p> }`,
  styles: [`
    :host{all:initial;display:block;position:relative;height:calc(100dvh - 112px);min-height:570px;overflow:hidden;border-radius:inherit}
    /* contain:layout makes the frame the containing block for the prototype's position:fixed elements
       (sidebar, drawers, toasts), so they stay inside the screen like they do in the prototype's own frame. */
    .ug-frame{position:relative;width:100%;height:100%;overflow:hidden;container-type:size;container-name:ug-frame;contain:layout;transform:translateZ(0);background:#fff}
    .ug-missing{position:absolute;inset:auto 16px 16px;margin:0;padding:12px 14px;border-radius:10px;background:#fff7e6;color:#7a4b00;font:13px/1.4 system-ui,sans-serif}
  `],
})
export class ExactPrototypeScreenComponent {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly frame = viewChild.required<ElementRef<HTMLDivElement>>('frame');
  private readonly cache = new Map<string, ExactScreen>();
  private flashTimer: ReturnType<typeof setTimeout> | undefined;
  /** Sub-states opened on this screen (drawers, modals, menus), so Close / Cancel / Esc return to the previous one. */
  private history: number[] = [];

  readonly screenId = input.required<string>();
  readonly navigate = output<string>();
  readonly back = output<string | undefined>();

  readonly screen = signal<ExactScreen | null>(null);
  readonly missing = signal(false);
  private readonly stateIndex = signal(0);
  readonly cssHref = this.sanitizer.bypassSecurityTrustResourceUrl('exact/admin.css');

  constructor() {
    effect(() => {
      const id = this.screenId();
      if (id) untracked(() => this.load(id));
    });
    effect(() => {
      const screen = this.screen();
      if (screen) untracked(() => { this.history = []; this.show(0, true); });
    });
  }

  private load(id: string) {
    const key = id;
    const cached = this.cache.get(key);
    if (cached) { this.missing.set(false); this.screen.set(cached); return; }
    this.http.get<ExactScreen>(`exact/admin/${encodeURIComponent(id)}.json`).subscribe({
      next: (screen) => { this.cache.set(key, screen); if (this.screenId() === id) { this.missing.set(false); this.screen.set(screen); } },
      error: () => { this.missing.set(true); this.screen.set(null); this.frame().nativeElement.innerHTML = ''; },
    });
  }

  /** Writes state `n` into the frame. Markup is generated at build time from our own prototype, so it is trusted. */
  private show(n: number, resetScroll: boolean) {
    const screen = this.screen();
    const state = screen?.states[n];
    if (!state) return;
    clearTimeout(this.flashTimer);
    const frame = this.frame().nativeElement;
    const scrolled = resetScroll ? [] : [...frame.querySelectorAll('*')].map((el, i) => [i, el.scrollTop, el.scrollLeft] as const).filter(([, top, left]) => top || left);
    const html = { ...state.html, class: `${state.html['class'] ?? ''} ug-root`.trim() };
    frame.innerHTML = `<ug-html${attrs(html)}><ug-body${attrs(state.body)}>${state.markup}</ug-body></ug-html>`;
    this.stateIndex.set(n);
    const all = frame.querySelectorAll('*');
    for (const [i, top, left] of scrolled) { const el = all[i]; if (el) { el.scrollTop = top; el.scrollLeft = left; } }
    for (const dialog of frame.querySelectorAll<HTMLDialogElement>('dialog[data-modal][open]')) { dialog.removeAttribute('open'); try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); } }
  }

  onClick(event: MouseEvent) {
    const target = event.target as Element | null;
    const el = target?.closest?.('[data-ux]');
    const action = el && this.screen()?.actions[this.stateIndex()]?.[el.getAttribute('data-ux')!];
    if (!el || !action || 'select' in action) {
      // No recorded behaviour: let native controls work, but never let prototype links change the app URL.
      if (target?.closest?.('a[href]')) event.preventDefault();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.run(action, el);
  }

  onChange(event: Event) {
    const el = event.target as HTMLSelectElement | null;
    if (el?.tagName !== 'SELECT' || !el.hasAttribute('data-ux')) return;
    const action = this.screen()?.actions[this.stateIndex()]?.[el.getAttribute('data-ux')!];
    const chosen = action && 'select' in action ? action.select[el.value] : undefined;
    if (chosen) this.run(chosen, el);
  }

  private run(action: ExactAction, el: Element) {
    if ('nav' in action) this.navigate.emit(action.nav);
    else if ('back' in action) this.back.emit(action.fallback);
    else if ('state' in action) { if (action.state !== this.stateIndex()) this.history.push(this.stateIndex()); this.show(action.state, false); }
    else if ('close' in action) this.show(this.history.pop() ?? 0, false);
    else if ('export' in action) this.exportCsv(action.export);
    else if ('flash' in action) {
      const previous = this.stateIndex();
      this.show(action.flash, false);
      this.flashTimer = setTimeout(() => { if (this.stateIndex() === action.flash) this.show(previous, false); }, FLASH_MS);
    } else if ('form' in action) {
      const next = this.isFilled(el) ? action.form.filled : action.form.empty;
      if (next) this.run(next, el);
    }
  }

  /** Esc (or a native dialog's cancel) closes the open drawer / modal / menu, as in the prototype. */
  closeOverlay(event: Event) {
    if (this.stateIndex() === 0) return;
    event.preventDefault();
    this.show(this.history.pop() ?? 0, false);
  }

  /** The prototype downloads a CSV; build it from the tables currently on screen. */
  private exportCsv(name: string) {
    const frame = this.frame().nativeElement;
    const tables = [...frame.querySelectorAll('table')].filter(t => t.getClientRects().length);
    const quote = (v: string) => `"${v.replace(/\s+/g, ' ').trim().replace(/"/g, '""')}"`;
    const rows = tables.flatMap(t => [...t.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('th,td')].map(c => quote(c.textContent ?? '')).join(',')));
    if (!rows.length) {
      // Pages without tables (e.g. Overview cards): export label/value pairs from the metric cards.
      for (const card of frame.querySelectorAll('.metric, .stat, .kpi, .card')) rows.push(quote(card.textContent ?? ''));
    }
    const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ur-guru-${this.screenId()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'export'}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  /** Mirrors the generator's fillScope(): every visible field in the form (or screen) has a value. */
  private isFilled(el: Element) {
    const scope = el.closest('form') ?? this.frame().nativeElement;
    const visible = (field: Element) => (field as HTMLElement).getClientRects().length > 0;
    const fields = [...scope.querySelectorAll<HTMLInputElement>('input,textarea,select')]
      .filter(f => !f.disabled && !f.readOnly && !(f.tagName === 'INPUT' && NOT_FILLABLE.has((f.type || 'text').toLowerCase())) && visible(f));
    const boxes = [...scope.querySelectorAll<HTMLInputElement>('input[type=checkbox]')]
      .filter(b => !b.disabled && visible(b) && (b.required || AGREE.test(b.closest('label')?.textContent ?? b.getAttribute('aria-label') ?? '')));
    return fields.every(f => f.value.trim() !== '') && boxes.every(b => b.checked);
  }
}
