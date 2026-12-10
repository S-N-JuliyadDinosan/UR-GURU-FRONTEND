import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ConnectionState,
  DataPacket_Kind,
  Participant,
  RemoteParticipant,
  Room,
  RoomEvent,
  Track,
} from 'livekit-client';
import {
  BarChart3,
  BookOpen,
  Captions,
  Check,
  ChevronRight,
  Crown,
  Hand,
  LogOut,
  LucideAngularModule,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorOff,
  MonitorUp,
  MoreVertical,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  PhoneOff,
  Pin,
  PinOff,
  Send,
  Smile,
  Sparkles,
  Trash2,
  Users,
  Video,
  VideoOff,
  Wrench,
  X,
} from 'lucide-angular';
import { LiveMediaDirective } from '../../teacher/live-media.directive';
import { StudentLiveAttendanceSummaryDto } from '../../teacher/live-sessions-api.service';
import {
  CHAT_RATE_LIMIT_MS,
  EnrolledStudentInfo,
  LIVE_CLASSROOM_DATA_TOPIC,
  LiveRoomDataPacket,
  MAX_CHAT_LENGTH,
  MeetingCaptionLine,
  MeetingChatMessage,
  MeetingParticipant,
  MeetingPoll,
  MeetingReaction,
  MeetingReactionEmoji,
  MeetingRole,
  StudentSidebarTab,
  TeacherSidebarTab,
  WhiteboardPoint,
  WhiteboardStroke,
  computeInitials,
  formatElapsedDuration,
  isTeacherIdentity,
  parseProfileIdFromIdentity,
  pickAvatarColor,
  sanitizeRoomText,
} from './live-meeting.models';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

