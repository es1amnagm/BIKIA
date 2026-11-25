import { randomUUID } from 'node:crypto';

const STORE_KEY = '__bikiaInspectionsMockStore';

function state() {
    globalThis[STORE_KEY] ??= { inspections: new Map() };
    return globalThis[STORE_KEY];
}

export function allInspections() {
    return [...state().inspections.values()];
}

export function findInspection(id) {
    return state().inspections.get(id) ?? null;
}

export function findViewerInspection({ listingId, auctionId }, viewerId) {
    if (!viewerId) return null;
    const targetMatches = (inspection) => auctionId
        ? inspection.auctionId === String(auctionId)
        : inspection.listingId === String(listingId);
    return allInspections().find((inspection) => (
        targetMatches(inspection) && inspection.buyerId === viewerId
    )) ?? null;
}

export function insertInspection(inspection) {
    const stored = { ...inspection, id: randomUUID() };
    state().inspections.set(stored.id, stored);
    return stored;
}

export function updateInspection(id, patch) {
    const current = state().inspections.get(id);
    if (!current) return null;
    const next = { ...current, ...patch };
    state().inspections.set(id, next);
    return next;
}
