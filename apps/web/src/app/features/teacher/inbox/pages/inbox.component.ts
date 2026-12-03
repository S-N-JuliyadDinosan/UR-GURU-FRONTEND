import { Component } from '@angular/core';
import { SupportCenterComponent } from '../../support/center/support-center.component';
/** Existing inbox URL retained; communication now uses the same controlled support center. */
@Component({
  selector: 'ur-tutor-inbox',
  imports: [SupportCenterComponent],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.css',
})
export class InboxComponent {}
