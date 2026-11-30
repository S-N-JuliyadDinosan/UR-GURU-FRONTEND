import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { Track } from 'livekit-client';
/** DOM media binding only. Never renders local audio or participant metadata. */
@Directive({ selector: 'video[urLiveTrack],audio[urLiveTrack]' })
export class LiveMediaDirective {
  readonly urLiveTrack = input<Track | null>(null);
  readonly localMedia = input(false);
  private readonly element = inject<ElementRef<HTMLMediaElement>>(ElementRef).nativeElement;
  constructor() {
    effect((cleanup) => {
      const track = this.urLiveTrack(),
        element = this.element;
      element.autoplay = true;
      element.muted = this.localMedia();
      if (element instanceof HTMLVideoElement) element.playsInline = true;
      if (!track) return;
      if (this.localMedia() && track.kind === 'audio') return;
      track.attach(element);
      cleanup(() => {
        track.detach(element);
        element.srcObject = null;
      });
    });
  }
}
