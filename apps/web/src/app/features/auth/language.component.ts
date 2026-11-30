import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InterfaceLanguageService } from '../../interface-language.service';

@Component({
  selector: 'app-language',
  standalone: true,
  imports: [RouterLink, TranslocoPipe],
  template: `
    <main class="page-container dev3-auth-page dev3-wave-background">
      <div class="content-wrap">
        <a class="back-link" [routerLink]="returningToProfile ? '/student/profile' : '/auth/splash'">{{ 'back' | transloco }}</a>
        <h1 class="a-title">{{ 'languageTitle' | transloco }}</h1>
        <p class="a-sub">{{ 'languageHint' | transloco }}</p>

        <div class="language-options" role="group" [attr.aria-label]="'interfaceLanguage' | transloco" style="margin: 24px 0;">
          <button 
            type="button" 
            class="option" 
            [class.on]="language.active() === 'ta'"
            [attr.aria-pressed]="language.active() === 'ta'"
            (click)="language.select('ta')"
            style="width: 100%; text-align: left; font: inherit; background: white; margin-bottom: 12px;">
            <span class="radio"></span>
            <b lang="ta" style="font-size: 14px;">தமிழ்</b>
          </button>

          <button 
            type="button" 
            class="option" 
            [class.on]="language.active() === 'si'"
            [attr.aria-pressed]="language.active() === 'si'"
            (click)="language.select('si')"
            style="width: 100%; text-align: left; font: inherit; background: white; margin-bottom: 12px;">
            <span class="radio"></span>
            <b lang="si" style="font-size: 14px;">සිංහල</b>
          </button>

          <button 
            type="button" 
            class="option" 
            [class.on]="language.active() === 'en'"
            [attr.aria-pressed]="language.active() === 'en'"
            (click)="language.select('en')"
            style="width: 100%; text-align: left; font: inherit; background: white;">
            <span class="radio"></span>
            <b lang="en" style="font-size: 14px;">English</b>
          </button>
        </div>

        <button type="button" class="btn" (click)="continue()">{{ 'continue' | transloco }}</button>
      </div>
    </main>
  `,
  styles: [`
    .page-container {
      display: block;
    }
    .content-wrap {
      width: 100%;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      margin-bottom: 12px;
      color: #173de0;
      font-size: .875rem;
      font-weight: 700;
    }
    .a-title {
      margin: 0 0 8px;
      color: #0b1940;
      font-size: clamp(1.375rem, 2.2vw, 1.5rem);
      line-height: 1.25;
      letter-spacing: -.03em;
      font-weight: 790;
    }
    .a-sub {
      margin: 0;
      color: #506687;
      font-size: clamp(.8125rem, 1.2vw, .875rem);
      line-height: 1.55;
    }
    .language-options .option {
      min-height: 54px;
      padding: 12px 16px;
      border-radius: 14px;
    }
    .language-options .option b {
      font-size: .9375rem !important;
      line-height: 1.4;
    }
    .content-wrap > .btn {
      width: auto;
      min-height: 46px;
      padding: 11px 22px;
      border-radius: 12px;
      background: linear-gradient(105deg, #08b6eb, #1238dc);
      font-size: .875rem;
      font-weight: 750;
    }
  `]
})
export class LanguageComponent {
  readonly language = inject(InterfaceLanguageService);
  private readonly router = inject(Router);
  readonly returningToProfile = inject(ActivatedRoute).snapshot.queryParamMap.get('from') === 'profile';

  continue(): void {
    void this.router.navigate([this.returningToProfile ? '/student/profile' : '/auth/welcome']);
  }
}
