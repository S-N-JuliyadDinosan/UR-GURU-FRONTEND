import { InjectionToken } from '@angular/core';
export interface AppSettings { production: boolean; apiBaseUrl: string; previewEnabled: boolean; }
export const APP_SETTINGS = new InjectionToken<AppSettings>('UR GURU settings');
