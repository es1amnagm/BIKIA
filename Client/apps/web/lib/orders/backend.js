import { getListingById } from '@/lib/listings/backend';
import {
  PAYMENT_WINDOW_MS,
  REQUEST_STATUS,
  acceptedDeadline,
  canPay,
  canRespond,
  isOverdue,
  reservedQuantity,
  NOTE_MAX,
} from '@bikia/catalog/orders';
import { allRequests, findRequest, insertRequest, updateRequest } from './mock-store';

const ORDERS_API = process.env.ORDERS_API_URL;

export const ordersBackendMode = ORDERS_API ? 'remote' : 'mock';

const fail = (status, code) => ({ ok: false, status, code });

const text = (value, max) =>
  String(value ?? '')
    .trim()
    .slice(0, max);

const amount = (value) => {
  const number = Number(String(value ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(number) ? number : 0;
};

async function callRemote(path, options = {}) {
  try {
    const response = await fetch(`${ORDERS_API}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return fail(response.status, payload.code ?? 'unavailable');
    return { ok: true, data: payload.data ?? payload };
  } catch {
    return fail(502, 'unavailable');
  }
}

function normalizeRequest(request, now = Date.now()) {
  if (!request) return null;
  const status = isOverdue(request, now) ? REQUEST_STATUS.EXPIRED : request.status;
  return {
    ...request,
    status,
    quantity: Number(request.quantity ?? 0),
    unitPrice: Number(request.unitPrice ?? 0),
    acceptedQuantity: request.acceptedQuantity == null ? null : Number(request.acceptedQuantity),
    acceptedUnitPrice: request.acceptedUnitPrice == null ? null : Number(request.acceptedUnitPrice),
    total: request.total == null ? null : Number(request.total),
    deadline: acceptedDeadline(request),
  };
}

function expireDueRequests(now = Date.now()) {
  for (const request of allRequests()) {
    if (isOverdue(request, now) && request.status !== REQUEST_STATUS.EXPIRED) {
      updateRequest(request.id, { status: REQUEST_STATUS.EXPIRED, expiredAt: new Date(now).toISOString() });
    }
  }
}

async function listingSnapshot(listingId) {
  const listing = await getListingById(listingId).catch(() => null);
  if (!listing) return null;
  const available = amount(listing.quantity);
  const minimumOrder = amount(listing.minimumOrder) || 1;
  return {
    id: String(listing.id),
    title: listing.title ?? '',
    image: listing.images?.[0] ?? '',
    sellerId: listing.sellerId ?? listing.ownerId ?? 'demo-seller',
    unitPrice: amount(listing.price),
    unit: listing.unit ?? '',
    available,
    minimumOrder,
  };
}

function reservedFor(listingId, excludedId) {
  const active = allRequests().filter((request) => request.listingId === listingId && request.id !== excludedId);
  return reservedQuantity(active);
}

export async function listBuyerRequests(buyerId) {
  if (ORDERS_API) {
    const result = await callRemote(`/buyer/${encodeURIComponent(buyerId)}`);
    if (!result.ok) return result;
    return { ok: true, requests: result.data.map((request) => normalizeRequest(request)) };
  }
  expireDueRequests();
  const requests = allRequests()
    .filter((request) => request.buyerId === buyerId)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((request) => normalizeRequest(request));
  return { ok: true, requests };
}

export async function listSellerRequests(sellerId) {
  if (ORDERS_API) {
    const result = await callRemote(`/seller/${encodeURIComponent(sellerId)}`);
    if (!result.ok) return result;
    return { ok: true, requests: result.data.map((request) => normalizeRequest(request)) };
  }
  expireDueRequests();
  const requests = allRequests()
    .filter((request) => String(request.sellerId) === String(sellerId))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .map((request) => normalizeRequest(request));
  return { ok: true, requests };
}

export async function getPurchaseRequest(id) {
  if (ORDERS_API) {
    const result = await callRemote(`/${encodeURIComponent(id)}`);
    if (!result.ok) return result;
    return { ok: true, request: normalizeRequest(result.data) };
  }
  expireDueRequests();
  const request = normalizeRequest(findRequest(id));
  if (!request) return fail(404, 'notFound');
  return { ok: true, request };
}

export async function createPurchaseRequest({ buyerId, listingId, quantity, noteToSeller }) {
  const listing = await listingSnapshot(listingId);
  if (!listing) return fail(404, 'unavailable');
  const requested = amount(quantity);
  if (requested < listing.minimumOrder) return fail(400, 'belowMinimum');
  if (requested > listing.available - reservedFor(listing.id)) return fail(409, 'unavailable');

  if (ORDERS_API) {
    const result = await callRemote('', {
      method: 'POST',
      body: JSON.stringify({ buyerId, listingId, quantity: requested, noteToSeller: text(noteToSeller, NOTE_MAX) }),
    });
    if (!result.ok) return result;
    return { ok: true, request: normalizeRequest(result.data) };
  }

  const stored = insertRequest({
    listingId: listing.id,
    listingTitle: listing.title,
    listingImage: listing.image,
    sellerId: listing.sellerId,
    buyerId,
    quantity: requested,
    unitPrice: listing.unitPrice,
    unit: listing.unit,
    noteToSeller: text(noteToSeller, NOTE_MAX),
    status: REQUEST_STATUS.PENDING,
    createdAt: new Date().toISOString(),
    acceptedAt: null,
    expiresAt: null,
    rejectedAt: null,
    paidAt: null,
    expiredAt: null,
    acceptedQuantity: null,
    acceptedUnitPrice: null,
    total: null,
  });
  return { ok: true, request: normalizeRequest(stored) };
}

export async function acceptPurchaseRequest({ id, actorId }) {
  if (ORDERS_API) {
    const result = await callRemote(`/${encodeURIComponent(id)}/accept`, {
      method: 'POST',
      body: JSON.stringify({ actorId }),
    });
    if (!result.ok) return result;
    return { ok: true, request: normalizeRequest(result.data) };
  }
  expireDueRequests();
  const request = findRequest(id);
  if (!request) return fail(404, 'notFound');
  if (String(request.sellerId) !== String(actorId)) return fail(403, 'notAllowed');
  if (!canRespond(request)) return fail(409, 'invalidState');
  const listing = await listingSnapshot(request.listingId);
  if (!listing) return fail(409, 'unavailable');
  if (request.quantity > listing.available - reservedFor(listing.id, request.id)) return fail(409, 'unavailable');

  const acceptedAt = new Date();
  const updated = updateRequest(id, {
    status: REQUEST_STATUS.ACCEPTED,
    acceptedAt: acceptedAt.toISOString(),
    expiresAt: new Date(acceptedAt.getTime() + PAYMENT_WINDOW_MS).toISOString(),
    acceptedQuantity: request.quantity,
    acceptedUnitPrice: request.unitPrice,
    total: Math.round(request.quantity * request.unitPrice * 100) / 100,
  });
  return { ok: true, request: normalizeRequest(updated) };
}

export async function rejectPurchaseRequest({ id, actorId }) {
  if (ORDERS_API) {
    const result = await callRemote(`/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ actorId }),
    });
    if (!result.ok) return result;
    return { ok: true, request: normalizeRequest(result.data) };
  }
  expireDueRequests();
  const request = findRequest(id);
  if (!request) return fail(404, 'notFound');
  if (String(request.sellerId) !== String(actorId)) return fail(403, 'notAllowed');
  if (!canRespond(request)) return fail(409, 'invalidState');
  const updated = updateRequest(id, { status: REQUEST_STATUS.REJECTED, rejectedAt: new Date().toISOString() });
  return { ok: true, request: normalizeRequest(updated) };
}

export async function payPurchaseRequest({ id, actorId }) {
  if (ORDERS_API) {
    const result = await callRemote(`/${encodeURIComponent(id)}/pay`, {
      method: 'POST',
      body: JSON.stringify({ actorId }),
    });
    if (!result.ok) return result;
    return { ok: true, request: normalizeRequest(result.data) };
  }
  expireDueRequests();
  const request = findRequest(id);
  if (!request) return fail(404, 'notFound');
  if (request.buyerId !== actorId) return fail(403, 'notAllowed');
  if (isOverdue(request)) return fail(409, 'expired');
  if (!canPay(request)) return fail(409, 'invalidState');
  const updated = updateRequest(id, { status: REQUEST_STATUS.PAID, paidAt: new Date().toISOString() });
  return { ok: true, request: normalizeRequest(updated) };
}
