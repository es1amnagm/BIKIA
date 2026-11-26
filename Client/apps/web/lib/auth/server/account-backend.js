import { backendMessage, callBackend } from '../../backend/client';
import { isDemoMode } from '@/lib/demo/mode';
import { backendConfigIssue, backendDownIssue } from './config';
import {
  confirmDemoPasswordReset,
  loginDemoAccount,
  registerDemoAccount,
  requestDemoPasswordReset,
} from './demo-accounts';

const notConfigured = (what) => {
  const found = backendConfigIssue(what);
  return found ? { ok: false, status: found.status, error: found.error } : null;
};

const unavailable = (what) => ({ ok: false, status: 502, error: backendDownIssue(what).error });
const TOO_MANY = { ok: false, status: 429, error: 'Too many attempts. Please wait a moment and try again.' };
const DOWN = { ok: false, status: 502, error: 'The service is temporarily unavailable. Please try again shortly.' };

const REGISTER_FIELDS = {
  'companyData.name': 'companyName',
  'companyData.email': 'companyEmail',
  'companyData.phone': 'companyPhone',
  'companyData.country': 'country',
  'companyData.city': 'city',
  'companyData.street': 'street',
  'companyData.description': 'description',
  'userData.name': 'firstName',
  'userData.email': 'email',
  'userData.phone': 'phone',
  'userData.password': 'password',
};

function registerFieldErrors(data) {
  const fields = {};
  for (const issue of Array.isArray(data.errors) ? data.errors : []) {
    const field = REGISTER_FIELDS[(issue.path ?? []).join('.')];
    if (field && typeof issue.message === 'string') fields[field] ??= issue.message;
  }
  return fields;
}

export async function loginAccount({ email, password }) {
  if (isDemoMode()) return loginDemoAccount({ email, password });
  const missing = notConfigured('Sign-in');
  if (missing) return missing;
  const response = await callBackend('/auth/login', { method: 'POST', json: { email, password } });
  if (!response) return unavailable('Sign-in');
  if (response.status === 200) {
    const { accessToken, refreshToken, user } = response.data.data ?? {};
    if (!accessToken || !user?.id) return DOWN;
    return { ok: true, subject: String(user.id), tokens: { accessToken, refreshToken } };
  }
  if (response.status === 401) return { ok: false, status: 401, error: 'Incorrect email or password.' };
  if (response.status === 403) {
    return {
      ok: false,
      status: 403,
      error: 'Your account is not active yet. Check your email for the verification link.',
    };
  }
  if (response.status === 400) return { ok: false, status: 400, error: 'Enter a valid email and password.' };
  if (response.status === 429) return TOO_MANY;
  return DOWN;
}

export async function registerAccount(data) {
  if (isDemoMode()) return registerDemoAccount(data);
  const missing = notConfigured('Account creation');
  if (missing) return missing;
  const payload = {
    companyData: {
      name: data.companyName,
      email: data.companyEmail,
      phone: data.companyPhone,
      country: data.country,
      city: data.city,
      street: data.street,
      ...(data.description ? { description: data.description } : {}),
    },
    userData: {
      name: `${data.firstName} ${data.lastName}`.trim(),
      email: data.email,
      phone: data.phone,
      password: data.password,
    },
  };
  const response = await callBackend('/auth/register', { method: 'POST', json: payload });
  if (!response) return unavailable('Account creation');
  if (response.status === 201) return { ok: true, kind: 'verify' };
  if (response.status === 400) {
    const fields = registerFieldErrors(response.data);
    const message = backendMessage(response.data, 'Please check the details you entered and try again.');
    if (/user already exists/i.test(message))
      fields.email ??= 'An account with this email already exists. Try signing in instead.';
    return { ok: false, status: 422, error: message, fields };
  }
  if (response.status === 429) return TOO_MANY;
  return DOWN;
}

export async function requestPasswordReset(email) {
  if (isDemoMode()) return requestDemoPasswordReset(email);
  const missing = notConfigured('Password reset');
  if (missing) return missing;
  const response = await callBackend('/auth/forget-password', { method: 'POST', json: { email } });
  if (!response) return unavailable('Password reset');
  if ((response.status >= 200 && response.status < 300) || response.status === 404 || response.status === 429) {
    return { ok: true };
  }
  return DOWN;
}

export async function confirmPasswordReset(token, password) {
  if (isDemoMode()) return confirmDemoPasswordReset(token, password);
  const missing = notConfigured('Password reset');
  if (missing) return missing;
  const response = await callBackend('/auth/reset-password', {
    method: 'POST',
    query: { token },
    json: { newPassword: password },
  });
  if (!response) return unavailable('Password reset');
  if (response.status === 200) return { ok: true };
  if (response.status === 400) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_TOKEN',
      error: 'This reset link is invalid or has expired. Please request a new one.',
    };
  }
  if (response.status === 429) return TOO_MANY;
  return DOWN;
}
