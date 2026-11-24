import { Component, input } from '@angular/core';
@Component({selector:'ur-feature-page',template:`
  <p class="eyebrow">{{owner()}} · {{release()}} · {{requirement()}}</p>
  <h1>{{title()}}</h1><p>{{description()}}</p>
  <section class="panel"><h2>Implementation workspace</h2><p>This route is ready for the assigned developer. No backend records or completed business functionality are simulated.</p><p class="meta">Next: connect the approved DTO and endpoint, implement loading, empty, error and success states, then add role and ownership tests.</p></section>
`})
export class FeaturePageComponent { title=input.required<string>(); owner=input.required<string>(); release=input.required<string>(); requirement=input.required<string>(); description=input.required<string>(); }
