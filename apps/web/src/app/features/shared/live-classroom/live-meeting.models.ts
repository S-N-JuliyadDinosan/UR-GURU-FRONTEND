import { Track } from 'livekit-client';

export type MeetingRole = 'teacher' | 'student';
export type MeetingReactionEmoji = '👏' | '👍' | '❤️' | '😊';
export type TeacherSidebarTab = 'participants' | 'chat' | 'tools';
export type StudentSidebarTab = 'chat' | 'people' | 'notes';

export const LIVE_CLASSROOM_DATA_TOPIC = 'urguru-classroom-v1';
export const MAX_CHAT_LENGTH = 500;
export const CHAT_RATE_LIMIT_MS = 1200;

export interface MeetingParticipant {
  identity: string;
  profileId: string | null;
  name: string;
  initials: string;
  avatarColor: string;
  isLocal: boolean;
  isTeacher: boolean;
  isSpeaking: boolean;
  micOn: boolean;
  cameraOn: boolean;
  screenOn: boolean;
  handRaised: boolean;
  canScreenShare: boolean;
  cameraTrack: Track | null;
  screenTrack: Track | null;
  audioTracks: Track[];
}

export interface MeetingChatMessage {
  id: string;
  senderIdentity: string;
  senderName: string;
  senderInitials: string;
  senderRole: MeetingRole;
  text: string;
  sentAtIso: string;
  isQuestion: boolean;
}

export interface MeetingReaction {
  id: string;
  senderIdentity: string;
  senderName: string;
  emoji: MeetingReactionEmoji;
  createdAtMs: number;
}

export interface MeetingPollOption {
  id: string;
  label: string;
  voterIdentities: string[];
}

export interface MeetingPoll {
  id: string;
  question: string;
  options: MeetingPollOption[];
  status: 'open' | 'closed';
  createdByIdentity: string;
  createdAtIso: string;
}

export interface WhiteboardPoint {
  x: number;
  y: number;
}

export interface WhiteboardStroke {
  id: string;
  points: WhiteboardPoint[];
  color: string;
  width: number;
  authorIdentity: string;
}

export interface MeetingCaptionLine {
  id: string;
  speakerName: string;
  text: string;
  isFinal: boolean;
  updatedAtMs: number;
}

export interface EnrolledStudentInfo {
  studentId: string;
  displayName: string;
  status: string;
}

export type LiveRoomDataPacket =
  | {
      type: 'chat';
      id: string;
      text: string;
      sentAtIso: string;
      isQuestion: boolean;
    }
  | {
      type: 'reaction';
      id: string;
      emoji: MeetingReactionEmoji;
    }
  | {
      type: 'hand-state';
      raised: boolean;
    }
  | {
      type: 'invite-speak';
      targetIdentity: string;
    }
  | {
      type: 'poll-state';
      poll: MeetingPoll | null;
    }
  | {
      type: 'poll-vote';
      pollId: string;
      optionId: string;
    }
  | {
      type: 'whiteboard-visibility';
      open: boolean;
    }
  | {
      type: 'whiteboard-stroke';
      stroke: WhiteboardStroke;
    }
  | {
      type: 'whiteboard-clear';
    }
  | {
      type: 'caption';
      id: string;
      text: string;
      isFinal: boolean;
    }
  | {
      type: 'session-ended';
      endedAtIso: string;
    };

const AVATAR_COLORS = [
  '#2563eb',
  '#0d9488',
  '#7c3aed',
  '#db2777',
  '#d97706',
  '#059669',
  '#4f46e5',
  '#0284c7',
];

export function parseProfileIdFromIdentity(identity: string): string | null {
  if (!identity) return null;
  const idx = identity.indexOf(':');
  if (idx > 0 && idx < identity.length - 1) {
    return identity.slice(idx + 1);
  }
  return null;
}

export function isTeacherIdentity(identity: string): boolean {
  return identity.toLowerCase().startsWith('teacher:');
}

export function computeInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function sanitizeRoomText(raw: string, maxLength = MAX_CHAT_LENGTH): string {
  // Strip ASCII control chars except spaces/newlines, collapse runs, and bound length.
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function formatElapsedDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
