import { AUCTION_SALE_MODE, AUCTION_TYPE, MIN_INCREMENT, MIN_STARTING_PRICE } from '@bikia/catalog/auctions';
import { buildFixedListing, listingCategoryName } from '@/lib/listings/demo';

const CATEGORY_IMAGES = {
  metals: '/images/home/metal.webp',
  plastics: '/images/home/plastic.webp',
  paper: '/images/home/paper.png',
  glass: '/images/home/glass.jpg',
  leather: '/images/home/leather.jpg',
  wood: '/images/home/wood.jpg',
  others: '',
};

const text = (value, max) =>
  String(value ?? '')
    .trim()
    .slice(0, max);

function actorName(actorId) {
  const subject = actorId.startsWith('dev:') ? actorId.slice(4) : actorId;
  return subject.split('@')[0];
}

function newAuctionId() {
  return `auc-${globalThis.crypto.randomUUID()}`;
}

export function buildDemoAuction(payload, { actorId, now = Date.now() }) {
  const startingPrice = Number(payload.startingPrice);
  const increment = Number(payload.increment);
  const categoryId = text(payload.category, 60);
  const startAt = new Date(payload.startAt).toISOString();
  const endAt = new Date(payload.endAt).toISOString();
  const valid =
    text(payload.title, 120) &&
    categoryId &&
    text(payload.description, 500) &&
    Number.isFinite(startingPrice) &&
    startingPrice >= MIN_STARTING_PRICE &&
    Number.isFinite(increment) &&
    increment >= MIN_INCREMENT &&
    Date.parse(endAt) > Date.parse(startAt);
  if (!valid) throw new Error('Invalid auction details.');

  return {
    id: newAuctionId(),
    type: AUCTION_TYPE,
    saleMode: AUCTION_SALE_MODE,
    creatorId: actorId,
    sellerCompanyId: actorId,
    sellerCompany: actorName(actorId),
    title: text(payload.title, 120),
    category: listingCategoryName(categoryId, text(payload.customCategory, 60)),
    customCategory: categoryId === 'others' ? text(payload.customCategory, 60) : '',
    description: text(payload.description, 500),
    condition: text(payload.condition, 40),
    quantity: Number(payload.quantity),
    unit: text(payload.unit, 20),
    quantityNotes: text(payload.quantityNotes, 500),
    startingPrice,
    increment,
    reservePrice: payload.reservePrice == null ? null : Number(payload.reservePrice),
    currentBid: startingPrice,
    bids: 0,
    startAt,
    endAt,
    scheduledEndAt: endAt,
    country: text(payload.country, 60),
    city: text(payload.city, 60),
    location: [text(payload.city, 60), text(payload.country, 60)].filter(Boolean).join(', '),
    image: CATEGORY_IMAGES[categoryId] ?? '',
    participants: [],
    settlement: null,
    extensions: [],
    createdAt: new Date(now).toISOString(),
  };
}

export function buildRelaunchedAuction(auction, now = Date.now()) {
  const originalStart = Date.parse(auction.startAt);
  const originalEnd = Date.parse(auction.scheduledEndAt ?? auction.endAt);
  const duration = Math.max(60_000, originalEnd - originalStart);
  const startAt = new Date(now).toISOString();
  const endAt = new Date(now + duration).toISOString();
  const relaunched = {
    ...auction,
    id: newAuctionId(),
    currentBid: auction.startingPrice,
    bids: 0,
    startAt,
    endAt,
    scheduledEndAt: endAt,
    participants: [],
    settlement: null,
    extensions: [],
    createdAt: startAt,
  };
  delete relaunched.sellerDecision;
  return relaunched;
}

export function buildConvertedListing(auction, actorId, now = Date.now()) {
  return buildFixedListing(auction, { actorId, now });
}

export function sellerAuctionCopy(auction) {
  const copy = { ...auction };
  delete copy.participants;
  delete copy.settlement;
  delete copy.extensions;
  return copy;
}
