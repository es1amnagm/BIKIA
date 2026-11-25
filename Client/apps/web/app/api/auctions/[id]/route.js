import { NextResponse } from 'next/server';
import { acceptOffer, bid, payDeposit, payWinner } from '@/lib/auctions/backend';
import { currentSubject, failure, unauthorized } from '@/lib/auctions/api';

function invalidAction() {
  return NextResponse.json(
    { error: 'Choose a valid auction action.', code: 'invalidState' },
    { status: 400 }
  );
}

export async function POST(request, { params }) {
  const subject = await currentSubject();
  if (!subject) return unauthorized();

  const { id } = await params;
  const payload = await request.json().catch(() => null);
  let result;
  switch (payload?.action) {
    case 'deposit':
      result = payDeposit({ id, actorId: subject });
      break;
    case 'bid':
      result = bid({ id, actorId: subject, amount: payload.amount });
      break;
    case 'pay':
      result = payWinner({ id, actorId: subject });
      break;
    case 'accept-offer':
      result = acceptOffer({ id, actorId: subject });
      break;
    default:
      return invalidAction();
  }

  if (!result.ok) return failure(result);
  return NextResponse.json({ data: result.data, extended: result.extended });
}
