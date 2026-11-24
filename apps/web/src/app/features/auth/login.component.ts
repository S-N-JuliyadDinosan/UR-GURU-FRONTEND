import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole } from '@ur/models/session';
@Component({selector:'ur-login',imports:[TranslocoPipe],template:`<main class="login"><p class="eyebrow">UR GURU · Learning marketplace</p><h1>{{ 'welcome' | transloco }}</h1><p>Angular development starter for Sri Lankan A/L education and XACT assessments.</p><section class="panel"><h2>Authentication integration</h2><p>Real login, verification, recovery and session refresh must be connected to the approved ASP.NET Core contract. No credentials are collected by this starter.</p>@if(settings.previewEnabled && !settings.production){<div class="notice">Preview mode is local development only. It does not issue tokens or authorize backend requests.</div><div class="actions"><button class="btn" (click)="preview('student')">Student preview</button><button class="btn" (click)="preview('teacher')">Teacher preview</button></div>} @else {<p>Login integration is not configured.</p>}</section></main>`})
export class LoginComponent {readonly settings=inject(APP_SETTINGS);private session=inject(SessionService);private router=inject(Router);preview(role:PortalRole){if(this.settings.production || !this.settings.previewEnabled)return;this.session.enterPreview(role);void this.router.navigate(['/',role]);}}
