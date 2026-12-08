import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTransloco } from '@jsverse/transloco';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { TEACHER_SESSION_PORT } from '@ur/core/auth/teacher-session-port';
import { authInterceptor } from '@ur/core/interceptors/auth.interceptor';
import { errorInterceptor } from '@ur/core/interceptors/error.interceptor';
import { TranslationLoader } from '@ur/core/localization/translation-loader';
import { InterfaceLanguageService } from './interface-language.service';
import { TEACHER_LIVE_PORT } from './features/teacher/live-classroom.model';
import { TeacherLiveApiAdapter } from './features/teacher/live-classroom-api.adapter';
import { TEACHER_RECOVERY_CONTRACT, TeacherSessionHttpPort } from './features/teacher/teacher-auth.service';
import { TEACHER_DASHBOARD_PORT, TEACHER_PROFILE_PORT } from './features/teacher/teacher-account.model';
import { TEACHER_APPLICATION_PORT } from './features/teacher/teacher-application.model';
import { TEACHER_CLASS_READ_PORT } from './features/teacher/class-management.model';
import { TEACHER_CLASS_CHANGE_PORT } from './features/teacher/class-change.model';
import { TEACHER_DEMO_PORT } from './features/teacher/demo-video.model';
import { TEACHER_MATERIAL_PORT } from './features/teacher/learning-material.model';
import { TEACHER_PAPER_PORT } from './features/teacher/xact-paper.model';
import { TEACHER_ROSTER_PORT } from './features/teacher/roster.model';
import { TEACHER_QUESTION_BANK_PORT } from './features/teacher/xact-question-bank.model';
import {
  TeacherApplicationApiAdapter,
  TeacherClassChangeApiAdapter,
  TeacherClassReadApiAdapter,
  TeacherDashboardApiAdapter,
  TeacherDemoApiAdapter,
  TeacherMaterialApiAdapter,
  TeacherPaperApiAdapter,
  TeacherProfileApiAdapter,
  TeacherQuestionBankApiAdapter,
  TeacherRosterApiAdapter,
} from './features/teacher/teacher-api.adapters';
export const appConfig: ApplicationConfig = { providers: [
  provideZoneChangeDetection({ eventCoalescing: true }),
  provideRouter(routes, withComponentInputBinding()),
  provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
  provideAnimationsAsync(),
  { provide: APP_SETTINGS, useValue: environment },
  { provide: TEACHER_LIVE_PORT, useExisting: TeacherLiveApiAdapter },
  { provide: TEACHER_PROFILE_PORT, useExisting: TeacherProfileApiAdapter },
  { provide: TEACHER_DASHBOARD_PORT, useExisting: TeacherDashboardApiAdapter },
  { provide: TEACHER_APPLICATION_PORT, useExisting: TeacherApplicationApiAdapter },
  { provide: TEACHER_CLASS_READ_PORT, useExisting: TeacherClassReadApiAdapter },
  { provide: TEACHER_CLASS_CHANGE_PORT, useExisting: TeacherClassChangeApiAdapter },
  { provide: TEACHER_DEMO_PORT, useExisting: TeacherDemoApiAdapter },
  { provide: TEACHER_MATERIAL_PORT, useExisting: TeacherMaterialApiAdapter },
  { provide: TEACHER_PAPER_PORT, useExisting: TeacherPaperApiAdapter },
  { provide: TEACHER_ROSTER_PORT, useExisting: TeacherRosterApiAdapter },
  { provide: TEACHER_QUESTION_BANK_PORT, useExisting: TeacherQuestionBankApiAdapter },
  { provide: TEACHER_RECOVERY_CONTRACT, useValue: { confirmed: true } },
  { provide: TEACHER_SESSION_PORT, useExisting: TeacherSessionHttpPort },
  provideTransloco({config: {availableLangs: ['en','ta','si'], defaultLang: 'en', fallbackLang: 'en', reRenderOnLangChange: true, prodMode: environment.production}, loader: TranslationLoader}),
  provideAppInitializer(() =>
    Promise.all([
      inject(InterfaceLanguageService).restore(),
      inject(SessionService).initialize(),
    ]),
  ),
] };
