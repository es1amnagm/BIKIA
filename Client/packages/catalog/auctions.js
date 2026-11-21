export const AUCTION_STATES = ['live', 'ending', 'upcoming', 'ended'];
export const AUCTION_SORTS = ['ending', 'newest', 'price-asc', 'price-desc'];
export const DEFAULT_AUCTION_SORT = 'ending';
export const MIN_STARTING_PRICE = 1000;
export const MIN_INCREMENT = 10;

const ENDING_SOON_MS = 24 * 60 * 60 * 1000;

export function auctionState(auction, now = Date.now()) {
  const start = Date.parse(auction.startAt);
  const end = Date.parse(auction.endAt);
  if (now < start) return 'upcoming';
  if (now >= end) return 'ended';
  return end - now <= ENDING_SOON_MS ? 'ending' : 'live';
}

export function isActive(state) {
  return state === 'live' || state === 'ending';
}

export function nextBid(auction) {
  return Number(auction.currentBid ?? auction.startingPrice) + auction.increment;
}

export function reserveNotMet(auction) {
  return Boolean(auction.reservePrice) && Number(auction.currentBid) < Number(auction.reservePrice);
}

export function parseAuctionFilters(params = {}) {
  const state = typeof params.state === 'string' && AUCTION_STATES.includes(params.state) ? params.state : '';
  const category = typeof params.category === 'string' ? params.category.slice(0, 60) : '';
  const sort = AUCTION_SORTS.includes(params.sort) ? params.sort : DEFAULT_AUCTION_SORT;
  return { state, category, sort };
}

const SORTERS = {
  ending: (a, b) => Date.parse(a.endAt) - Date.parse(b.endAt),
  newest: (a, b) => Date.parse(b.startAt) - Date.parse(a.startAt),
  'price-asc': (a, b) => Number(a.currentBid) - Number(b.currentBid),
  'price-desc': (a, b) => Number(b.currentBid) - Number(a.currentBid),
};

export function filterAuctions(list, filters, now = Date.now()) {
  return list
    .filter((auction) => {
      const state = auctionState(auction, now);
      const stateOk = !filters.state || (filters.state === 'live' ? isActive(state) : state === filters.state);
      const categoryOk = !filters.category || auction.category === filters.category;
      return stateOk && categoryOk;
    })
    .sort(SORTERS[filters.sort] ?? SORTERS[DEFAULT_AUCTION_SORT]);
}

export const auctionCategories = (list) => [...new Set(list.map((auction) => auction.category))].sort();
