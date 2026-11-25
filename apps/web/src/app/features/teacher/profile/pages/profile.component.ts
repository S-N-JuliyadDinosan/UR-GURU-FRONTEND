import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TutorDraftService } from '../../tutor-draft.service';
@Component({
  selector: 'ur-teacher-profile',
  imports: [RouterLink, FormsModule],
  templateUrl: './profile.component.html',
  styleUrl: '../../workspace.css',
})
export class ProfilePageComponent {
  protected readonly draft = inject(TutorDraftService);
  protected name = this.draft.profile().name;
  protected bio = this.draft.profile().bio;
  protected saved = false;
  protected save(): void {
    this.draft.profile.update(profile => ({ ...profile, name: this.name.trim(), bio: this.bio.trim() }));
    this.saved = true;
  }
}
