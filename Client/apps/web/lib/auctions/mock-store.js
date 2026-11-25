import { getAuctions } from './mock';

const STORE_KEY = '__bikiaAuctionsMockStore';

function state() {
  globalThis[STORE_KEY] ??= { auctions: new Map() };
  return globalThis[STORE_KEY];
}

function seed() {
  const store = state();
  if (store.auctions.size > 0) return;
  for (const auction of getAuctions()) {
    store.auctions.set(auction.id, auction);
  }
}

export function allAuctions() {
  seed();
  return [...state().auctions.values()];
}

export function findAuction(id) {
  seed();
  return state().auctions.get(id) ?? null;
}

export function updateAuction(id, patch) {
  const current = findAuction(id);
  if (!current) return null;
  const next = { ...current, ...patch };
  state().auctions.set(id, next);
  return next;
}
