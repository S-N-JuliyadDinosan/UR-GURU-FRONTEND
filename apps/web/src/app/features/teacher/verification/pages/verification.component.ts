import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TutorDraftService, documentTypes } from '../../tutor-draft.service';
@Component({
  selector: 'ur-teacher-verification',
  imports: [RouterLink],
  templateUrl: './verification.component.html',
  styleUrl: '../../workspace.css',
})
export class VerificationPageComponent {
  protected readonly draft = inject(TutorDraftService);
  protected readonly types = documentTypes;
}
