import { Component, input, output } from '@angular/core';
@Component({selector:'ur-state-panel',template:`<section class="panel" role="status">@if (state()==='loading') { Loading… } @else if(state()==='error') { <p>{{message()}}</p><button class="btn" (click)="retry.emit()">Retry</button> } @else { <p>{{message()}}</p> }</section>`})
export class StatePanelComponent { state=input.required<'loading'|'error'|'empty'>(); message=input('No records available.'); retry=output<void>(); }
