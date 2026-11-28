import { cookies } from 'next/headers';
import { callBackend } from '@/lib/backend/client';
import { ACCESS_COOKIE } from '@/lib/backend/tokens';

function publicInspection(inspection) {
  if (!inspection) return null;
  return {
    id: inspection.id,
    ...(inspection.listingId ? { listingId: inspection.listingId } : {}),
    ...(inspection.auctionId ? { auctionId: inspection.auctionId } : {}),
    fee: inspection.fee,
    status: inspection.status,
    requestedAt: inspection.requestedAt,
    paidAt: inspection.paidAt,
    completedAt: inspection.completedAt,
  };
}

function inspectionFrom(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  if (data && typeof data === 'object') return data.inspection ?? data;
  return null;
}

async function readInspection(query) {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  const result = await callBackend('/inspections', {
    query,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!result || result.status !== 200) return null;
  return publicInspection(inspectionFrom(result.data?.data ?? result.data));
}

export async function getInspection(listingId, viewerId) {
  if (!viewerId) return null;
  return readInspection({ listingId: String(listingId), viewerId: String(viewerId) });
}

export async function getAuctionInspection(auctionId, viewerId) {
  if (!viewerId) return null;
  return readInspection({ auctionId: String(auctionId), viewerId: String(viewerId) });
}

export async function listSellerInspections(sellerId) {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return [];
  const result = await callBackend('/inspections', {
    query: { sellerId: String(sellerId) },
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!result || result.status !== 200) return [];
  const data = result.data?.data ?? result.data;
  const inspections = Array.isArray(data) ? data : (data?.inspections ?? []);
  return inspections.map(publicInspection).filter(Boolean);
}
