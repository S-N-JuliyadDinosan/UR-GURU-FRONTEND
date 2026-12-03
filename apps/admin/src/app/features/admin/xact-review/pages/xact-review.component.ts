import { Component } from '@angular/core';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-xact-review',
  standalone: true,
  imports: [AdminPageHeaderComponent, AdminStatePanelComponent],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="XACT Review"
        subtitle="Academic answer key and explanation media verification."
        badge="Module Landing"
        badgeTone="neutral"
      />
      <ur-admin-state-panel
        mode="unavailable"
        title="XACT review APIs are not yet connected"
        message="This module is reserved for academic answer key and explanation media review. No XACT review endpoints are exposed in the current backend release."
      />
    </div>
  `,
})
export class XactReviewPageComponent {}
