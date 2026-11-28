import { TeacherApplication } from '../../teacher-application.service';
import { ApplicationStatusComponent } from '../../application-status.component';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { IdentityDocumentComponent } from '../../identity-document.component';
import { Component, inject, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TutorDraftService } from '../../tutor-draft.service';
import { documentTypes } from '../../identity-document.model';
@Component({
  selector: 'ur-teacher-verification',
  imports: [TutorTextPipe, RouterLink, IdentityDocumentComponent, ApplicationStatusComponent],
  templateUrl: './verification.component.html',
  styleUrl: '../../workspace.css',
})
export class VerificationPageComponent implements OnDestroy {
  ngOnDestroy(): void {
    this.draft.identity.clear();
  }
  protected readonly draft = inject(TutorDraftService);
  protected readonly application = inject(TeacherApplication);
  protected get types() {
    return documentTypes;
  }
}
