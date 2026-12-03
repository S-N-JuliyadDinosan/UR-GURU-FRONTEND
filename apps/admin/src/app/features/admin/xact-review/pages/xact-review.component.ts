import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageHeaderComponent, AdminStatePanelComponent } from '../../shared/admin-ui.components';

@Component({
  selector: 'ur-admin-xact-review',
  standalone: true,
  imports: [RouterLink, AdminPageHeaderComponent, AdminStatePanelComponent],
  template: `
    <div class="adm-page">
      <ur-admin-page-header
        title="XACT Academic Review"
        subtitle="Academic answer-key verification and explanation-video moderation."
        badge="Blocked · Missing Backend Contract"
        badgeTone="warning"
      >
        <a class="adm-btn" routerLink="/admin/question-bank">View XACT Source Catalog</a>
      </ur-admin-page-header>

      <ur-admin-state-panel
        mode="unavailable"
        heading="XACT review queue endpoints are not yet implemented in the backend"
        message="While student exam attempts (/api/v1/xact/*), teacher paper authoring (/api/v1/xact/teacher/*), and source catalog status (/api/v1/xact/catalog/*) are live, no admin XACT answer-key or explanation-video moderation queue endpoints exist yet. This screen remains read-only until those backend contracts and reviewer policies are finalized."
      />
    </div>
  `,
})
export class XactReviewPageComponent {}
