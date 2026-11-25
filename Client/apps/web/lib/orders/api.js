import { NextResponse } from 'next/server';
import { backendConfigIssue } from '@/lib/auth/server/config';
import { callAuthed, withRefreshed } from '@/lib/backend/tokens';

const MESSAGES = {
  auth: 'Sign in required.',
  notFound: 'That purchase request was not found.',
  invalid: 'The request could not be submitted. Check the details and try again.',
  invalidState: 'This request can no longer be changed.',
  notAllowed: 'You cannot perform this action.',
  unavailableService: 'Purchase requests are unavailable right now.',
};

const CODE_BY_STATUS = { 400: 'invalid', 401: 'auth', 403: 'notAllowed', 404: 'notFound', 409: 'invalidState', 422: 'invalid' };

const reply = (status, code, refreshed) => withRefreshed(
  NextResponse.json({ error: MESSAGES[code] ?? MESSAGES.unavailableService, code }, { status }),
  refreshed,
);

export async function proxyPurchaseRequest(request, path, options) {
  if (backendConfigIssue('Purchase requests')) return reply(501, 'unavailableService');
  const { unauthenticated, result, refreshed } = await callAuthed(request, path, options);
  if (unauthenticated) return reply(401, 'auth');
  if (!result) return reply(502, 'unavailableService', refreshed);
  if (result.status >= 200 && result.status < 300) {
    const done = NextResponse.json({ data: result.data.data ?? result.data }, { status: result.status });
    return withRefreshed(done, refreshed);
  }
  const code = CODE_BY_STATUS[result.status] ?? 'unavailableService';
  return reply(CODE_BY_STATUS[result.status] ? result.status : 502, code, refreshed);
}
