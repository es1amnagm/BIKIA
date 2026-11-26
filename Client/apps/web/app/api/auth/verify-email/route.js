import { NextResponse } from 'next/server';
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth/server/session';
import { sessionConfigIssue } from '@/lib/auth/server/config';
import { callBackend } from '@/lib/backend/client';
import { applyTokens } from '@/lib/backend/tokens';
import { isDemoMode } from '@/lib/demo/mode';

export async function GET(req) {
  const token = new URL(req.url).searchParams.get('token');
  const toLogin = () => NextResponse.redirect(new URL('/login', req.url), 303);
  if (!token || sessionConfigIssue()) return toLogin();
  if (isDemoMode()) return toLogin();

  const verified = await callBackend('/auth/verify-email', { query: { token } });
  const { accessToken, refreshToken } = verified?.data ?? {};
  if (verified?.status !== 200 || !accessToken) return toLogin();

  const me = await callBackend('/auth/me', { headers: { Authorization: `Bearer ${accessToken}` } });
  const userId = me?.data?.data?.user?.id;
  if (me?.status !== 200 || !userId) return toLogin();

  const res = NextResponse.redirect(new URL('/dashboard', req.url), 303);
  res.cookies.set(SESSION_COOKIE, createSessionToken(String(userId), false), sessionCookieOptions(false));
  applyTokens(res, { accessToken, refreshToken }, false);
  return res;
}
