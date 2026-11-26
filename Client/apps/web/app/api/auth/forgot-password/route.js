import { NextResponse } from 'next/server';
import { forgotSchema } from '@/lib/auth/auth-schema';
import { requestPasswordReset } from '@/lib/auth/server/account-backend';
import { clientIp, rateLimit } from '@/lib/auth/server/rate-limit';
import { fieldErrors, GENERIC_ERROR, readJson, tooMany } from '@/lib/auth/server/http';

export async function POST(req) {
  try {
    const ip = rateLimit(`forgot:ip:${clientIp(req)}`, 8, 15 * 60_000);
    if (!ip.ok) return tooMany(ip);

    const parsed = forgotSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Enter a valid email address.', fields: fieldErrors(parsed.error.issues) },
        { status: 400 },
      );
    }
    const em = rateLimit(`forgot:email:${parsed.data.email.toLowerCase()}`, 3, 60 * 60_000);
    if (!em.ok) return NextResponse.json({ ok: true });

    const r = await requestPasswordReset(parsed.data.email);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
