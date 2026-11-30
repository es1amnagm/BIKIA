import { loginConfigIssue } from './config';
import { loginAccount } from './account-backend';

export async function verifyCredentials({ email, password }) {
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
