import { NextResponse } from 'next/server';
import { completeInspection, requestInspection } from '@/lib/inspections/backend';
import { currentSubject, failure, unauthorized } from '@/lib/inspections/api';

function invalidAction() {
  return NextResponse.json(
    { error: 'Choose a valid inspection action.', code: 'invalidData' },
    { status: 400 }
  );
}

export async function POST(request) {
  const subject = await currentSubject();
  if (!subject) return unauthorized();

  const payload = await request.json().catch(() => ({}));
  let result;
  if (payload.action === 'request') {
    result = await requestInspection({
      listingId: payload.listingId,
      auctionId: payload.auctionId,
      actorId: subject,
    });
  } else if (payload.action === 'complete') {
    const inspectionId = typeof payload.inspectionId === 'string' ? payload.inspectionId.trim() : '';
    if (!inspectionId) return invalidAction();
    result = await completeInspection({ id: inspectionId, actorId: subject });
  } else {
    return invalidAction();
  }

  if (!result.ok) return failure(result);
  return NextResponse.json({ data: result.data });
}
