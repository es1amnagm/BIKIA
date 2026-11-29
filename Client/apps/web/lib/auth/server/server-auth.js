
import { loginConfigIssue } from './config';
import { loginAccount } from './account-backend';

export async function verifyCredentials({ email, password }) {
  const demoMode =
    process.env.NODE_ENV !== 'production' &&
    process.env.DEMO_MODE === 'true';

  if (demoMode) {
    if (
      email.trim().toLowerCase() === 'demo@bikia.com' &&
      password === '12345678'
    ) {
      return {
        ok: true,
        subject: 'demo:demo@bikia.com',
      };
    }

    return {
      ok: false,
      status: 401,
      error: 'Incorrect email or password.',
    };
  }

  const configIssue = loginConfigIssue();

  if (configIssue) {
    return {
      ok: false,
      status: 501,
      error: configIssue.error,
    };
  }

  return loginAccount({ email, password });
}
