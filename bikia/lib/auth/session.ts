import { createHmac } from 'node:crypto';
import { safeEqual } from './safe-equal';

export const SESSION_COOKIE = 'w2v_session';

/** 'guest' sessions are anonymous, browse-only. Tokens issued before roles existed have no role and are 'user'. */
export type SessionRole = 'user' | 'guest';
export type Session = { sub: string; role: SessionRole };

function secret(): string {
  const s = process.env.AUTH_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SESSION_SECRET must be set (>= 32 chars).');
  return s;
}
const sign = (p: string) => createHmac('sha256', secret()).update(p).digest('base64url');

/** signed, expiring session token */
export function createSessionToken(subject: string, remember: boolean, role: SessionRole = 'user'): string {
  const exp = Date.now() + (remember ? 30 * 864e5 : 12 * 36e5);
  // role is only written for guests, so tokens for real users stay byte-compatible with the previous format
  const payload = Buffer.from(JSON.stringify(role === 'guest' ? { sub: subject, exp, role } : { sub: subject, exp })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token?: string): Session | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  if (!safeEqual(sig, sign(payload))) return null;
  try {
    const { sub, exp, role } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof exp === 'number' && exp > Date.now() ? { sub, role: role === 'guest' ? 'guest' : 'user' } : null;
  } catch { return null; }
}

/** cookie attributes shared by every route that starts a session (same as the login route) */
export function sessionCookieOptions(remember: boolean) {
  return {
    httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/',
    ...(remember ? { maxAge: 30 * 86400 } : {}),
  };
}
