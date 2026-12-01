import { Component } from '@angular/core';
import { PrototypeExplorerComponent } from '@ur/ui/prototype/prototype-explorer.component';
import { SetPasswordComponent } from '@ur/ui/auth/set-password.component';

@Component({
  selector: 'ur-root',
  imports: [PrototypeExplorerComponent, SetPasswordComponent],
  // /set-password?email=…&token=… is the target of the welcome and password-reset email links.
  template: `@if (setPassword) { <ur-set-password /> } @else { <ur-prototype-explorer /> }`,
})
export class AppComponent {
  readonly setPassword = location.pathname.replace(/\/+$/, '').endsWith('/set-password');
}
