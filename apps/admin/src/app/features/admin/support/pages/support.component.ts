import { Component } from '@angular/core';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-support',
  standalone: true,
  imports: [AdminPageHeaderComponent, AdminStatePanelComponent],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Support Cases"
        subtitle="Authorized operational exceptions and learner/teacher support escalations."
        badge="Module Landing"
        badgeTone="neutral"
      />
      <ur-admin-state-panel
        mode="unavailable"
        title="Support case queue APIs are not yet connected"
        message="This module is reserved for operational support tickets and exception handling. No support case endpoints are exposed in the current backend release."
      />
    </div>
  `,
})
export class SupportPageComponent {}
