import { NextResponse } from 'next/server';
import { backendConfigIssue } from '@/lib/auth/server/config';
import { backendMessage } from '@/lib/backend/client';
import { callAuthed, withRefreshed } from '@/lib/backend/tokens';

const fail = (status, error, refreshed) => withRefreshed(NextResponse.json({ error }, { status }), refreshed);

export async function POST(request) {
  const payload = await request.json().catch(() => null);
  if (!payload) return fail(400, 'Invalid request.');
  if (backendConfigIssue('Auctions')) return fail(501, 'Auctions are unavailable right now.');

  const { unauthenticated, result, refreshed } = await callAuthed(request, '/auctions', {
    method: 'POST',
    json: payload,
    timeout: 120_000,
  });
  if (unauthenticated) return fail(401, 'Sign in required.', refreshed);
  if (!result) return fail(502, 'Auctions are unavailable right now.', refreshed);
  if (result.status >= 200 && result.status < 300) {
    const response = NextResponse.json({ data: result.data?.data ?? result.data }, { status: result.status });
    return withRefreshed(response, refreshed);
  }

  const status = [400, 401, 403, 413, 422].includes(result.status) ? result.status : 502;
  const message = backendMessage(result.data, 'The auction could not be created.');
  return fail(status, message, refreshed);
}
