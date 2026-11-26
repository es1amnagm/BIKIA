import { NextResponse } from 'next/server';
import { loginSchema } from '@/lib/auth/auth-schema';
import { verifyCredentials } from '@/lib/auth/server/server-auth';
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth/server/session';
import { sessionConfigIssue } from '@/lib/auth/server/config';
import { applyTokens } from '@/lib/backend/tokens';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });

  const cfg = sessionConfigIssue();
  if (cfg) return NextResponse.json({ error: cfg.error }, { status: cfg.status });

  const r = await verifyCredentials(parsed.data);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });

  const res = NextResponse.json({ ok: true });
  const token = createSessionToken(r.subject, parsed.data.remember);
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(parsed.data.remember));
  if (r.tokens) applyTokens(res, r.tokens, parsed.data.remember);
  return res;
}
