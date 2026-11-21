import { NextResponse } from 'next/server';
import { rejectPurchaseRequest } from '@/lib/orders/backend';
import { currentSubject, failure, unauthorized } from '@/lib/orders/api';

export async function POST(request, { params }) {
  const subject = await currentSubject();
  if (!subject) return unauthorized();
  const { id } = await params;
  const result = await rejectPurchaseRequest({ id, actorId: subject });
  if (!result.ok) return failure(result);
  return NextResponse.json({ data: result.request });
}
