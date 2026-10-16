import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE, verifySessionToken } from '@/lib/auth/session';
import { clientIp, rateLimit } from '@/lib/auth/rate-limit';
import { GENERIC_ERROR, tooMany } from '@/lib/auth/http';
import { sessionConfigIssue } from '@/lib/auth/config';

/** Starts an anonymous, browse-only session. It carries no identity and no permissions beyond what is public. */
export async function POST(req: Request) {
  try {
    const rl = rateLimit(`guest:${clientIp(req)}`, 30, 10 * 60_000);
    if (!rl.ok) return tooMany(rl);
    const cfg = sessionConfigIssue();
    if (cfg) return NextResponse.json({ error: cfg.error }, { status: cfg.status });

    // never replace a real signed-in session with a guest one
    const current = verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
    if (current && current.role === 'user') return NextResponse.json({ ok: true, guest: false });

    const res = NextResponse.json({ ok: true, guest: true });
    res.cookies.set(SESSION_COOKIE, createSessionToken(`guest:${randomUUID()}`, false, 'guest'), sessionCookieOptions(false));
    return res;
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
