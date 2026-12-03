import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTransloco } from '@jsverse/transloco';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { authInterceptor } from '@ur/core/interceptors/auth.interceptor';
import { errorInterceptor } from '@ur/core/interceptors/error.interceptor';
import { TranslationLoader } from '@ur/core/localization/translation-loader';
import { InterfaceLanguageService } from './interface-language.service';
import { TEACHER_LIVE_PORT } from './features/teacher/live-classroom.model';
import { TeacherLiveApiAdapter } from './features/teacher/live-classroom-api.adapter';
export const appConfig: ApplicationConfig = { providers: [
  provideZoneChangeDetection({ eventCoalescing: true }),
  provideRouter(routes, withComponentInputBinding()),
  provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
  provideAnimationsAsync(),
  { provide: APP_SETTINGS, useValue: environment },
  { provide: TEACHER_LIVE_PORT, useExisting: TeacherLiveApiAdapter },
  provideTransloco({config: {availableLangs: ['en','ta','si'], defaultLang: 'en', fallbackLang: 'en', reRenderOnLangChange: true, prodMode: environment.production}, loader: TranslationLoader}),
  provideAppInitializer(() => inject(InterfaceLanguageService).restore()),
] };