@Component({
  selector: 'ur-live-meeting-room',
  standalone: true,
  imports: [CommonModule, FormsModule, LiveMediaDirective, LucideAngularModule],
  templateUrl: './live-meeting-room.component.html',
  styleUrl: './live-meeting-room.component.scss',
})
export class LiveMeetingRoomComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly room = input.required<Room>();
  readonly role = input.required<MeetingRole>();
  readonly sessionId = input.required<string>();
  readonly sessionTitle = input('Live Session');
  readonly classTitle = input('');
  readonly batchName = input('');
  readonly actualStartAtUtc = input<string | null>(null);
  readonly cameraAllowed = input(false);
  readonly microphoneAllowed = input(false);
  readonly screenAllowed = input(false);
  readonly enrolledStudents = input<EnrolledStudentInfo[]>([]);
  readonly attendanceRows = input<StudentLiveAttendanceSummaryDto[]>([]);
  readonly attendanceLoading = input(false);
  readonly moderationBusy = input(false);
  readonly statusBanner = input('');

  readonly leaveRoom = output<void>();
  readonly endClass = output<void>();
  readonly muteParticipant = output<{ studentId: string; participantIdentity: string }>();
  readonly removeParticipant = output<{ studentId: string; participantIdentity: string }>();
  readonly toggleScreenShare = output<{ studentId: string; canScreenShare: boolean }>();
  readonly refreshAttendance = output<void>();

  readonly meetingShellRef = viewChild<ElementRef<HTMLElement>>('meetingShell');
  readonly whiteboardCanvasRef = viewChild<ElementRef<HTMLCanvasElement>>('whiteboardCanvas');

  // Lucide icons
  readonly icons = {
    BookOpen,
    Mic,
    MicOff,
    Video,
    VideoOff,
    MonitorUp,
    MonitorOff,
    Smile,
    Captions,
    Maximize2,
    Minimize2,
    PhoneOff,
    LogOut,
    Hand,
    Users,
    MessageSquare,
    Wrench,
    Send,
    Crown,
    MoreVertical,
    ChevronRight,
    BarChart3,
    Pencil,
    Pin,
    PinOff,
    PanelRightClose,
    PanelRightOpen,
    Sparkles,
    X,
    Check,
    Trash2,
  };

  readonly reactionChoices: readonly MeetingReactionEmoji[] = ['👏', '👍', '❤️', '😊'];
  readonly Math = Math;

  // Room & media state
  readonly connectionState = signal<'connected' | 'reconnecting' | 'disconnected' | 'ended'>('connected');
  readonly participants = signal<MeetingParticipant[]>([]);
  readonly localMicOn = signal(false);
  readonly localCameraOn = signal(false);
  readonly localScreenOn = signal(false);
  readonly localHandRaised = signal(false);
  readonly effectiveCameraAllowed = signal(false);
  readonly effectiveMicAllowed = signal(false);
  readonly effectiveScreenAllowed = signal(false);
  readonly audioBlocked = signal(false);
  readonly mediaBusy = signal(false);
  readonly roomAlert = signal('');

  // Layout & display modes
  readonly sidebarOpen = signal(true);
  readonly teacherTab = signal<TeacherSidebarTab>('participants');
  readonly studentTab = signal<StudentSidebarTab>('chat');
  readonly pinnedIdentity = signal<string | null>(null);
  readonly maximizeStage = signal(false);
  readonly focusMode = signal(false);
  readonly isFullscreen = signal(false);
  readonly fullscreenSupported = signal(
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled),
  );
  readonly sortMode = signal<'az' | 'hands'>('hands');
  readonly showAttendanceDrawer = signal(false);
  readonly openMenuIdentity = signal<string | null>(null);
  readonly showEndConfirm = signal(false);

  // Elapsed timer
  readonly elapsedSeconds = signal(0);
  readonly elapsedFormatted = computed(() => formatElapsedDuration(this.elapsedSeconds()));

  // Interactive features
  readonly chatMessages = signal<MeetingChatMessage[]>([]);
  readonly chatDraft = signal('');
  readonly showReactionPicker = signal(false);
  readonly floatingReactions = signal<MeetingReaction[]>([]);
  readonly inviteToSpeakBanner = signal(false);

  // Captions (browser Web Speech API when available)
  readonly captionsEnabled = signal(false);
  readonly captionsSupported = signal(this.detectSpeechRecognition() !== null);
  readonly activeCaptions = signal<MeetingCaptionLine[]>([]);

  // Student private notes
  readonly privateNotes = signal('');
  readonly notesSavedLabel = signal('');

  // Teacher-led poll
  readonly activePoll = signal<MeetingPoll | null>(null);
  readonly pollQuestionDraft = signal('');
  readonly pollOptionsDraft = signal<string[]>(['', '']);
  readonly myPollVoteOptionId = signal<string | null>(null);

  // Shared whiteboard
  readonly whiteboardOpen = signal(false);
  readonly whiteboardStrokes = signal<WhiteboardStroke[]>([]);
  readonly whiteboardColor = signal('#1e6dff');
  private drawingStroke: WhiteboardStroke | null = null;

  // Screen-share permission overrides tracked by teacher UI
  readonly grantedScreenShareIds = signal<Set<string>>(new Set());

  // Derived view state
  readonly connectedCount = computed(() => this.participants().length);
  readonly raisedHandsCount = computed(() => this.participants().filter((p) => p.handRaised).length);

  readonly activeScreenParticipant = computed(() => {
    const list = this.participants();
    const pinned = this.pinnedIdentity();
    if (pinned) {
      const pinnedMatch = list.find((p) => p.identity === pinned && p.screenTrack);
      if (pinnedMatch) return pinnedMatch;
    }
    return list.find((p) => p.screenTrack !== null) ?? null;
  });

  readonly stageParticipant = computed(() => {
    const list = this.participants();
    if (!list.length) return null;
    const pinned = this.pinnedIdentity();
    if (pinned) {
      const pinnedMatch = list.find((p) => p.identity === pinned);
      if (pinnedMatch) return pinnedMatch;
    }
    const screenSharer = this.activeScreenParticipant();
    if (screenSharer) return screenSharer;
    const speaking = list.find((p) => p.isSpeaking && !p.isLocal) ?? list.find((p) => p.isSpeaking);
    if (speaking) return speaking;
    return list.find((p) => p.isTeacher) ?? list[0];
  });

  readonly pipParticipant = computed(() => {
    const list = this.participants();
    const stage = this.stageParticipant();
    if (!stage || (!stage.screenTrack && !this.whiteboardOpen())) {
      return null;
    }
    const teacher = list.find((p) => p.isTeacher);
    if (teacher && (teacher.cameraTrack || this.whiteboardOpen() || teacher.identity !== stage.identity)) {
      return teacher;
    }
    return list.find((p) => p.identity !== stage.identity && p.cameraTrack) ?? null;
  });

  readonly sortedRosterParticipants = computed(() => {
    const list = [...this.participants()];
    const mode = this.sortMode();
    return list.sort((a, b) => {
      if (mode === 'hands' && a.handRaised !== b.handRaised) {
        return a.handRaised ? -1 : 1;
      }
      if (a.isTeacher !== b.isTeacher) {
        return a.isTeacher ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  });

  readonly offlineEnrolledStudents = computed(() => {
    const connectedIds = new Set(
      this.participants()
        .map((p) => p.profileId)
        .filter((id): id is string => Boolean(id)),
    );
    return this.enrolledStudents().filter((s) => !connectedIds.has(s.studentId));
  });

  readonly remoteAudioTracks = computed(() =>
    this.participants()
      .filter((p) => !p.isLocal)
      .flatMap((p) => p.audioTracks.map((track) => ({ key: `${p.identity}-${track.sid ?? 'aud'}`, track }))),
  );

  private readonly raisedHandMap = new Map<string, boolean>();
  private readonly lastChatBySender = new Map<string, number>();
  private readonly activeTimeouts = new Set<ReturnType<typeof setTimeout>>();
  private elapsedIntervalId: ReturnType<typeof setInterval> | null = null;
  private speechRecognition: SpeechRecognitionLike | null = null;
  private joinedAtMs = Date.now();
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder();

  constructor() {
    this.destroyRef.onDestroy(() => this.cleanupResources());

    effect(() => {
      this.effectiveCameraAllowed.set(this.cameraAllowed());
      this.effectiveMicAllowed.set(this.microphoneAllowed());
      this.effectiveScreenAllowed.set(this.screenAllowed());
    });

    effect(() => {
      const sid = this.sessionId();
      if (this.role() === 'student' && sid) {
        this.loadPrivateNotes(sid);
      }
    });

    effect(() => {
      const startIso = this.actualStartAtUtc();
      this.joinedAtMs = startIso && Number.isFinite(Date.parse(startIso)) ? Date.parse(startIso) : Date.now();
      this.updateElapsed();
    });

    effect((cleanup) => {
      const room = this.room();
      this.startElapsedTimer();

      const syncRoomState = () => {
        const list = [room.localParticipant, ...room.remoteParticipants.values()].map((p) =>
          this.mapParticipant(p, room.localParticipant),
        );
        this.participants.set(list);
        this.localMicOn.set(room.localParticipant.isMicrophoneEnabled);
        this.localCameraOn.set(room.localParticipant.isCameraEnabled);
        this.localScreenOn.set(room.localParticipant.isScreenShareEnabled);
        this.audioBlocked.set(!room.canPlaybackAudio);

        const perms = room.localParticipant.permissions;
        if (perms && Array.isArray(perms.canPublishSources) && perms.canPublishSources.length > 0) {
          const sources = new Set(perms.canPublishSources.map((s) => String(s).toLowerCase()));
          this.effectiveCameraAllowed.set(sources.has('camera') || sources.has('1'));
          this.effectiveMicAllowed.set(sources.has('microphone') || sources.has('2'));
          this.effectiveScreenAllowed.set(
            sources.has('screen_share') || sources.has('screenshare') || sources.has('3'),
          );
        }
      };

      const onPermissionsChanged = () => {
        syncRoomState();
        if (!this.effectiveScreenAllowed() && room.localParticipant.isScreenShareEnabled) {
          void room.localParticipant.setScreenShareEnabled(false).catch(() => undefined);
          this.roomAlert.set('Screen sharing permission was revoked by the teacher.');
        }
      };

      const onParticipantDisconnected = (participant: RemoteParticipant) => {
        this.raisedHandMap.delete(participant.identity);
        if (this.pinnedIdentity() === participant.identity) {
          this.pinnedIdentity.set(null);
        }
        syncRoomState();
      };

      const onConnectionStateChanged = (state: ConnectionState) => {
        if (state === ConnectionState.Connected) {
          this.connectionState.set('connected');
        } else if (state === ConnectionState.Reconnecting) {
          this.connectionState.set('reconnecting');
        } else if (state === ConnectionState.Disconnected && this.connectionState() !== 'ended') {
          this.connectionState.set('disconnected');
        }
      };

      const onDataReceived = (
        payload: Uint8Array,
        participant?: RemoteParticipant,
        _kind?: DataPacket_Kind,
        topic?: string,
      ) => {
        if (topic && topic !== LIVE_CLASSROOM_DATA_TOPIC) return;
        this.handleIncomingData(payload, participant);
      };

      const events = [
        RoomEvent.TrackSubscribed,
        RoomEvent.TrackUnsubscribed,
        RoomEvent.TrackMuted,
        RoomEvent.TrackUnmuted,
        RoomEvent.LocalTrackPublished,
        RoomEvent.LocalTrackUnpublished,
        RoomEvent.ParticipantConnected,
        RoomEvent.ActiveSpeakersChanged,
        RoomEvent.AudioPlaybackStatusChanged,
      ] as const;

      for (const ev of events) room.on(ev, syncRoomState);
      room.on(RoomEvent.ParticipantDisconnected, onParticipantDisconnected);
      room.on(RoomEvent.ParticipantPermissionsChanged, onPermissionsChanged);
      room.on(RoomEvent.ConnectionStateChanged, onConnectionStateChanged);
      room.on(RoomEvent.DataReceived, onDataReceived);

      syncRoomState();

      cleanup(() => {
        for (const ev of events) room.off(ev, syncRoomState);
        room.off(RoomEvent.ParticipantDisconnected, onParticipantDisconnected);
        room.off(RoomEvent.ParticipantPermissionsChanged, onPermissionsChanged);
        room.off(RoomEvent.ConnectionStateChanged, onConnectionStateChanged);
        room.off(RoomEvent.DataReceived, onDataReceived);
      });
    });

    effect(() => {
      if (this.whiteboardOpen()) {
        const timer = setTimeout(() => this.redrawWhiteboard(), 0);
        this.activeTimeouts.add(timer);
      }
    });
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    const active = typeof document !== 'undefined' && Boolean(document.fullscreenElement);
    this.isFullscreen.set(active);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.openMenuIdentity()) {
      this.openMenuIdentity.set(null);
    }
  }

  // Media controls
  async toggleMicrophone(): Promise<void> {
    if (!this.effectiveMicAllowed() || this.mediaBusy()) return;
    this.mediaBusy.set(true);
    this.roomAlert.set('');
    try {
      const next = !this.localMicOn();
      await this.room().localParticipant.setMicrophoneEnabled(next);
      if (next) {
        this.inviteToSpeakBanner.set(false);
        if (this.captionsEnabled()) {
          this.startSpeechCaptions();
        }
      } else {
        this.stopSpeechCaptions();
      }
    } catch {
      this.roomAlert.set('Microphone permission was denied or no microphone is available.');
    } finally {
      this.mediaBusy.set(false);
    }
  }

  async toggleCamera(): Promise<void> {
    if (!this.effectiveCameraAllowed() || this.mediaBusy()) return;
    this.mediaBusy.set(true);
    this.roomAlert.set('');
    try {
      await this.room().localParticipant.setCameraEnabled(!this.localCameraOn());
    } catch {
      this.roomAlert.set('Camera permission was denied or no camera is available.');
    } finally {
      this.mediaBusy.set(false);
    }
  }

  async toggleLocalScreenShare(): Promise<void> {
    if (!this.effectiveScreenAllowed() || this.mediaBusy()) return;
    this.mediaBusy.set(true);
    this.roomAlert.set('');
    try {
      await this.room().localParticipant.setScreenShareEnabled(!this.localScreenOn());
    } catch {
      this.roomAlert.set('Screen sharing was cancelled or blocked by your browser.');
    } finally {
      this.mediaBusy.set(false);
    }
  }

  async enableAudioPlayback(): Promise<void> {
    try {
      await this.room().startAudio();
      this.audioBlocked.set(!this.room().canPlaybackAudio);
    } catch {
      this.roomAlert.set('Could not start classroom audio playback.');
    }
  }

  // View modes: Maximize stage, Focus mode, Fullscreen
  toggleMaximizeStage(): void {
    const next = !this.maximizeStage();
    this.maximizeStage.set(next);
    if (!next && this.focusMode()) {
      this.focusMode.set(false);
    }
  }

  toggleFocusMode(): void {
    const next = !this.focusMode();
    this.focusMode.set(next);
    if (next) {
      this.sidebarOpen.set(false);
    } else {
      this.sidebarOpen.set(true);
    }
  }

  async toggleFullscreen(): Promise<void> {
    if (!this.fullscreenSupported()) {
      this.roomAlert.set('Fullscreen mode is not supported in this browser environment.');
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = this.meetingShellRef()?.nativeElement ?? this.hostRef.nativeElement;
        await target.requestFullscreen();
      }
    } catch {
      this.roomAlert.set('Fullscreen request was blocked by the browser.');
    }
  }

  togglePin(identity: string): void {
    this.pinnedIdentity.set(this.pinnedIdentity() === identity ? null : identity);
  }

  returnToAutoLayout(): void {
    this.pinnedIdentity.set(null);
  }

  toggleSidebar(): void {
    const next = !this.sidebarOpen();
    this.sidebarOpen.set(next);
    if (next && this.focusMode()) {
      this.focusMode.set(false);
    }
  }

  // Reactions
  toggleReactionPicker(event: Event): void {
    event.stopPropagation();
    this.showReactionPicker.set(!this.showReactionPicker());
  }

  async sendReaction(emoji: MeetingReactionEmoji): Promise<void> {
    this.showReactionPicker.set(false);
    const local = this.room().localParticipant;
    const id = `rx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.pushReaction({
      id,
      senderIdentity: local.identity,
      senderName: local.name || 'You',
      emoji,
      createdAtMs: Date.now(),
    });
    await this.publishData({ type: 'reaction', id, emoji });
  }

  // Raise / lower hand
  async toggleRaiseHand(): Promise<void> {
    const next = !this.localHandRaised();
    this.localHandRaised.set(next);
    const localIdentity = this.room().localParticipant.identity;
    this.raisedHandMap.set(localIdentity, next);
    this.refreshParticipantsFromCurrentRoom();
    await this.publishData({ type: 'hand-state', raised: next });
  }

  // Teacher invite to speak
  async inviteToSpeak(participant: MeetingParticipant): Promise<void> {
    if (this.role() !== 'teacher' || participant.isTeacher) return;
    await this.publishData({ type: 'invite-speak', targetIdentity: participant.identity });
    this.roomAlert.set(`Invited ${participant.name} to unmute and speak.`);
  }

  async acceptInviteToSpeak(): Promise<void> {
    this.inviteToSpeakBanner.set(false);
    if (!this.localMicOn() && this.effectiveMicAllowed()) {
      await this.toggleMicrophone();
    }
  }

  dismissInviteToSpeak(): void {
    this.inviteToSpeakBanner.set(false);
  }

  // Chat / Ask a question
  async sendChatMessage(): Promise<void> {
    const text = sanitizeRoomText(this.chatDraft(), MAX_CHAT_LENGTH);
    if (!text) return;

    const local = this.room().localParticipant;
    const now = Date.now();
    const last = this.lastChatBySender.get(local.identity) ?? 0;
    if (now - last < CHAT_RATE_LIMIT_MS) {
      this.roomAlert.set('Please wait a moment before sending another message.');
      return;
    }
    this.lastChatBySender.set(local.identity, now);

    const msg: MeetingChatMessage = {
      id: `chat-${now}-${Math.random().toString(36).slice(2, 6)}`,
      senderIdentity: local.identity,
      senderName: local.name || (this.role() === 'teacher' ? 'Teacher' : 'Student'),
      senderInitials: computeInitials(local.name || (this.role() === 'teacher' ? 'T' : 'S')),
      senderRole: this.role(),
      text,
      sentAtIso: new Date(now).toISOString(),
      isQuestion: this.role() === 'student',
    };

    this.chatDraft.set('');
    this.chatMessages.update((list) => [...list.slice(-199), msg]);
    await this.publishData({
      type: 'chat',
      id: msg.id,
      text: msg.text,
      sentAtIso: msg.sentAtIso,
      isQuestion: msg.isQuestion,
    });
  }

  // Captions
  toggleCaptions(): void {
    if (!this.captionsSupported()) {
      this.roomAlert.set('Live captions are not supported in this browser.');
      return;
    }
    const next = !this.captionsEnabled();
    this.captionsEnabled.set(next);
    if (next) {
      if (this.localMicOn()) {
        this.startSpeechCaptions();
      } else {
        this.roomAlert.set('Captions enabled. Turn on your microphone to transcribe your speech.');
      }
    } else {
      this.stopSpeechCaptions();
    }
  }

  // Student private notes
  onNotesChange(value: string): void {
    this.privateNotes.set(value);
    const sid = this.sessionId();
    if (!sid || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(`ur_guru_live_notes_${sid}`, value);
      this.notesSavedLabel.set(`Saved locally at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    } catch {
      this.notesSavedLabel.set('Local storage unavailable.');
    }
  }

  // Teacher Polls
  addPollOptionDraft(): void {
    if (this.pollOptionsDraft().length >= 4) return;
    this.pollOptionsDraft.update((opts) => [...opts, '']);
  }

  updatePollOptionDraft(index: number, value: string): void {
    this.pollOptionsDraft.update((opts) => opts.map((o, i) => (i === index ? value : o)));
  }

  async launchPoll(): Promise<void> {
    if (this.role() !== 'teacher') return;
    const question = sanitizeRoomText(this.pollQuestionDraft(), 180);
    const options = this.pollOptionsDraft()
      .map((o) => sanitizeRoomText(o, 80))
      .filter(Boolean);
    if (!question || options.length < 2) {
      this.roomAlert.set('Enter a poll question and at least 2 options.');
      return;
    }

    const poll: MeetingPoll = {
      id: `poll-${Date.now()}`,
      question,
      options: options.map((label, idx) => ({
        id: `opt-${idx + 1}`,
        label,
        voterIdentities: [],
      })),
      status: 'open',
      createdByIdentity: this.room().localParticipant.identity,
      createdAtIso: new Date().toISOString(),
    };

    this.activePoll.set(poll);
    this.pollQuestionDraft.set('');
    this.pollOptionsDraft.set(['', '']);
    await this.publishData({ type: 'poll-state', poll });
  }

  async closePoll(): Promise<void> {
    if (this.role() !== 'teacher') return;
    const current = this.activePoll();
    if (!current) return;
    const closed: MeetingPoll = { ...current, status: 'closed' };
    this.activePoll.set(closed);
    await this.publishData({ type: 'poll-state', poll: closed });
  }

  async clearPoll(): Promise<void> {
    if (this.role() !== 'teacher') return;
    this.activePoll.set(null);
    await this.publishData({ type: 'poll-state', poll: null });
  }

  async voteInPoll(optionId: string): Promise<void> {
    const poll = this.activePoll();
    if (!poll || poll.status !== 'open') return;
    const voter = this.room().localParticipant.identity;
    this.myPollVoteOptionId.set(optionId);
    this.applyPollVote(poll.id, optionId, voter);
    await this.publishData({ type: 'poll-vote', pollId: poll.id, optionId });
  }

  pollTotalVotes(poll: MeetingPoll): number {
    return poll.options.reduce((sum, opt) => sum + opt.voterIdentities.length, 0);
  }

  // Shared Whiteboard
  async toggleWhiteboard(): Promise<void> {
    if (this.role() !== 'teacher') return;
    const next = !this.whiteboardOpen();
    this.whiteboardOpen.set(next);
    await this.publishData({ type: 'whiteboard-visibility', open: next });
  }

  async clearWhiteboard(): Promise<void> {
    if (this.role() !== 'teacher') return;
    this.whiteboardStrokes.set([]);
    this.redrawWhiteboard();
    await this.publishData({ type: 'whiteboard-clear' });
  }

  onWhiteboardPointerDown(event: PointerEvent): void {
    if (this.role() !== 'teacher' || !this.whiteboardOpen()) return;
    const point = this.getCanvasPoint(event);
    if (!point) return;
    this.drawingStroke = {
      id: `wb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      points: [point],
      color: this.whiteboardColor(),
      width: 3,
      authorIdentity: this.room().localParticipant.identity,
    };
  }

  onWhiteboardPointerMove(event: PointerEvent): void {
    if (!this.drawingStroke || this.role() !== 'teacher') return;
    const point = this.getCanvasPoint(event);
    if (!point) return;
    this.drawingStroke.points.push(point);
    this.redrawWhiteboard(this.drawingStroke);
  }

  async onWhiteboardPointerUp(): Promise<void> {
    if (!this.drawingStroke || this.role() !== 'teacher') return;
    const finished = this.drawingStroke;
    this.drawingStroke = null;
    if (finished.points.length < 2) return;
    this.whiteboardStrokes.update((list) => [...list, finished]);
    this.redrawWhiteboard();
    await this.publishData({ type: 'whiteboard-stroke', stroke: finished });
  }

  // Teacher attendance & moderation
  toggleAttendanceDrawer(): void {
    const next = !this.showAttendanceDrawer();
    this.showAttendanceDrawer.set(next);
    if (next) {
      this.refreshAttendance.emit();
    }
  }

  toggleParticipantMenu(event: Event, identity: string): void {
    event.stopPropagation();
    this.openMenuIdentity.set(this.openMenuIdentity() === identity ? null : identity);
  }

  onMuteStudent(p: MeetingParticipant): void {
    this.openMenuIdentity.set(null);
    if (!p.profileId) return;
    this.muteParticipant.emit({ studentId: p.profileId, participantIdentity: p.identity });
  }

  onRemoveStudent(p: MeetingParticipant): void {
    this.openMenuIdentity.set(null);
    if (!p.profileId) return;
    this.removeParticipant.emit({ studentId: p.profileId, participantIdentity: p.identity });
  }

  onToggleStudentScreenShare(p: MeetingParticipant, grant: boolean): void {
    this.openMenuIdentity.set(null);
    if (!p.profileId) return;
    this.grantedScreenShareIds.update((set) => {
      const next = new Set(set);
      if (grant) next.add(p.profileId!);
      else next.delete(p.profileId!);
      return next;
    });
    this.toggleScreenShare.emit({ studentId: p.profileId, canScreenShare: grant });
  }

  isStudentScreenGranted(p: MeetingParticipant): boolean {
    return Boolean(p.profileId && this.grantedScreenShareIds().has(p.profileId));
  }

  // Leave / End Class
  requestLeave(): void {
    this.leaveRoom.emit();
  }

  openEndClassConfirm(): void {
    if (this.role() !== 'teacher') return;
    this.showEndConfirm.set(true);
  }

  cancelEndClass(): void {
    this.showEndConfirm.set(false);
  }

  async confirmEndClass(): Promise<void> {
    if (this.role() !== 'teacher') return;
    this.showEndConfirm.set(false);
    await this.publishData({ type: 'session-ended', endedAtIso: new Date().toISOString() });
    this.endClass.emit();
  }

  // Private helpers
  private mapParticipant(p: Participant, local: Participant): MeetingParticipant {
    const isLocal = p === local;
    const isTeacher = isTeacherIdentity(p.identity);
    const displayName = (p.name && p.name !== 'Teacher' && p.name !== 'Student' ? p.name : '')
      || (isTeacher ? 'Teacher' : 'Student');

    let cameraTrack: Track | null = null;
    let screenTrack: Track | null = null;
    const audioTracks: Track[] = [];

    for (const pub of p.trackPublications.values()) {
      if (!pub.track || pub.isMuted) continue;
      if (pub.source === Track.Source.ScreenShare) {
        screenTrack = pub.track;
      } else if (pub.source === Track.Source.Camera || (pub.track.kind === Track.Kind.Video && !screenTrack)) {
        cameraTrack = pub.track;
      } else if (pub.track.kind === Track.Kind.Audio && !isLocal) {
        audioTracks.push(pub.track);
      }
    }

    return {
      identity: p.identity,
      profileId: parseProfileIdFromIdentity(p.identity),
      name: isLocal ? `${displayName} (You)` : displayName,
      initials: computeInitials(displayName),
      avatarColor: pickAvatarColor(p.identity || displayName),
      isLocal,
      isTeacher,
      isSpeaking: p.isSpeaking,
      micOn: p.isMicrophoneEnabled,
      cameraOn: p.isCameraEnabled && cameraTrack !== null,
      screenOn: p.isScreenShareEnabled && screenTrack !== null,
      handRaised: isLocal ? this.localHandRaised() : Boolean(this.raisedHandMap.get(p.identity)),
      canScreenShare: Boolean(p.permissions?.canPublishSources?.some((s) => String(s).toLowerCase().includes('screen'))),
      cameraTrack,
      screenTrack,
      audioTracks,
    };
  }

  private refreshParticipantsFromCurrentRoom(): void {
    const room = this.room();
    const list = [room.localParticipant, ...room.remoteParticipants.values()].map((p) =>
      this.mapParticipant(p, room.localParticipant),
    );
    this.participants.set(list);
  }

  private async publishData(packet: LiveRoomDataPacket): Promise<void> {
    try {
      const data = this.encoder.encode(JSON.stringify(packet));
      await this.room().localParticipant.publishData(data, {
        reliable: true,
        topic: LIVE_CLASSROOM_DATA_TOPIC,
      });
    } catch {
      // Ignore transient data-publish errors when disconnecting
    }
  }

  private handleIncomingData(payload: Uint8Array, sender?: RemoteParticipant): void {
    if (!sender) return;
    let parsed: LiveRoomDataPacket | null = null;
    try {
      parsed = JSON.parse(this.decoder.decode(payload)) as LiveRoomDataPacket;
    } catch {
      return;
    }
    if (!parsed || typeof parsed !== 'object' || !('type' in parsed)) return;

    const senderIdentity = sender.identity;
    const senderIsTeacher = isTeacherIdentity(senderIdentity);
    const senderName = sender.name || (senderIsTeacher ? 'Teacher' : 'Student');

    switch (parsed.type) {
      case 'chat': {
        const now = Date.now();
        const last = this.lastChatBySender.get(senderIdentity) ?? 0;
        if (now - last < CHAT_RATE_LIMIT_MS) return;
        this.lastChatBySender.set(senderIdentity, now);
        const text = sanitizeRoomText(parsed.text ?? '', MAX_CHAT_LENGTH);
        if (!text) return;
        this.chatMessages.update((list) => [
          ...list.slice(-199),
          {
            id: parsed.id || `chat-${now}`,
            senderIdentity,
            senderName,
            senderInitials: computeInitials(senderName),
            senderRole: senderIsTeacher ? 'teacher' : 'student',
            text,
            sentAtIso: parsed.sentAtIso || new Date(now).toISOString(),
            isQuestion: Boolean(parsed.isQuestion) && !senderIsTeacher,
          },
        ]);
        break;
      }
      case 'reaction': {
        if (!this.reactionChoices.includes(parsed.emoji)) return;
        this.pushReaction({
          id: parsed.id || `rx-${Date.now()}`,
          senderIdentity,
          senderName,
          emoji: parsed.emoji,
          createdAtMs: Date.now(),
        });
        break;
      }
      case 'hand-state': {
        this.raisedHandMap.set(senderIdentity, Boolean(parsed.raised));
        this.refreshParticipantsFromCurrentRoom();
        break;
      }
      case 'invite-speak': {
        if (!senderIsTeacher) return;
        if (parsed.targetIdentity === this.room().localParticipant.identity) {
          this.inviteToSpeakBanner.set(true);
        }
        break;
      }
      case 'poll-state': {
        if (!senderIsTeacher) return;
        this.activePoll.set(parsed.poll);
        if (!parsed.poll) {
          this.myPollVoteOptionId.set(null);
        }
        break;
      }
      case 'poll-vote': {
        const poll = this.activePoll();
        if (!poll || poll.id !== parsed.pollId || poll.status !== 'open') return;
        this.applyPollVote(parsed.pollId, parsed.optionId, senderIdentity);
        break;
      }
      case 'whiteboard-visibility': {
        if (!senderIsTeacher) return;
        this.whiteboardOpen.set(Boolean(parsed.open));
        break;
      }
      case 'whiteboard-stroke': {
        if (!senderIsTeacher || !parsed.stroke) return;
        this.whiteboardStrokes.update((list) => [...list, parsed.stroke]);
        this.redrawWhiteboard();
        break;
      }
      case 'whiteboard-clear': {
        if (!senderIsTeacher) return;
        this.whiteboardStrokes.set([]);
        this.redrawWhiteboard();
        break;
      }
      case 'caption': {
        const text = sanitizeRoomText(parsed.text ?? '', 240);
        if (!text) return;
        this.pushCaptionLine({
          id: parsed.id || `cap-${senderIdentity}`,
          speakerName: senderName,
          text,
          isFinal: Boolean(parsed.isFinal),
          updatedAtMs: Date.now(),
        });
        break;
      }
      case 'session-ended': {
        if (!senderIsTeacher) return;
        this.connectionState.set('ended');
        break;
      }
    }
  }

  private applyPollVote(pollId: string, optionId: string, voterIdentity: string): void {
    this.activePoll.update((poll) => {
      if (!poll || poll.id !== pollId) return poll;
      return {
        ...poll,
        options: poll.options.map((opt) => {
          const withoutVoter = opt.voterIdentities.filter((id) => id !== voterIdentity);
          return opt.id === optionId
            ? { ...opt, voterIdentities: [...withoutVoter, voterIdentity] }
            : { ...opt, voterIdentities: withoutVoter };
        }),
      };
    });
  }

  private pushReaction(reaction: MeetingReaction): void {
    this.floatingReactions.update((list) => [...list.slice(-7), reaction]);
    const timer = setTimeout(() => {
      this.activeTimeouts.delete(timer);
      this.floatingReactions.update((list) => list.filter((r) => r.id !== reaction.id));
    }, 3200);
    this.activeTimeouts.add(timer);
  }

  private pushCaptionLine(line: MeetingCaptionLine): void {
    this.activeCaptions.update((list) => {
      const filtered = list.filter((item) => item.id !== line.id);
      return [...filtered.slice(-2), line];
    });
    if (line.isFinal) {
      const timer = setTimeout(() => {
        this.activeTimeouts.delete(timer);
        this.activeCaptions.update((list) => list.filter((c) => c.id !== line.id));
      }, 4500);
      this.activeTimeouts.add(timer);
    }
  }

  private getCanvasPoint(event: PointerEvent): WhiteboardPoint | null {
    const canvas = this.whiteboardCanvasRef()?.nativeElement;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  }

  private redrawWhiteboard(previewStroke?: WhiteboardStroke): void {
    const canvas = this.whiteboardCanvasRef()?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f8fbff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const strokes = previewStroke ? [...this.whiteboardStrokes(), previewStroke] : this.whiteboardStrokes();
    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      ctx.strokeStyle = stroke.color || '#1e6dff';
      ctx.lineWidth = stroke.width || 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * canvas.width, stroke.points[0].y * canvas.height);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * canvas.width, stroke.points[i].y * canvas.height);
      }
      ctx.stroke();
    }
  }

  private startElapsedTimer(): void {
    if (this.elapsedIntervalId) return;
    this.updateElapsed();
    this.elapsedIntervalId = setInterval(() => this.updateElapsed(), 1000);
  }

  private updateElapsed(): void {
    this.elapsedSeconds.set(Math.max(0, Math.floor((Date.now() - this.joinedAtMs) / 1000)));
  }

  private loadPrivateNotes(sessionId: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const saved = localStorage.getItem(`ur_guru_live_notes_${sessionId}`) ?? '';
      this.privateNotes.set(saved);
    } catch {
      this.privateNotes.set('');
    }
  }

  private detectSpeechRecognition(): (new () => SpeechRecognitionLike) | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }

  private startSpeechCaptions(): void {
    const Ctor = this.detectSpeechRecognition();
    if (!Ctor || this.speechRecognition) return;
    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      rec.onresult = (event) => {
        const result = event.results[event.resultIndex];
        const transcript = sanitizeRoomText(result?.[0]?.transcript ?? '', 240);
        if (!transcript) return;
        const local = this.room().localParticipant;
        const line: MeetingCaptionLine = {
          id: `cap-${local.identity}-${event.resultIndex}`,
          speakerName: local.name || 'You',
          text: transcript,
          isFinal: Boolean(result.isFinal),
          updatedAtMs: Date.now(),
        };
        this.pushCaptionLine(line);
        void this.publishData({
          type: 'caption',
          id: line.id,
          text: line.text,
          isFinal: line.isFinal,
        });
      };
      rec.onerror = () => {
        this.stopSpeechCaptions();
      };
      rec.onend = () => {
        this.speechRecognition = null;
      };
      rec.start();
      this.speechRecognition = rec;
    } catch {
      this.speechRecognition = null;
    }
  }

  private stopSpeechCaptions(): void {
    if (!this.speechRecognition) return;
    try {
      this.speechRecognition.stop();
    } catch {
      /* ignore */
    }
    this.speechRecognition = null;
  }

  private cleanupResources(): void {
    if (this.elapsedIntervalId) {
      clearInterval(this.elapsedIntervalId);
      this.elapsedIntervalId = null;
    }
    for (const timer of this.activeTimeouts) {
      clearTimeout(timer);
    }
    this.activeTimeouts.clear();
    this.stopSpeechCaptions();
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }
}
