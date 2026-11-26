import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
@Component({selector:'ur-login',imports:[TranslocoPipe],template:`<main class="login"><p class="eyebrow">UR GURU · Administration</p><h1>{{ 'welcome' | transloco }}</h1><p>Angular development starter for Sri Lankan A/L education and XACT assessments.</p><section class="panel"><h2>Authentication integration</h2><p>Real login, verification, recovery and session refresh must be connected to the approved ASP.NET Core contract. No credentials are collected by this starter.</p><p>Login integration is not configured.</p></section></main>`})
export class LoginComponent {}
