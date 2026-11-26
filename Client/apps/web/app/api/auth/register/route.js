import { NextResponse } from 'next/server';
import { registerSchema } from '@/lib/auth/auth-schema';
import { registerAccount } from '@/lib/auth/server/account-backend';
import { clientIp, rateLimit } from '@/lib/auth/server/rate-limit';
import { fieldErrors, GENERIC_ERROR, readJson, tooMany } from '@/lib/auth/server/http';
import { sessionConfigIssue } from '@/lib/auth/server/config';

export async function POST(req) {
  try {
    const ip = rateLimit(`register:ip:${clientIp(req)}`, 10, 15 * 60_000);
    if (!ip.ok) return tooMany(ip);

    const parsed = registerSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please check the form and try again.', fields: fieldErrors(parsed.error.issues) },
        { status: 400 },
      );
    }
    const em = rateLimit(`register:email:${parsed.data.email.toLowerCase()}`, 5, 60 * 60_000);
    if (!em.ok) return tooMany(em);

    const cfg = sessionConfigIssue();
    if (cfg) return NextResponse.json({ error: cfg.error }, { status: cfg.status });

    const r = await registerAccount(parsed.data);
    if (!r.ok) {
      const fields = r.fields && Object.keys(r.fields).length ? { fields: r.fields } : {};
      return NextResponse.json({ error: r.error, ...fields }, { status: r.status });
    }
    return NextResponse.json({ ok: true, next: r.kind === 'verify' ? 'verify' : 'login' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
