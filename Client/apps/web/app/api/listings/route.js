import { NextResponse } from 'next/server';
import { backendConfigIssue } from '@/lib/auth/server/config';
import { backendMessage } from '@/lib/backend/client';
import { callAuthed, withRefreshed } from '@/lib/backend/tokens';

const fail = (status, error, refreshed) => withRefreshed(NextResponse.json({ error }, { status }), refreshed);

export async function POST(request) {
  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, 'Invalid request.');
  if (backendConfigIssue('Listings')) return fail(501, 'Listings are unavailable right now.');

  const { unauthenticated, result, refreshed } = await callAuthed(request, '/listings', {
    method: 'POST',
    body: form,
    timeout: 120_000,
  });
  if (unauthenticated) return fail(401, 'Sign in required.');
  if (!result) return fail(502, 'Listings are unavailable right now.', refreshed);
  if (result.status >= 200 && result.status < 300) {
    const created = NextResponse.json({ data: result.data.data ?? result.data }, { status: result.status });
    return withRefreshed(created, refreshed);
  }

  const passthrough = [400, 401, 403, 413, 422].includes(result.status);
  return fail(
    passthrough ? result.status : 502,
    backendMessage(result.data, 'The listing could not be created.'),
    refreshed,
  );
}
