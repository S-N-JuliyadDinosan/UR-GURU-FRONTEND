import { SessionAssets } from '../../session-assets.service';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TutorDraftService } from '../../tutor-draft.service';
@Component({
  selector: 'ur-teacher-profile',
  imports: [TutorTextPipe, RouterLink, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['../../workspace.css', './profile.component.css'],
})
export class ProfilePageComponent {
  protected readonly draft = inject(TutorDraftService);
  protected name = this.draft.profile().name;
  protected bio = this.draft.profile().bio;
  protected readonly initials = computed(() => {
    const words = this.draft.profile().name.trim().split(/\s+/);
    return [words[0], ...(words.length > 1 ? [words[words.length - 1]] : [])]
      .map((word) => Array.from(word)[0] || '')
      .join('')
      .toLocaleUpperCase();
  });
  protected editing = false;
  protected beginEdit(): void {
    this.name = this.draft.profile().name;
    this.bio = this.draft.profile().bio;
    this.saved = false;
    this.editing = true;
  }
  private readonly files = inject(SessionAssets);
  protected photoError = '';
  protected async choosePhoto(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      this.photoError = 'Choose a JPG, PNG or WebP photo up to 5 MB.';
      return;
    }
    try {
      const previous = this.draft.photoAsset();
      const asset = await this.files.save(file);
      this.draft.photoAsset.set(asset.id);
      this.draft.photo.set(asset.url);
      if (previous) await this.files.remove(previous);
    } catch {
      this.photoError = this.files.error();
      return;
    }
    this.photoError = '';
  }
  protected saved = false;
  protected save(): void {
    this.draft.profile.update((profile) => ({
      ...profile,
      name: this.name.trim(),
      bio: this.bio.trim(),
    }));
    this.editing = false;
    this.saved = true;
  }
}
