import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TeacherDemoVideos } from '../../demo-video.service';
import { DemoRecord } from '../../demo-video.model';
import { TutorTextPipe } from '../../tutor-text.pipe';

@Component({
  selector: 'ur-teacher-demo-videos',
  providers: [TeacherDemoVideos],
  imports: [FormsModule, RouterLink, TutorTextPipe],
  templateUrl: './demo-videos.component.html',
  styleUrl: './demo-videos.component.css',
})
export class DemoVideosPageComponent {
  readonly demos = inject(TeacherDemoVideos);
  readonly review = viewChild<ElementRef<HTMLDialogElement>>('reviewDialog');
  readonly localPlayer = viewChild<ElementRef<HTMLVideoElement>>('video');
  readonly serverPlayer = viewChild<ElementRef<HTMLVideoElement>>('serverVideo');
  constructor() {
    for (const [player, url] of [
      [this.localPlayer, this.demos.preview],
      [this.serverPlayer, this.demos.playbackUrl],
    ] as const)
      effect((cleanup) => {
        const element = player()?.nativeElement,
          source = url();
        if (element && source)
          cleanup(() => {
            if (element.getAttribute('src') === source) {
              element.pause();
              element.removeAttribute('src');
              element.load();
            }
          });
      });
    effect(() => {
      if (!this.demos.selectedRecord() && this.review()?.nativeElement.open)
        this.review()?.nativeElement.close();
    });
  }
  ngOnInit(): void {
    if (this.demos.classes.readAvailable) this.demos.classes.refresh();
    if (this.demos.application.available) this.demos.application.refresh();
  }
  choose(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    this.demos.select(file);
  }
  openReview(r: DemoRecord): void {
    this.demos.openReview(r);
    if (this.demos.selectedRecord()) this.review()?.nativeElement.showModal();
  }
  closeReview(): void {
    if (!this.demos.working()) this.demos.closeReview();
  }
  mediaLoaded(video: HTMLVideoElement, url: string): void {
    this.demos.metadata(url, video.duration);
  }
  confirmLeave(): boolean {
    return !this.demos.working();
  }
}
