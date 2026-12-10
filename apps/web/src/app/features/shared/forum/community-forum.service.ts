import { Injectable, inject } from '@angular/core';
import { ApiClient } from '@ur/api/http/api-client.service';
import { APP_SETTINGS } from '@ur/core/config/app-settings';
import { Observable, throwError } from 'rxjs';

export interface ForumPostDto {
  id: string;
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;
  title: string;
  content: string;
  authorDisplayName: string;
  authorRole: string;
  isTeacherVerified: boolean;
  activeCommentCount: number;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface ForumFilterStreamDto {
  id: string;
  code: string;
  name: string;
}

export interface ForumFilterSubjectDto {
  id: string;
  code: string;
  name: string;
  streamIds: string[];
}

export interface ForumFilterOptionsDto {
  streams: ForumFilterStreamDto[];
  subjects: ForumFilterSubjectDto[];
}

export interface ForumCommentDto {
  id: string;
  forumPostId: string;
  parentCommentId?: string | null;
  content: string;
  authorDisplayName: string;
  authorRole: string;
  isTeacherVerified: boolean;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
  replies?: ForumCommentDto[];
}

export interface CommunityPagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface CreateForumPostDto {
  subjectId: string;
  title: string;
  content: string;
}

export interface CreateForumCommentDto {
  content: string;
  parentCommentId?: string | null;
}

export interface CreateForumReportDto {
  postId?: string | null;
  commentId?: string | null;
  reason: string;
}

export interface ForumReportResponseDto {
  reportId: string;
  status: string;
  message: string;
}

export interface ForumChangedEvent {
  subjectId: string;
  postId: string;
  commentId?: string | null;
  change: 'PostCreated' | 'CommentCreated' | 'ContentModerated' | string;
}

const RECORD_SEPARATOR = '\u001e';

export class CommunityLiveSubscription {
  private ws: WebSocket | null = null;
  private closed = false;
  private currentSubjectId: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private invocationCounter = 1;

  constructor(
    private readonly hubUrl: string,
    private readonly accessToken: string | null,
    private readonly onChanged: (event: ForumChangedEvent) => void,
  ) {}

  watchSubject(subjectId: string): void {
    this.currentSubjectId = subjectId;
    if (this.closed || !subjectId) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendWatch(subjectId);
      return;
    }
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
      this.connect();
    }
  }

  dispose(): void {
    this.closed = true;
    this.currentSubjectId = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        /* ignore */
      }
      this.ws = null;
    }
  }

  private connect(): void {
    if (this.closed || typeof WebSocket === 'undefined') return;
    try {
      const url = new URL(this.hubUrl, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      if (this.accessToken) {
        url.searchParams.set('access_token', this.accessToken);
      }
      const ws = new WebSocket(url.toString());
      this.ws = ws;

      ws.onopen = () => {
        if (this.closed) {
          ws.close();
          return;
        }
        ws.send(JSON.stringify({ protocol: 'json', version: 1 }) + RECORD_SEPARATOR);
      };

      ws.onmessage = (msg) => {
        if (typeof msg.data !== 'string') return;
        const frames = msg.data.split(RECORD_SEPARATOR).filter(Boolean);
        for (const frame of frames) {
          try {
            const payload = JSON.parse(frame) as {
              type?: number;
              target?: string;
              arguments?: unknown[];
              error?: string;
            };
            // Handshake ack ({} or {error})
            if (payload.type === undefined && !payload.error && this.currentSubjectId) {
              this.sendWatch(this.currentSubjectId);
            } else if (payload.type === 1 && payload.target === 'ForumChanged' && payload.arguments?.[0]) {
              this.onChanged(payload.arguments[0] as ForumChangedEvent);
            }
          } catch {
            /* ignore malformed frames */
          }
        }
      };

      ws.onclose = () => {
        if (this.ws === ws) this.ws = null;
        if (!this.closed && this.currentSubjectId) {
          this.scheduleReconnect();
        }
      };

      ws.onerror = () => {
        // Degrade silently to REST; onclose handles reconnect
      };
    } catch {
      // WebSocket unsupported or invalid URL; REST remains fully functional
    }
  }

  private sendWatch(subjectId: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const frame = JSON.stringify({
      type: 1,
      invocationId: String(this.invocationCounter++),
      target: 'WatchSubject',
      arguments: [subjectId],
    });
    this.ws.send(frame + RECORD_SEPARATOR);
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || this.closed) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.closed && this.currentSubjectId) {
        this.connect();
      }
    }, 4000);
  }
}

@Injectable({ providedIn: 'root' })
export class CommunityForumService {
  private readonly api = inject(ApiClient);
  private readonly settings = inject(APP_SETTINGS, { optional: true });

  getFilterOptions(): Observable<ForumFilterOptionsDto> {
    return this.api.get<ForumFilterOptionsDto>('/community/filters');
  }

  listPosts(
    filter: { streamId?: string; subjectId?: string } | string = {},
    page = 1,
    pageSize = 20,
  ): Observable<CommunityPagedResult<ForumPostDto>> {
    const query = new URLSearchParams();
    if (typeof filter === 'string') {
      if (filter.trim()) {
        query.set('subjectId', filter.trim());
      }
    } else {
      if (filter.streamId?.trim()) {
        query.set('streamId', filter.streamId.trim());
      }
      if (filter.subjectId?.trim()) {
        query.set('subjectId', filter.subjectId.trim());
      }
    }
    query.set('page', String(page));
    query.set('pageSize', String(pageSize));
    return this.api.get<CommunityPagedResult<ForumPostDto>>(`/community/posts?${query.toString()}`);
  }

  createPost(payload: CreateForumPostDto): Observable<ForumPostDto> {
    return this.api.post<ForumPostDto>('/community/posts', payload);
  }

  listComments(postId: string, page = 1, pageSize = 50): Observable<CommunityPagedResult<ForumCommentDto>> {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    return this.api.get<CommunityPagedResult<ForumCommentDto>>(`/community/posts/${postId}/comments?${query.toString()}`);
  }

  createComment(postId: string, payload: CreateForumCommentDto): Observable<ForumCommentDto> {
    return this.api.post<ForumCommentDto>(`/community/posts/${postId}/comments`, payload);
  }

  reportContent(payload: CreateForumReportDto): Observable<ForumReportResponseDto> {
    return this.api.post<ForumReportResponseDto>('/community/reports', payload);
  }

  createLiveSubscription(
    accessToken: string | null,
    onChanged: (event: ForumChangedEvent) => void,
  ): CommunityLiveSubscription {
    const apiBase = (this.settings?.apiBaseUrl || '/api/v1').replace(/\/+$/, '');
    return new CommunityLiveSubscription(`${apiBase}/community/live`, accessToken, onChanged);
  }
}
