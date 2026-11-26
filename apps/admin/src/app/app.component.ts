import { Component } from '@angular/core';
import { PrototypeExplorerComponent } from '@ur/ui/prototype/prototype-explorer.component';

@Component({
  selector: 'ur-root',
  imports: [PrototypeExplorerComponent],
  template: '<ur-prototype-explorer />',
})
export class AppComponent {}
