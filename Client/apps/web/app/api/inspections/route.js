import { NextResponse } from 'next/server';
import { currentSubject, unauthorized } from '@/lib/inspections/api';
import { backendConfigIssue } from '@/lib/auth/server/config';
import { backendMessage } from '@/lib/backend/client';
import { callAuthed, withRefreshed } from '@/lib/backend/tokens';

const fail = (status, error, refreshed) => withRefreshed(NextResponse.json({ error }, { status }), refreshed);

function invalidAction() {
  return NextResponse.json({ error: 'Choose a valid inspection action.', code: 'invalidData' }, { status: 400 });
}

export async function POST(request) {
  const subject = await currentSubject();
  if (!subject) return unauthorized();

  const payload = await request.json().catch(() => ({}));
  let path = '/inspections';
  let json = {};
  if (payload.action === 'request') {
    json = { listingId: payload.listingId, auctionId: payload.auctionId, actorId: subject };
  } else if (payload.action === 'complete') {
    const inspectionId = typeof payload.inspectionId === 'string' ? payload.inspectionId.trim() : '';
    if (!inspectionId) return invalidAction();
    path = `/inspections/${encodeURIComponent(inspectionId)}/complete`;
    json = { actorId: subject };
  } else {
    return invalidAction();
  }

  if (backendConfigIssue('Inspections')) return fail(501, 'Inspections are unavailable right now.');

  const { unauthenticated, result, refreshed } = await callAuthed(request, path, {
    method: 'POST',
    json,
    timeout: 120_000,
  });
  if (unauthenticated) return fail(401, 'Sign in required.', refreshed);
  if (!result) return fail(502, 'Inspections are unavailable right now.', refreshed);
  if (result.status >= 200 && result.status < 300) {
    const response = NextResponse.json({ data: result.data?.data ?? result.data }, { status: result.status });
    return withRefreshed(response, refreshed);
  }

  const status = [400, 401, 403, 404, 409, 422].includes(result.status) ? result.status : 502;
  const message = backendMessage(result.data, 'The inspection could not be saved.');
  return fail(status, message, refreshed);
}
