import { createHmac } from 'node:crypto';
import { safeEqual } from './safe-equal';

export const SESSION_COOKIE = 'w2v_session';

function secret() {
  const secretValue = process.env.AUTH_SESSION_SECRET;
  if (!secretValue || secretValue.length < 32) throw new Error('AUTH_SESSION_SECRET must be set (>= 32 chars).');
  return secretValue;
}

const sign = (value) => createHmac('sha256', secret()).update(value).digest('base64url');

export function createSessionToken(subject, remember) {
  const expiresAt = Date.now() + (remember ? 30 * 864e5 : 12 * 36e5);
  const payload = Buffer.from(JSON.stringify({ sub: subject, exp: expiresAt })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token) {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  if (!safeEqual(signature, sign(payload))) return null;
  try {
    const { sub, exp, role } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (role === 'guest') return null;
    return typeof exp === 'number' && exp > Date.now() ? { sub } : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(remember) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(remember ? { maxAge: 30 * 86400 } : {}),
  };
}
