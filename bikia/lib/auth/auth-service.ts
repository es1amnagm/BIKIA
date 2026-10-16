import type { ForgotInput, LoginInput, RegisterInput, ResetInput } from './auth-schema';

export type AuthResult =
  | { ok: true }
  | { ok: false; error: string };

/** client auth */
export async function signIn(input: LoginInput): Promise<AuthResult> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.status === 401) return { ok: false, error: data.error ?? 'Incorrect email or password.' };
    if (res.status === 501) return { ok: false, error: data.error ?? 'Authentication is not configured.' };
    return { ok: false, error: data.error ?? 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' };
  }
}

/* ---- account creation, password recovery, guest access ---- */
export type ApiResult<T = Record<string, never>> =
  | ({ ok: true } & T)
  | { ok: false; error: string; fields?: Record<string, string>; code?: string; status?: number };

async function post<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string>; code?: string } & Record<string, unknown>;
    if (res.ok) return { ok: true, ...(data as object) } as ApiResult<T>;
    return { ok: false, status: res.status, error: data.error ?? 'Something went wrong. Please try again.', fields: data.fields, code: data.code };
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' };
  }
}

export const registerAccount = (i: RegisterInput) => post<{ next: 'dashboard' | 'verify' }>('/api/auth/register', i);
export const requestPasswordReset = (i: ForgotInput) => post('/api/auth/forgot-password', i);
export const resetPassword = (i: ResetInput) => post('/api/auth/reset-password', i);
export const continueAsGuest = () => post('/api/auth/guest', {});
