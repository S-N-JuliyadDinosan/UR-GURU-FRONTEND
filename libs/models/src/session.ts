export type PortalRole = 'student' | 'teacher' | 'admin' | 'academic-reviewer' | 'finance-reviewer' | 'operations';
export interface Session { role: PortalRole; accessToken: string; }
