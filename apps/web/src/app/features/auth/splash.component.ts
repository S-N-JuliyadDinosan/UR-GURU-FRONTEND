import { TranslocoPipe } from '@jsverse/transloco';
import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-splash',
  standalone: true,
  imports: [TranslocoPipe],
  template: `
    <main class="welcome-page dev3-wave-background">
      <div class="welcome-intro">
        <div class="welcome-kicker">{{ 'splashWelcome' | transloco }}</div>
        <img class="welcome-logo" src="assets/ur-guru-logo-clean.png" alt="UR GURU logo">
        <h1 class="welcome-title">{{ 'findGuru' | transloco }}<span>{{ 'beGuru' | transloco }}</span></h1>
        <p class="welcome-description">{{ 'splashDescription' | transloco }}</p>
      </div>
      <div class="welcome-art">
        <img src="assets/ur-guru-welcome-books.png" alt="Graduation cap on books with a lightbulb">
      </div>
      <div class="welcome-actions">
        <button type="button" class="welcome-button" (click)="goToLanguage()">{{ 'getStarted' | transloco }}</button>
        <div class="welcome-curriculum">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path d="m2 11 14-6 14 6-14 6-14-6Z" stroke="#1263E9" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M7 14v9c5 4 13 4 18 0v-9" stroke="#1263E9" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M29 12v11" stroke="#E9A800" stroke-width="2" stroke-linecap="round"/>
            <circle cx="29" cy="25" r="2" fill="#F4B600"/>
          </svg>
          <span>{{ 'sriLankanCurriculum' | transloco }}</span>
        </div>
      </div>
    </main>
  `,
  styles: [`
    :host { display: block; }
    .welcome-page {
      position: relative;
      isolation: isolate;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-height: 100dvh;
      overflow: hidden;
      padding: clamp(36px, 6vh, 64px) 20px clamp(70px, 9vh, 102px);
      color: #0b194d;
      text-align: center;
      font-family: Inter, system-ui, sans-serif;
    }
    .welcome-intro { display: grid; justify-items: center; }
    .welcome-kicker {
      display: flex;
      align-items: center;
      gap: clamp(8px, 2vw, 17px);
      font-size: clamp(.68rem, 2.5vw, 1rem);
      font-weight: 900;
      letter-spacing: .09em;
      color: #1537d9;
    }
    .welcome-kicker::before, .welcome-kicker::after {
      content: '';
      width: clamp(20px, 5vw, 59px);
      height: 2px;
      background: #1652ff;
    }
    .welcome-logo {
      display: block;
      width: clamp(112px, 18vw, 192px);
      aspect-ratio: 1;
      object-fit: contain;
      margin: clamp(14px, 2.5vh, 22px) auto;
      padding: 5px;
      border-radius: 23%;
      background: #fff;
      box-shadow: 0 12px 32px #16337335;
    }
    .welcome-title {
      margin: 0;
      font-size: clamp(1.85rem, 4vw, 2.6rem);
      font-weight: 900;
      letter-spacing: -.045em;
      line-height: 1.12;
    }
    .welcome-title span { display: block; color: #173de0; }
    .welcome-title::after {
      content: '';
      display: block;
      width: 52%;
      height: 8px;
      margin: 7px auto 0;
      border-radius: 50%;
      transform: rotate(-3deg);
      background: #ffba18;
    }
    .welcome-description {
      max-width: 520px;
      margin: 14px 0 0;
      color: #1b3464;
      font-size: clamp(.9rem, 2vw, 1.1rem);
      line-height: 1.55;
      font-weight: 550;
    }
    .welcome-art {
      height: clamp(105px, 17vh, 156px);
      width: min(74vw, 285px);
      margin-top: 14px;
      overflow: hidden;
    }
    .welcome-art img { display: block; width: 100%; height: auto; }
    .welcome-actions {
      width: min(100%, 690px);
      margin-top: 16px;
    }
    .welcome-button {
      display: block;
      width: 100%;
      min-height: clamp(52px, 7vh, 66px);
      padding: 12px 22px;
      border: 0;
      border-radius: 999px;
      background: linear-gradient(100deg, #05bde8, #0c58df 60%, #1226b5);
      box-shadow: 0 10px 24px #0756b638;
      color: #fff;
      font: inherit;
      font-size: clamp(1rem, 3vw, 1.5rem);
      font-weight: 900;
      cursor: pointer;
    }
    .welcome-button:focus-visible { outline: 3px solid #152b91; outline-offset: 4px; }
    .welcome-curriculum {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      margin-top: 15px;
      font-size: clamp(.75rem, 2.6vw, 1rem);
      font-weight: 750;
    }
    .welcome-curriculum svg { display: block; width: clamp(26px, 7vw, 42px); flex: none; }
    .welcome-curriculum span { border-inline-start: 1px solid #81baff; padding: 8px 0 8px 12px; }
  `]
})
export class SplashComponent {
  constructor(private router: Router) {}

  goToLanguage(): void {
    this.router.navigate(['/auth/language']);
  }
}
