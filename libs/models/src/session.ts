export type PortalRole = 'student' | 'teacher' | 'admin' | 'hr' | 'academic-reviewer' | 'finance-reviewer' | 'operations';

export interface UserMe {
  userId?: string;
  email?: string;
  fullName?: string;
  roles?: string[];
  grade?: number;
  medium?: 'Tamil' | 'Sinhala' | 'English' | string;
  streamId?: string;
  streamName?: string;
  subjectIds?: string[];
  school?: string;
  district?: string;
}

export interface Session {
  role: PortalRole;
  accessToken: string;
  refreshToken?: string;
  expiresAtUtc?: string;
  user?: UserMe;
  identity?: { id: string; email: string };
  /** Absolute milliseconds supplied by an approved backend mapping. */
  expiresAt?: number;
}
