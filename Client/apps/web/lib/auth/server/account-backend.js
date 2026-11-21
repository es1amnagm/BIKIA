import { backendDownIssue, endpointConfigIssue } from './config';

const NOT_CONFIGURED = (what, env) => ({ ok: false, status: 501, error: endpointConfigIssue(what, env).error });
const unavailable = (what) => ({ ok: false, status: 502, error: backendDownIssue(what).error });

async function post(url, body) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    const payload = await response.json().catch(() => ({}));
    return { status: response.status, data: payload && typeof payload === 'object' ? payload : {} };
  } catch {
    return null;
  }
}

const message = (payload, fallback) =>
  typeof payload.error === 'string' && payload.error.length > 0 && payload.error.length <= 200 ? payload.error : fallback;

export async function registerAccount(data) {
  const url = process.env.AUTH_REGISTER_URL;
  if (!url) return NOT_CONFIGURED('Account creation', 'AUTH_REGISTER_URL');

  const { confirmPassword, ...payload } = data;
  const response = await post(url, payload);
  if (!response) return unavailable('Account creation');
  if (response.status === 201) {
    const subject = typeof response.data.subject === 'string' && response.data.subject ? response.data.subject : email;
    return { ok: true, kind: 'created', subject };
  }
  if (response.status === 202) return { ok: true, kind: 'verify' };
  if (response.status === 409) return { ok: false, status: 409, field: 'email', error: 'An account with this email already exists. Try signing in instead.' };
  if (response.status === 400 || response.status === 422) {
    return { ok: false, status: 422, error: message(response.data, 'Please check the details you entered and try again.') };
  }
  if (response.status === 429) return { ok: false, status: 429, error: 'Too many attempts. Please wait a moment and try again.' };
  return { ok: false, status: 502, error: 'The service is temporarily unavailable. Please try again shortly.' };
}

export async function requestPasswordReset(email, resetUrlBase) {
  const url = process.env.AUTH_PASSWORD_RESET_REQUEST_URL;
  if (!url) return NOT_CONFIGURED('Password reset', 'AUTH_PASSWORD_RESET_REQUEST_URL');
  const response = await post(url, { email, resetUrlBase });
  if (!response) return unavailable('Password reset');
  const acceptedStatus = response.status >= 200 && response.status < 300;
  if (acceptedStatus || response.status === 404 || response.status === 429) return { ok: true };
  return { ok: false, status: 502, error: 'The service is temporarily unavailable. Please try again shortly.' };
}

export async function confirmPasswordReset(token, password) {
  const url = process.env.AUTH_PASSWORD_RESET_CONFIRM_URL;
  if (!url) return NOT_CONFIGURED('Password reset', 'AUTH_PASSWORD_RESET_CONFIRM_URL');
  const response = await post(url, { token, password });
  if (!response) return unavailable('Password reset');
  if (response.status === 200 || response.status === 204) return { ok: true };
  if (response.status === 400 || response.status === 404 || response.status === 410) {
    return { ok: false, status: 400, code: 'INVALID_TOKEN', error: 'This reset link is invalid or has expired. Please request a new one.' };
  }
  if (response.status === 422) return { ok: false, status: 422, field: 'password', error: message(response.data, 'That password is not acceptable. Please choose a different one.') };
  if (response.status === 429) return { ok: false, status: 429, error: 'Too many attempts. Please wait a moment and try again.' };
  return { ok: false, status: 502, error: 'The service is temporarily unavailable. Please try again shortly.' };
}
