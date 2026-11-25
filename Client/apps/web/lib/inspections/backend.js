import { auctionState } from '@bikia/catalog/auctions';
import {
    completeInspection as completeInspectionState,
    createInspection,
} from '@bikia/catalog/inspections';
import { getAuction } from '@/lib/auctions/backend';
import { getListingById } from '@/lib/listings/backend';
import {
    findInspection,
    findViewerInspection,
    insertInspection,
    updateInspection,
} from './mock-store';

const fail = (status, code) => ({ ok: false, status, code });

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

export function getInspection(listingId, viewerId) {
    return publicInspection(findViewerInspection({ listingId }, viewerId));
}

export function getAuctionInspection(auctionId, viewerId) {
    return publicInspection(findViewerInspection({ auctionId }, viewerId));
}

export async function requestInspection({ listingId, auctionId, actorId, now = Date.now() }) {
    if (!actorId) return fail(401, 'auth');
    if (Boolean(listingId) === Boolean(auctionId)) return fail(400, 'invalidData');

    let target;
    let sellerId;
    if (auctionId) {
        const auction = await getAuction(auctionId).catch(() => null);
        if (!auction) return fail(404, 'notFound');
        if (!['upcoming', 'live'].includes(auctionState(auction))) return fail(409, 'invalidState');
        target = { auctionId: String(auction.id) };
        sellerId = auction.creatorId;
    } else {
        const listing = await getListingById(listingId).catch(() => null);
        if (!listing) return fail(404, 'notFound');
        target = { listingId: String(listing.id) };
        sellerId = listing.sellerId ?? listing.ownerId ?? 'demo-seller';
    }

    const existing = findViewerInspection(target, actorId);
    if (existing) return { ok: true, data: publicInspection(existing) };

    const result = createInspection({
        ...target,
        buyerId: actorId,
        sellerId,
        now,
    });
    if (!result.ok) return fail(400, result.code);

    const stored = insertInspection(result.inspection);
    return { ok: true, data: publicInspection(stored) };
}

export async function completeInspection({ id, actorId, now = Date.now() }) {
    if (!actorId) return fail(401, 'auth');
    const inspection = findInspection(id);
    if (!inspection) return fail(404, 'notFound');

    const result = completeInspectionState(inspection, { actorId, now });
    if (!result.ok) return fail(403, result.code);
    const updated = updateInspection(id, result.inspection);
    return { ok: true, data: publicInspection(updated) };
}
