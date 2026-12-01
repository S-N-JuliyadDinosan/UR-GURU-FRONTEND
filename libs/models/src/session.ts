export type PortalRole = 'admin' | 'academic-reviewer' | 'finance-reviewer' | 'operations';
export interface Session { role: PortalRole; accessToken: string; }
