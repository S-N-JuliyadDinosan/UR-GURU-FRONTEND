import { Component, computed, inject, input, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '@ur/core/auth/session.service';
import { PortalRole } from '@ur/models/session';
export interface NavItem { path:string; label:string; roles:PortalRole[]; }
@Component({selector:'ur-portal-shell',imports:[RouterLink,RouterLinkActive,RouterOutlet,TranslocoPipe],template:`
<div class="shell" [class.menu-open]="menuOpen()"><aside class="sidebar" id="portal-sidebar"><div class="brand">
@if (brandLogo(); as logo) { <img class="portal-brand-logo" [src]="logo" alt="" width="40" height="40"> }
<span>UR GURU</span></div><p>{{basePath() === '/teacher' ? ('tutor.Tutor Workspace' | transloco) : title()}}</p>
<nav class="nav" aria-label="Portal navigation">@for(item of visible(); track item.path){
@if(basePath() === '/teacher' && groupHeading(item.path); as group){<p class="nav-group-label">{{ ('tutor.' + group) | transloco }}</p>}
<a [routerLink]="basePath()+'/'+item.path" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="menuOpen.set(false)">
@if(basePath() === '/teacher'){<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="iconPath(item.path)"/></svg>}
<span>{{basePath() === '/teacher' ? (('tutor.' + item.label) | transloco) : item.label}}</span></a>}</nav></aside>
<main class="content"><header class="topbar">
@if(basePath() === '/teacher'){
<button class="nav-toggle" type="button" aria-label="Toggle navigation" aria-controls="portal-sidebar" [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())">☰</button>
}
<span class="eyebrow">{{basePath() === '/teacher' ? (('tutor.' + activePage()) | transloco) : title()}}</span><div class="actions"><label>{{ basePath() === '/teacher' ? ('tutor.Language' | transloco) : 'Language' }} <select #lang [value]="i18n.getActiveLang()" (change)="setLanguage(lang.value)"><option value="en">English</option><option value="ta">தமிழ்</option><option value="si">සිංහල</option></select></label>@if(basePath() === '/teacher'){
<a class="header-icon" routerLink="/teacher/notifications" aria-label="Notifications" title="Notifications"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></a>
<a class="header-icon" routerLink="/teacher/profile" aria-label="Tutor profile" title="Tutor profile"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg></a>
}
<button class="btn secondary" (click)="leave()">{{ basePath() === '/teacher' ? ('tutor.Exit session' | transloco) : 'Exit session' }}</button></div></header>
@if(session.previewRole()){<div class="notice">{{ basePath() === '/teacher' ? ('tutor.Demo workspace · Sample data' | transloco) : 'Demo workspace · Sample data' }}</div>}<router-outlet /></main></div>`})
export class PortalShellComponent {
 title=input.required<string>(); basePath=input.required<string>(); items=input.required<NavItem[]>(); brandLogo=input<string>();
 readonly session=inject(SessionService); private router=inject(Router); protected readonly i18n=inject(TranslocoService);
 readonly menuOpen=signal(false);
 private readonly currentUrl=toSignal(this.router.events.pipe(
   filter(event=>event instanceof NavigationEnd),
   map(event=>event.urlAfterRedirects),
   startWith(this.router.url)
 ), {requireSync:true});
 readonly activePage=computed(()=>this.items().find(item=>this.currentUrl().split('?')[0]===this.basePath()+'/'+item.path)?.label ?? this.title());
 groupHeading(path:string):string {
   return ({dashboard:'Workspace', classes:'Teaching', xact:'Assessment', earnings:'Finance', verification:'Account'} as Record<string,string>)[path] ?? '';
 }
 private readonly icons:Record<string,string> = {
     dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
     inbox:'M3 5h18v14H3zM3 6l9 7 9-7',
     students:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
     classes:'M12 5v16M3 3c4 0 7 0 9 2 2-2 5-2 9-2v16c-4 0-7 0-9 2-2-2-5-2-9-2z',
     batches:'M3 5h18v16H3zM7 3v4M17 3v4M3 11h18M7 15h2M15 15h2',
     'live-sessions':'M3 5h12v14H3zM15 10l6-4v12l-6-4',
     'demo-videos':'M3 5h18v14H3zM10 9l5 3-5 3z',
     resources:'M4 3h11l5 5v13H4zM14 3v6h6M8 13h8M8 17h6',
     xact:'M4 3h11l5 5v13H4zM8 13h8M8 17h5M14 3v6h6',
     assignments:'M8 4h8v3H8zM8 5H4v16h16V5h-4M8 11h8M8 15h6',
     'xact-reports':'M4 3v18h17M8 16v-5M13 16V7M18 16v-8',
     'explanation-videos':'M3 5h18v14H3zM10 9l5 3-5 3z',
     earnings:'M3 5h17v15H3zM3 5V3h15M16 10h5v5h-5z',
     verification:'M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6zM8 12l3 3 5-6',
     profile:'M20 21v-2a8 8 0 0 0-16 0v2M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
     settings:'M3 6h18M3 12h18M3 18h18M8 3v6M16 9v6M8 15v6',
     notifications:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4'
   };
 iconPath(path:string):string { return this.icons[path] ?? this.icons['resources']; }
 private readonly teacherOrder=['dashboard','inbox','students','notifications','classes','batches','live-sessions','demo-videos','resources','xact','assignments','xact-reports','explanation-videos','earnings','verification','profile','settings'];
 readonly visible=computed(()=>{
   const items=this.items().filter(item=>this.session.hasRole(item.roles));
   return this.basePath()==='/teacher'
     ? items.sort((a,b)=>this.teacherOrder.indexOf(a.path)-this.teacherOrder.indexOf(b.path))
     : items;
 });
 setLanguage(lang:string){ if(['en','ta','si'].includes(lang)) {this.i18n.setActiveLang(lang); document.documentElement.lang=lang;} }
 leave(){this.session.clear();void this.router.navigate(['/login']);}
}
