import { Component, ElementRef, QueryList, ViewChildren, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InterfaceLanguageService } from '../../interface-language.service';

type LanguageCode = 'ta' | 'si' | 'en';

interface LanguageOption {
  code: LanguageCode;
  glyph: string;
  nativeLabel: string;
}

@Component({
  selector: 'app-language',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="language-page">
      <section class="language-card" aria-label="Choose your language">
        <div class="hero-panel">
          <div class="hero-top">
            <a
              class="back-pill"
              [routerLink]="returningToProfile ? '/student/profile' : '/auth/splash'">
              ‹ Back
            </a>
          </div>

          <div class="hero-copy">
            <h2 class="hero-title">Choose your language</h2>
            <p class="hero-subtitle">You can change your app language at any time.</p>
          </div>

          <div class="hero-artwork">
            <img
              src="/assets/language-selection/students-studying.png"
              alt="Three UR GURU students reading Tamil, Sinhala, and English books"
              width="1024"
              height="732"
              fetchpriority="high">
          </div>
        </div>

        <div class="form-panel">
          <div class="form-inner">
            <div class="form-header">
              <h1 class="panel-title">Choose your language</h1>
              <p class="panel-subtitle">You can change your app language at any time.</p>
            </div>

            <div
              class="language-options"
              role="radiogroup"
              aria-label="Interface language">
              @for (option of options; track option.code; let i = $index) {
                <button
                  #optionButton
                  type="button"
                  role="radio"
                  class="language-option"
                  [class.selected]="language.active() === option.code"
                  [attr.aria-checked]="language.active() === option.code"
                  [attr.data-language]="option.code"
                  (click)="language.select(option.code)"
                  (keydown)="onOptionKeydown($event, i)">
                  <span class="option-glyph" aria-hidden="true">{{ option.glyph }}</span>
                  <span class="option-divider" aria-hidden="true"></span>
                  <span class="option-text">
                    <b [attr.lang]="option.code">{{ option.nativeLabel }}</b>
                  </span>
                  <span class="option-radio" aria-hidden="true"></span>
                </button>
              }
            </div>

            <button
              type="button"
              class="continue-btn"
              (click)="continue()">
              Continue →
            </button>
          </div>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      min-width: 0;
    }

    .language-page {
      min-height: 100dvh;
      width: 100%;
      box-sizing: border-box;
      display: flex;
      overflow-x: hidden;
      background: #ffffff;
    }

    /* Full-Screen Split Layout */
    .language-card {
      width: 100%;
      min-height: 100dvh;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      background: #ffffff;
      min-width: 0;
    }

    /* Left Gradient Hero Panel */
    .hero-panel {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-width: 0;
      color: #ffffff;
      background:
        radial-gradient(ellipse 75% 65% at 88% 22%, rgba(12, 206, 248, 0.42), transparent 68%),
        linear-gradient(128deg, #0b3ed6 0%, #056ede 52%, #009fd4 100%);
      overflow: hidden;
    }

    .hero-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: clamp(18px, 3vw, 32px) clamp(20px, 3.2vw, 40px) 0;
      min-width: 0;
    }

    .back-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 40px;
      padding: 8px 18px;
      border: 1.5px solid rgba(255, 255, 255, 0.45);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
      font-size: 0.9rem;
      font-weight: 700;
      text-decoration: none;
      white-space: nowrap;
      backdrop-filter: blur(6px);
      transition: background-color 150ms ease, border-color 150ms ease;
    }

    .back-pill:hover {
      background: rgba(255, 255, 255, 0.28);
      border-color: rgba(255, 255, 255, 0.75);
    }

    .back-pill:focus-visible {
      outline: 3px solid #ffffff;
      outline-offset: 2px;
    }

    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }

    .brand-logo {
      width: 42px;
      height: 42px;
      object-fit: contain;
      border-radius: 11px;
      background: #ffffff;
      padding: 3px;
      box-shadow: 0 5px 14px rgba(5, 24, 74, 0.24);
      flex-shrink: 0;
    }

    .brand-name {
      color: #ffffff;
      font-size: clamp(1.15rem, 1.7vw, 1.45rem);
      font-weight: 850;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }

    .hero-copy {
      padding: clamp(20px, 3vw, 36px) clamp(20px, 3.2vw, 40px) 10px;
      min-width: 0;
    }

    .hero-title {
      margin: 0 0 10px;
      color: #ffffff;
      font-size: clamp(1.65rem, 2.8vw, 2.5rem);
      font-weight: 850;
      line-height: 1.12;
      letter-spacing: -0.03em;
      overflow-wrap: break-word;
    }

    .hero-subtitle {
      margin: 0;
      max-width: 34ch;
      color: rgba(255, 255, 255, 0.92);
      font-size: clamp(0.9rem, 1.2vw, 1.05rem);
      line-height: 1.5;
    }

    .hero-artwork {
      margin-top: auto;
      width: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding-top: 12px;
      line-height: 0;
    }

    .hero-artwork img {
      display: block;
      width: min(100%, 680px);
      height: auto;
      object-fit: contain;
      object-position: bottom center;
    }

    /* Right White Selection Panel */
    .form-panel {
      background: #ffffff;
      padding: clamp(24px, 3.5vw, 48px) clamp(20px, 3.5vw, 48px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-width: 0;
    }

    .form-inner {
      width: min(100%, 440px);
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }

    .form-header {
      min-width: 0;
    }

    .panel-title {
      margin: 0 0 5px;
      color: #091d4a;
      font-size: clamp(1.5rem, 2.2vw, 2rem);
      font-weight: 850;
      line-height: 1.18;
      letter-spacing: -0.025em;
    }

    .panel-subtitle {
      margin: 0;
      color: #4f6485;
      font-size: clamp(0.85rem, 1.05vw, 0.94rem);
      line-height: 1.45;
    }

    /* Language Option Rows */
    .language-options {
      display: grid;
      gap: 11px;
      min-width: 0;
    }

    .language-option {
      width: 100%;
      min-height: 54px;
      padding: 10px 16px;
      border: 1.5px solid #c5d6ec;
      border-radius: 13px;
      background: #ffffff;
      color: #0b1e48;
      font: inherit;
      text-align: left;
      display: grid;
      grid-template-columns: 32px 1px minmax(0, 1fr) 22px;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      box-sizing: border-box;
      transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease, transform 120ms ease;
    }

    .language-option:hover:not(.selected) {
      background: #f7fbff;
      border-color: #8ab8f2;
    }

    .language-option.selected {
      background: linear-gradient(135deg, #edf6ff, #e2f0ff);
      border: 2px solid #2b77e5;
      padding: 9.5px 15.5px;
      box-shadow: 0 5px 14px rgba(17, 94, 224, 0.11);
    }

    .language-option:focus-visible {
      outline: 3px solid #105ce8;
      outline-offset: 2px;
    }

    .option-glyph {
      display: grid;
      place-items: center;
      font-size: 1.45rem;
      font-weight: 800;
      line-height: 1;
      color: #091d4a;
      user-select: none;
    }

    .option-divider {
      width: 1px;
      height: 28px;
      background: #cfdef0;
    }

    .language-option.selected .option-divider {
      background: #9ec4f6;
    }

    .option-text {
      display: inline-flex;
      align-items: center;
      min-width: 0;
      font-size: 1.05rem;
      line-height: 1.35;
      color: #091d4a;
    }

    .option-text b {
      font-weight: 750;
      color: #091d4a;
    }

    .option-radio {
      position: relative;
      justify-self: end;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 2px solid #253d68;
      background: #ffffff;
      box-sizing: border-box;
      flex-shrink: 0;
      transition: border-color 150ms ease;
    }

    .language-option.selected .option-radio {
      border-color: #145be0;
    }

    .language-option.selected .option-radio::after {
      content: '';
      position: absolute;
      inset: 3.5px;
      border-radius: 50%;
      background: #145be0;
    }

    /* Full-width Blue-to-Cyan Continue Button */
    .continue-btn {
      width: 100%;
      min-height: 50px;
      padding: 11px 22px;
      border: 0;
      border-radius: 999px;
      background: linear-gradient(90deg, #0b3fd6 0%, #0571de 54%, #009cd5 100%);
      color: #ffffff;
      font: inherit;
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 4px;
      box-shadow: 0 10px 24px rgba(9, 86, 212, 0.24);
      transition: filter 150ms ease, transform 140ms ease, box-shadow 150ms ease;
    }

    .continue-btn:hover {
      filter: brightness(1.04);
      transform: translateY(-1px);
      box-shadow: 0 13px 28px rgba(9, 86, 212, 0.30);
    }

    .continue-btn:active {
      transform: translateY(0);
    }

    .continue-btn:focus-visible {
      outline: 3px solid #105ce8;
      outline-offset: 3px;
    }

    /* Desktop Split Screen */
    @media (min-width: 860px) {
      .language-card {
        grid-template-columns: 1fr 1fr;
      }

      .hero-artwork img {
        width: min(100%, 680px);
      }
    }

    /* Narrow Screens */
    @media (max-width: 560px) {
      .hero-artwork img {
        max-width: 390px;
      }

      .form-panel {
        padding: 24px 16px 28px;
      }

      .language-option {
        min-height: 56px;
        padding: 10px 14px;
        gap: 10px;
        grid-template-columns: 30px 1px minmax(0, 1fr) 22px;
      }

      .language-option.selected {
        padding: 9.5px 13.5px;
      }

      .option-glyph {
        font-size: 1.25rem;
      }

      .continue-btn {
        min-height: 50px;
      }
    }
  `],
})
export class LanguageComponent {
  readonly language = inject(InterfaceLanguageService);
  private readonly router = inject(Router);
  readonly returningToProfile = inject(ActivatedRoute).snapshot.queryParamMap.get('from') === 'profile';

  @ViewChildren('optionButton')
  private optionButtons?: QueryList<ElementRef<HTMLButtonElement>>;

  readonly options: readonly LanguageOption[] = [
    { code: 'ta', glyph: 'அ', nativeLabel: 'தமிழ்' },
    { code: 'si', glyph: 'අ', nativeLabel: 'සිංහල' },
    { code: 'en', glyph: 'A', nativeLabel: 'English' },
  ];

  onOptionKeydown(event: KeyboardEvent, index: number): void {
    let nextIndex = -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % this.options.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + this.options.length) % this.options.length;
    } else {
      return;
    }
    event.preventDefault();
    const nextOption = this.options[nextIndex];
    this.language.select(nextOption.code);
    this.optionButtons?.get(nextIndex)?.nativeElement.focus();
  }

  continue(): void {
    void this.router.navigate([this.returningToProfile ? '/student/profile' : '/auth/welcome']);
  }
}
