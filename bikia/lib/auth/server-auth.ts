import type { LoginInput } from './auth-schema';
import { safeEqual } from './safe-equal';
import { backendDownIssue, loginConfigIssue } from './config';

type Verified =
  | { ok: true; subject: string }
  | { ok: false; status: 401 | 501 | 502; error: string };

/** server credential check */
export async function verifyCredentials({ email, password }: LoginInput): Promise<Verified> {
  const cfg = loginConfigIssue();
  if (cfg) return { ok: false, status: 501, error: cfg.error };
  const backend = process.env.AUTH_BACKEND_URL;
  if (backend) {
    try {
      const r = await fetch(backend, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        cache: 'no-store',
      });
      if (r.status === 401 || r.status === 403) return { ok: false, status: 401, error: 'Incorrect email or password.' };
      if (!r.ok) return { ok: false, status: 502, error: 'Authentication service unavailable.' };
      const data = (await r.json()) as { subject?: string };
      return { ok: true, subject: data.subject ?? email };
    } catch {
      return { ok: false, status: 502, error: backendDownIssue('Sign-in').error };
    }
  }

  if (process.env.NODE_ENV !== 'production' && process.env.AUTH_DEV_MOCK === 'true') {
    // dev-only mock, not security
    const e = process.env.AUTH_DEV_MOCK_EMAIL, p = process.env.AUTH_DEV_MOCK_PASSWORD;
    await new Promise((r) => setTimeout(r, 900)); // let the loading state be visible
    if (e && p && safeEqual(email.toLowerCase(), e.toLowerCase()) && safeEqual(password, p)) return { ok: true, subject: `dev:${e}` };
    return { ok: false, status: 401, error: 'Incorrect email or password.' };
  }
  return { ok: false, status: 501, error: loginConfigIssue()?.error ?? 'Sign-in is temporarily unavailable.' };
}
