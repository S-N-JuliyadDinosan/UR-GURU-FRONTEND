import { TutorTextPipe } from '../../tutor-text.pipe';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TutorDraftService } from '../../tutor-draft.service';
import { TeacherAccount } from '../../teacher-account.service';
import { ProfileChanges, TeacherProfileSnapshot } from '../../teacher-account.model';
import { ProfilePhotoPreview } from '../../profile-photo-preview.service';
import { TeacherApplication } from '../../teacher-application.service';
@Component({
  selector: 'ur-teacher-profile',
  providers: [ProfilePhotoPreview],
  imports: [TutorTextPipe, RouterLink, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['../../workspace.css', './profile.component.css'],
})
export class ProfilePageComponent implements OnDestroy {
  protected readonly draft = inject(TutorDraftService);
  protected readonly account = inject(TeacherAccount);
  protected readonly application = inject(TeacherApplication);
  protected readonly photo = inject(ProfilePhotoPreview);
  protected readonly name = signal('');
  protected readonly bio = signal('');
  protected readonly editing = signal(false);
  private editSession: ReturnType<TeacherAccount['currentSession']> = null;
  private editPreview = false;
  protected readonly editorCurrent = computed(
    () =>
      this.editing() &&
      this.editSession === this.account.currentSession() &&
      this.editPreview === this.account.preview(),
  );
  protected readonly error = signal('');
  protected readonly localSaved = signal(false);
  private readonly baseline = signal({ name: '', bio: '' });
  private readonly originalProfile = signal<TeacherProfileSnapshot | null>(null);
  protected readonly dirty = computed(
    () =>
      this.editorCurrent() &&
      (this.name() !== this.baseline().name ||
        this.bio() !== this.baseline().bio ||
        this.photo.changed()),
  );
  protected readonly view = computed(() => {
    const saved = this.account.profile();
    if (saved) return saved;
    const allowed = this.account.canEditLocal();
    return {
      displayName: allowed ? this.draft.profile().name : '',
      bio: allowed ? this.draft.profile().bio : '',
      phone: allowed ? this.draft.registration().mobile : '',
      qualification: allowed ? this.draft.preferences().qualification : '',
      experience: allowed ? (this.draft.onboardingDetails()['teaching-experience'] ?? '') : '',
      subjects: allowed ? [...new Set(this.draft.subjects())] : [],
      media: allowed ? [...new Set(this.draft.teachingMedia())] : [],
    };
  });
  protected readonly initials = computed(() =>
    this.view()
      .displayName.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => Array.from(s)[0])
      .join('')
      .toLocaleUpperCase(),
  );
  protected readonly changes = computed<ProfileChanges>(() => {
    const original = this.originalProfile(),
      changes: ProfileChanges = {};
    if (original && this.name().trim() !== original.displayName)
      changes.displayName = this.name().trim();
    if (original && this.bio().trim() !== original.bio) changes.bio = this.bio().trim();
    return changes;
  });
  protected readonly canSaveServer = computed(
    () =>
      this.editorCurrent() &&
      this.originalProfile()?.ownerId === this.account.identity()?.id &&
      !!this.name().trim() &&
      !this.photo.changed() &&
      !this.photo.checking() &&
      this.account.canUpdate(this.changes()),
  );
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('discardDialog');
  protected readonly confirming = signal(false);
  private leavePromise?: Promise<boolean>;
  private resolveLeave?: (value: boolean) => void;
  constructor() {
    let owner = this.account.currentSession(),
      preview = this.account.preview();
    effect(() => {
      const current = this.account.currentSession(),
        mode = this.account.preview();
      if (owner !== current || preview !== mode) {
        owner = current;
        preview = mode;
        this.resetEditor();
        this.answerLeave(true);
      }
    });
    effect(() => {
      if (this.account.savedMessage() && this.account.profile() && this.editing()) {
        const profile = this.account.profile()!;
        this.name.set(profile.displayName);
        this.bio.set(profile.bio);
        this.editing.set(false);
        this.localSaved.set(false);
      }
    });
    effect(() => {
      if (this.confirming() && this.dialog() && !this.dialog()!.nativeElement.open)
        this.dialog()!.nativeElement.showModal();
    });
  }
  ngOnInit(): void {
    this.account.refreshProfile();
    if (this.application.available && !this.application.snapshot()) this.application.refresh();
  }
  protected beginEdit(): void {
    if (!this.account.canEditLocal()) return;
    this.editSession = this.account.currentSession();
    this.editPreview = this.account.preview();
    const values = { name: this.view().displayName, bio: this.view().bio };
    this.baseline.set(values);
    this.name.set(values.name);
    this.bio.set(values.bio);
    this.originalProfile.set(this.account.profile());
    this.error.set('');
    this.localSaved.set(false);
    this.account.savedMessage.set('');
    this.editing.set(true);
  }
  protected async choosePhoto(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!this.editing()) this.beginEdit();
    await this.photo.select(file);
  }
  protected removePhoto(): void {
    if (!this.editing()) this.beginEdit();
    this.photo.remove();
  }
  protected saveLocal(): void {
    if (!this.editorCurrent() || !this.account.canEditLocal() || this.photo.checking()) return;
    if (!this.name().trim()) {
      this.error.set('Enter a display name.');
      return;
    }
    this.draft.profile.update((profile) => ({
      ...profile,
      name: this.name().trim(),
      bio: this.bio().trim(),
    }));
    this.photo.commitLocal();
    this.editing.set(false);
    this.localSaved.set(true);
    this.error.set('');
  }
  protected saveServer(): void {
    if (!this.canSaveServer()) return;
    this.account.updateProfile(this.changes());
  }
  protected cancel(): void {
    this.name.set(this.baseline().name);
    this.bio.set(this.baseline().bio);
    this.photo.cancel();
    this.editing.set(false);
    this.error.set('');
  }
  private resetEditor(): void {
    this.editing.set(false);
    this.name.set('');
    this.bio.set('');
    this.baseline.set({ name: '', bio: '' });
    this.originalProfile.set(null);
    this.localSaved.set(false);
    this.error.set('');
  }
  confirmLeave(): boolean | Promise<boolean> {
    if (!this.dirty() || !this.account.canEditLocal()) return true;
    if (!this.leavePromise) {
      this.leavePromise = new Promise((resolve) => (this.resolveLeave = resolve));
      this.confirming.set(true);
    }
    return this.leavePromise;
  }
  protected answerLeave(discard: boolean): void {
    if (discard && this.editing()) this.cancel();
    this.confirming.set(false);
    if (this.dialog()?.nativeElement.open) this.dialog()!.nativeElement.close();
    this.resolveLeave?.(discard);
    this.resolveLeave = undefined;
    this.leavePromise = undefined;
  }
  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  ngOnDestroy(): void {
    this.resolveLeave?.(true);
  }
}
