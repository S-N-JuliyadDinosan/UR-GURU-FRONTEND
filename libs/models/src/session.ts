export type PortalRole =
  'student' | 'teacher' | 'admin' | 'academic-reviewer' | 'finance-reviewer' | 'operations';
export interface Session {
  role: PortalRole;
  accessToken: string;
  identity?: { id: string; email: string };
  /** Absolute milliseconds supplied by an approved backend mapping, never inferred locally. */
  expiresAt?: number;
}
