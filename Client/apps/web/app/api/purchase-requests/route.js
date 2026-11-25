import { NextResponse } from 'next/server';
import { proxyPurchaseRequest } from '@/lib/orders/api';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const listingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
  const quantity = Number(body.quantity);
  if (!listingId || !Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json({ error: 'Please choose a valid quantity.', code: 'invalid' }, { status: 400 });
  }
  return proxyPurchaseRequest(request, '/purchase-requests', {
    method: 'POST',
    json: { listingId, requestedQuantity: quantity },
  });
}
