import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
describe('portal routes', () => { it('has a login entry and fallback', () => { expect(routes.some(r => r.path === 'login')).toBe(true); expect(routes.at(-1)?.path).toBe('**'); }); });
