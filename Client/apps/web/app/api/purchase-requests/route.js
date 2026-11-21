import { NextResponse } from 'next/server';
import { createPurchaseRequest, listBuyerRequests } from '@/lib/orders/backend';
import { currentSubject, failure, unauthorized } from '@/lib/orders/api';

export async function GET() {
  const subject = await currentSubject();
  if (!subject) return unauthorized();
  const result = await listBuyerRequests(subject);
  if (!result.ok) return failure(result);
  return NextResponse.json({ data: result.requests });
}

export async function POST(request) {
  const subject = await currentSubject();
  if (!subject) return unauthorized();

  const body = await request.json().catch(() => ({}));
  const listingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
  const quantity = Number(body.quantity);
  if (!listingId || !Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json({ error: 'Please choose a valid quantity.', code: 'invalidState' }, { status: 400 });
  }

  const result = await createPurchaseRequest({
    buyerId: subject,
    listingId,
    quantity,
    noteToSeller: body.noteToSeller,
  });
  if (!result.ok) return failure(result);
  return NextResponse.json({ data: result.request }, { status: 201 });
}
