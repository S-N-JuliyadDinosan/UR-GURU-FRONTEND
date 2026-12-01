import { Component } from '@angular/core';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-curriculum',
  standalone: true,
  imports: [AdminPageHeaderComponent, AdminStatePanelComponent],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Curriculum"
        subtitle="Manage approved A/L curricula, subject syllabi, and trilingual availability."
        badge="Module Landing"
        badgeTone="neutral"
      />
      <ur-admin-state-panel
        mode="unavailable"
        title="Curriculum management APIs are not yet connected"
        message="This module is reserved for curriculum and language availability administration. No curriculum write endpoints are exposed in the current backend release."
      />
    </div>
  `,
})
export class CurriculumPageComponent {}
