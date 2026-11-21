import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from './session';

export async function getSession() {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}
