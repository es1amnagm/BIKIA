export async function signIn(input) {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (response.ok) return { ok: true };
    const payload = await response.json().catch(() => ({}));
    if (response.status === 401)
      return { ok: false, status: 401, error: payload.error ?? 'Incorrect email or password.' };
    if (response.status === 501)
      return { ok: false, status: 501, error: payload.error ?? 'Authentication is not configured.' };
    return { ok: false, status: response.status, error: payload.error ?? 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, network: true, error: 'Network error. Check your connection and try again.' };
  }
}

async function post(url, body) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    if (response.ok) return { ok: true, ...payload };
    return {
      ok: false,
      status: response.status,
      error: payload.error ?? 'Something went wrong. Please try again.',
      fields: payload.fields,
      code: payload.code,
    };
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' };
  }
}
export const registerAccount = (input) => post('/api/auth/register', input);
export const requestPasswordReset = (input) => post('/api/auth/forgot-password', input);
export const resetPassword = (input) => post('/api/auth/reset-password', input);
