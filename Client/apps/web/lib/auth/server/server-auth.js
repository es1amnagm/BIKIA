import { safeEqual } from './safe-equal';
import { backendDownIssue, loginConfigIssue } from './config';

export async function verifyCredentials({ email, password }) {
  const configIssue = loginConfigIssue();
  if (configIssue) return { ok: false, status: 501, error: configIssue.error };

  const backend = process.env.AUTH_BACKEND_URL;
  if (backend) {
    try {
      const response = await fetch(backend, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        cache: 'no-store',
      });

      if (response.status === 401 || response.status === 403) return { ok: false, status: 401, error: 'Incorrect email or password.' };
      if (!response.ok) return { ok: false, status: 502, error: 'Authentication service unavailable.' };
      const payload = await response.json();
      return { ok: true, subject: payload.subject ?? email };
    } catch {
      return { ok: false, status: 502, error: backendDownIssue('Sign-in').error };
    }
  }

  if (process.env.NODE_ENV !== 'production' && process.env.AUTH_DEV_MOCK === 'true') {
    const mockEmail = process.env.AUTH_DEV_MOCK_EMAIL;
    const mockPassword = process.env.AUTH_DEV_MOCK_PASSWORD;
    await new Promise((resolve) => setTimeout(resolve, 900));
    const mockMatches = safeEqual(email.toLowerCase(), mockEmail.toLowerCase()) && safeEqual(password, mockPassword);
    if (mockEmail && mockPassword && mockMatches) {
      return { ok: true, subject: `dev:${mockEmail}` };
    }
    return { ok: false, status: 401, error: 'Incorrect email or password.' };
  }
  return { ok: false, status: 501, error: loginConfigIssue()?.error ?? 'Sign-in is temporarily unavailable.' };
}