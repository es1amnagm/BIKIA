import { NextResponse } from 'next/server';
import { currentSubject, unauthorized } from '@/lib/auctions/api';
import { backendConfigIssue } from '@/lib/auth/server/config';
import { backendMessage } from '@/lib/backend/client';
import { callAuthed, withRefreshed } from '@/lib/backend/tokens';

const ACTION_PATHS = {
  deposit: 'deposit',
  bid: 'bid',
  pay: 'pay',
  'accept-offer': 'accept-offer',
  'seller-decision': 'seller-decision',
};

const fail = (status, error, refreshed) => withRefreshed(NextResponse.json({ error }, { status }), refreshed);

function invalidAction() {
  return NextResponse.json({ error: 'Choose a valid auction action.', code: 'invalidState' }, { status: 400 });
}

function actionPayload(payload) {
  if (payload.action === 'bid') return { amount: Number(payload.amount) };
  if (payload.action === 'seller-decision') return { decision: payload.decision };
  return {};
}

export async function POST(request, { params }) {
  const subject = await currentSubject();
  if (!subject) return unauthorized();

  const { id } = await params;
  const payload = await request.json().catch(() => null);
  const path = ACTION_PATHS[payload?.action];
  if (!path) return invalidAction();
  if (backendConfigIssue('Auctions')) return fail(501, 'Auctions are unavailable right now.');

  const { unauthenticated, result, refreshed } = await callAuthed(
    request,
    `/auctions/${encodeURIComponent(id)}/${path}`,
    { method: 'POST', json: actionPayload(payload), timeout: 120_000 },
  );
  if (unauthenticated) return fail(401, 'Sign in required.', refreshed);
  if (!result) return fail(502, 'Auctions are unavailable right now.', refreshed);
  if (result.status >= 200 && result.status < 300) {
    const response = NextResponse.json({ data: result.data?.data ?? result.data });
    return withRefreshed(response, refreshed);
  }

  const status = [400, 401, 403, 409, 422].includes(result.status) ? result.status : 502;
  const message = backendMessage(result.data, 'The auction action could not be completed.');
  return fail(status, message, refreshed);
}
