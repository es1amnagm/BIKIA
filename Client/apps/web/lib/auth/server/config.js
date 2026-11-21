const isProd = () => process.env.NODE_ENV === 'production';

function issue(status, what, devHint, prodLog) {
  console.error(`[auth] ${prodLog}`);
  return { status, error: isProd() ? `${what} is temporarily unavailable. Please try again later.` : devHint };
}

export function sessionConfigIssue() {
  const secretValue = process.env.AUTH_SESSION_SECRET;
  if (secretValue && secretValue.length >= 32) return null;
  return issue(
    501, 'Sign-in',
    'Setup needed: AUTH_SESSION_SECRET is missing or shorter than 32 characters. Run "npm run dev" (it creates .env.development.local) or see README.',
    'AUTH_SESSION_SECRET is missing or shorter than 32 characters.');
}

export function loginConfigIssue() {
  const sessionIssue = sessionConfigIssue();
  if (sessionIssue) return sessionIssue;
  if (process.env.AUTH_BACKEND_URL) return null;
  if (!isProd() && process.env.AUTH_DEV_MOCK === 'true') return null;
  if (isProd() && process.env.AUTH_DEV_MOCK === 'true') console.error('[auth] AUTH_DEV_MOCK is ignored in production. Set AUTH_BACKEND_URL.');
  return issue(
    501, 'Sign-in',
    'Setup needed: set AUTH_BACKEND_URL, or run "npm run dev" for the local dev backend (see README).',
    'Neither AUTH_BACKEND_URL nor (in development) AUTH_DEV_MOCK=true is set, so no credential source exists.');
}

export function endpointConfigIssue(what, env) {
  return issue(
    501, what,
    `${what} isn't set up: ${env} is missing. Run "npm run dev" for the local dev backend (see README).`,
    `${what} requested but ${env} is not set.`);
}

export function backendDownIssue(what) {
  return issue(
    502, what,
    `${what} can't reach the auth backend. Start it with "npm run dev" (see README).`,
    `${what}: the auth backend did not respond (check the AUTH_*_URL settings).`);
}
