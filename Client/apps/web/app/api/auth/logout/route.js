import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/server/session';
import { callBackend } from '@/lib/backend/client';
import { REFRESH_COOKIE, clearTokens } from '@/lib/backend/tokens';

export async function POST(req) {
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refresh) await callBackend('/auth/logout', { method: 'POST', headers: { Cookie: `refreshToken=${refresh}` } });
  const res = NextResponse.redirect(new URL('/login', req.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  clearTokens(res);
  return res;
}
