/** Match parsed origin AND path; textual URL prefixes are not an authorization boundary. */
export function apiScope(url: string, base: string): { own: boolean; auth: boolean; logout: boolean } {
  try {
    const origin = globalThis.location?.origin ?? 'http://localhost';
    const target = new URL(url, origin),
      api = new URL(base, origin);
    const path = api.pathname.replace(/\/$/, '');
    const own =
      target.origin === api.origin &&
      !target.username &&
      !target.password &&
      (target.pathname === path || target.pathname.startsWith(path + '/'));
    return {
      own,
      auth: own && target.pathname.startsWith(path + '/auth/'),
      logout: own && target.pathname === path + '/auth/logout',
    };
  } catch {
    return { own: false, auth: false, logout: false };
  }
}
