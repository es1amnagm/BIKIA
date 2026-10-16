import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken, type Session } from './session';

/** Current session (user or guest) from the signed cookie, or null. Server-side only. */
export async function getSession(): Promise<Session | null> {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export const isGuest = (s: Session | null) => s?.role === 'guest';

/**
 * Authorization gate for any API route or server action that touches account data.
 * Guests and anonymous callers are rejected on the server, whatever the UI shows.
 *
 *   const auth = await requireUser();
 *   if (!auth.ok) return auth.response;
 *   // auth.session is a real, signed-in user
 */
export async function requireUser(): Promise<{ ok: true; session: Session } | { ok: false; response: NextResponse }> {
  const session = await getSession();
  if (!session) return { ok: false, response: NextResponse.json({ error: 'Please sign in to continue.', code: 'AUTH_REQUIRED' }, { status: 401 }) };
  if (session.role === 'guest') {
    return { ok: false, response: NextResponse.json({ error: 'Create an account or sign in to do that.', code: 'ACCOUNT_REQUIRED' }, { status: 403 }) };
  }
  return { ok: true, session };
}
