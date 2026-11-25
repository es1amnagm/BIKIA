import {
  acceptSecondBidderOffer,
  advanceAuctionSettlement,
  payAuctionDeposit,
  payAuctionWinner,
  placeAuctionBid,
  publicAuction,
} from '@bikia/catalog/auctions';
import { readDemoRecord, readDemoRecords } from '@/lib/demo/server';
import { allAuctions, findAuction, updateAuction } from './mock-store';

const fail = (status, code) => ({ ok: false, status, code });

function actorName(actorId) {
  const subject = actorId.startsWith('dev:') ? actorId.slice(4) : actorId;
  return subject.split('@')[0];
}

function refreshAuction(auction, now) {
  return advanceAuctionSettlement(auction, now);
}

function currentAuction(auction, now) {
  if (!auction) return null;
  return refreshAuction(auction, now);
}

async function applySellerPatch(auction) {
  if (!auction) return null;
  const patch = await readDemoRecord('auction-patch', auction.id);
  return patch ? { ...auction, ...patch } : auction;
}

export async function listAuctions(now = Date.now()) {
  const combined = new Map(allAuctions().map((auction) => [auction.id, auction]));
  const demoAuctions = await readDemoRecords('auction');
  for (const auction of demoAuctions) combined.set(auction.id, auction);

  const patches = await readDemoRecords('auction-patch');
  for (const patch of patches) {
    const auction = combined.get(patch.id);
    if (auction) combined.set(patch.id, { ...auction, ...patch });
  }

  return [...combined.values()]
    .map((auction) => refreshAuction(auction, now))
    .map(publicAuction);
}

export async function getAuction(id, now = Date.now()) {
  const stored = findAuction(id) ?? await readDemoRecord('auction', id);
  return currentAuction(await applySellerPatch(stored), now);
}

export function payDeposit({ id, actorId, now = Date.now() }) {
  const auction = currentAuction(findAuction(id), now);
  if (!auction) return fail(404, 'notFound');

  const result = payAuctionDeposit(auction, { actorId, actorName: actorName(actorId), now });
  if (!result.ok) return fail(409, result.code);
  const updated = updateAuction(id, result.auction);
  return { ok: true, data: publicAuction(updated) };
}

export function bid({ id, actorId, amount, now = Date.now() }) {
  const auction = currentAuction(findAuction(id), now);
  if (!auction) return fail(404, 'notFound');

  const result = placeAuctionBid(auction, { actorId, actorName: actorName(actorId), amount, now });
  if (!result.ok) return fail(409, result.code);
  const updated = updateAuction(id, result.auction);
  return { ok: true, data: publicAuction(updated), extended: result.extended };
}

export function payWinner({ id, actorId, now = Date.now() }) {
  const auction = currentAuction(findAuction(id), now);
  if (!auction) return fail(404, 'notFound');

  const result = payAuctionWinner(auction, { actorId, now });
  if (!result.ok) return fail(409, result.code);
  const updated = updateAuction(id, result.auction);
  return { ok: true, data: publicAuction(updated) };
}

export function acceptOffer({ id, actorId, now = Date.now() }) {
  const auction = currentAuction(findAuction(id), now);
  if (!auction) return fail(404, 'notFound');

  const result = acceptSecondBidderOffer(auction, { actorId, now });
  if (!result.ok) return fail(409, result.code);
  const updated = updateAuction(id, result.auction);
  return { ok: true, data: publicAuction(updated) };
}
