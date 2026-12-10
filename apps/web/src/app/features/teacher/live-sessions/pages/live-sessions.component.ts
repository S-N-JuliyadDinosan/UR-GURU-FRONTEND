import {
  Component,
  HostListener,
  computed,
  effect,
  inject,
  viewChild,
  ElementRef,
} from '@angular/core';
import { FormsModule, NgModel } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { LiveKitService } from '@ur/integrations/livekit/livekit.service';
import { Camera, Mic, MonitorUp, LogOut, LucideAngularModule } from 'lucide-angular';
import { TutorTextPipe } from '../../tutor-text.pipe';
import { TeacherLiveClassroom } from '../../live-classroom.service';
import { LiveMediaDirective } from '../../live-media.directive';
import { TeacherLiveManageComponent } from '../components/live-manage.component';
@Component({
  selector: 'ur-teacher-live-sessions',
  providers: [LiveKitService, TeacherLiveClassroom],
  imports: [TutorTextPipe, RouterLink, FormsModule, LiveMediaDirective, LucideAngularModule, TeacherLiveManageComponent],
  templateUrl: './live-sessions.component.html',
  styleUrl: './live-sessions.component.css',
})
export class LiveSessionsPageComponent {
  readonly live = inject(TeacherLiveClassroom);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  private readonly router = inject(Router);
  get cameraIcon() {
    return Camera;
  }
  get micIcon() {
    return Mic;
  }
  get screenIcon() {
    return MonitorUp;
  }
  get leaveIcon() {
    return LogOut;
  }
  readonly connectionLabel = computed(
    () =>
      ({
        prejoin: 'Pre-join',
        authorizing: 'Authorizing room access',
        connecting: 'Connecting',
        connected: 'Connected to provider',
        reconnecting: 'Reconnecting',
        disconnected: 'Disconnected',
        failed: 'Connection failed',
      })[this.live.phase()],
  );
  readonly cameras = computed(() => this.live.devices().filter((d) => d.kind === 'videoinput'));
  readonly microphones = computed(() => this.live.devices().filter((d) => d.kind === 'audioinput'));
  readonly confirmation = viewChild<ElementRef<HTMLDialogElement>>('confirmation');
  confirmKind: 'leave' | 'end' = 'leave';
  private resolveLeave?: (value: boolean) => void;
  demoUrl = '';
  demoToken = '';
  demoRoom = '';
  demoIdentity = '';
  demoExpiry = '';
  constructor() {
    let previous = this.live.account.currentSession();
    effect(() => {
      const current = this.live.account.currentSession();
      if (current !== previous) {
        previous = current;
        this.demoToken = '';
        this.answer(false);
      }
    });
    effect(() => {
      const params = this.params();
      this.live.select(params.get('lesson') ?? '', params.get('demo') === '1');
      this.demoToken = '';
    });
    effect(() => {
      if (!this.live.account.canEditLocal()) {
        this.demoToken = '';
        this.answer(false);
      }
    });
  }
  ngOnInit(): void {
    if (!this.live.classes.confirmed() && this.live.classes.readAvailable)
      this.live.classes.refresh();
    if (!this.live.account.dashboard() && this.live.account.dashboardAvailable)
      this.live.account.refreshDashboard();
  }
  async selectSession(reference: string, picker: NgModel): Promise<void> {
    const moved = await this.router.navigate(['/teacher/live-sessions'], {
      queryParams: reference ? { lesson: reference } : {},
    });
    if (!moved)
      picker.control.setValue(this.live.selected(), {
        emitEvent: false,
        emitViewToModelChange: false,
      });
  }
  async connectDemo(): Promise<void> {
    const token = this.demoToken;
    this.demoToken = '';
    await this.live.joinDemo({
      url: this.demoUrl,
      token,
      roomName: this.demoRoom,
      identity: this.demoIdentity,
      expiresAt: Date.parse(this.demoExpiry),
    });
  }
  confirmLeave(): boolean | Promise<boolean> {
    if (!this.live.hasActivity()) return true;
    if (this.resolveLeave) return false;
    this.confirmKind = 'leave';
    return new Promise((resolve) => {
      this.resolveLeave = resolve;
      this.confirmation()?.nativeElement.showModal();
    });
  }
  askLeave(): void {
    this.confirmKind = 'leave';
    this.confirmation()?.nativeElement.showModal();
  }
  askEnd(): void {
    if (!this.live.canEnd()) return;
    this.confirmKind = 'end';
    this.confirmation()?.nativeElement.showModal();
  }
  answer(yes: boolean): void {
    this.confirmation()?.nativeElement.close();
    const resolve = this.resolveLeave;
    this.resolveLeave = undefined;
    if (!yes) {
      resolve?.(false);
      return;
    }
    if (this.confirmKind === 'end') {
      this.live.end();
      resolve?.(false);
    } else {
      void this.live.leave().then(() => resolve?.(true));
    }
  }
  ngOnDestroy(): void {
    this.resolveLeave?.(false);
    this.resolveLeave = undefined;
    this.demoToken = '';
  }
  @HostListener('window:pagehide') pageHide(): void {
    void this.live.leave();
  }
  @HostListener('window:beforeunload', ['$event']) beforeUnload(event: BeforeUnloadEvent): void {
    if (this.live.hasActivity()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
}
