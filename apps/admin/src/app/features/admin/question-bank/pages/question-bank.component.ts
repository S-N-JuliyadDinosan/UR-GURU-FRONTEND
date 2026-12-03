import { Component } from '@angular/core';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-question-bank',
  standalone: true,
  imports: [AdminPageHeaderComponent, AdminStatePanelComponent],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="Question Bank"
        subtitle="Manage source rights, syllabus mapping, and trilingual translation versions."
        badge="Module Landing"
        badgeTone="neutral"
      />
      <ur-admin-state-panel
        mode="unavailable"
        title="Question bank administration APIs are not yet connected"
        message="This module is reserved for academic question bank review and translation rights. No question bank admin endpoints are exposed in the current backend release."
      />
    </div>
  `,
})
export class QuestionBankPageComponent {}
