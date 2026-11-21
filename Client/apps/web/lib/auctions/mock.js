const HOUR = 60 * 60 * 1000;

const at = (now, hours) => new Date(now + hours * HOUR).toISOString();

export const AUCTION_PRODUCTS = [
  { id: 'p-copper', title: 'Copper wire scrap — stripped, bright', category: 'Metals', condition: 'used', quantity: '2.5', unit: 'ton', location: 'Cairo', image: '/images/home/metal.webp' },
  { id: 'p-pet', title: 'PET bottle bales — clear', category: 'Plastic', condition: 'scrap', quantity: '12', unit: 'ton', location: 'Alexandria', image: '/images/home/plastic.webp' },
  { id: 'p-kraft', title: 'Kraft cardboard — baled', category: 'Paper & Cardboard', condition: 'scrap', quantity: '18', unit: 'ton', location: 'Giza', image: '/images/home/paper.png' },
  { id: 'p-aluminium', title: 'Aluminium extrusion offcuts', category: 'Metals', condition: 'new', quantity: '1.8', unit: 'ton', location: '10th of Ramadan', image: '/images/home/metal.png' },
  { id: 'p-hdpe', title: 'HDPE regrind — washed', category: 'Plastic', condition: 'used', quantity: '6', unit: 'ton', location: 'Sadat City', image: '/images/home/plastic.webp' },
  { id: 'p-oak', title: 'Oak offcuts — kiln dried', category: 'Wood', condition: 'new', quantity: '3', unit: 'ton', location: 'Damietta', image: '/images/home/wood.jpg' },
  { id: 'p-leather', title: 'Genuine leather offcuts', category: 'Leather', condition: 'scrap', quantity: '700', unit: 'kg', location: 'Cairo', image: '/images/home/leather.jpg' },
  { id: 'p-cullet', title: 'Clear glass cullet', category: 'Glass', condition: 'scrap', quantity: '9', unit: 'ton', location: 'Alexandria', image: '/images/home/glass.jpg' },
];

const build = (product, extra) => ({ ...product, id: `auc-${product.id}`, ...extra });

export function getAuctions(now = Date.now()) {
  const [copper, pet, kraft, aluminium, hdpe, oak, leather, cullet] = AUCTION_PRODUCTS;
  return [
    build(copper, {
      startingPrice: 180000, currentBid: 205000, bids: 14, increment: 5000,
      reservePrice: 220000, startAt: at(now, -26), endAt: at(now, 5),
    }),
    build(pet, {
      startingPrice: 24000, currentBid: 31500, bids: 21, increment: 500,
      reservePrice: 30000, startAt: at(now, -10), endAt: at(now, 18),
    }),
    build(kraft, {
      startingPrice: 9000, currentBid: 11200, bids: 8, increment: 200, startAt: at(now, -2), endAt: at(now, 70),
    }),
    build(aluminium, {
      startingPrice: 120000, currentBid: 120000, bids: 0, increment: 2500, startAt: at(now, -1), endAt: at(now, 46),
    }),
    build(hdpe, {
      startingPrice: 42000, currentBid: 47500, bids: 6, increment: 500,
      reservePrice: 50000, startAt: at(now, -4), endAt: at(now, 12),
    }),
    build(oak, {
      startingPrice: 15000, currentBid: 15000, bids: 0, increment: 250, startAt: at(now, 6), endAt: at(now, 78),
    }),
    build(leather, {
      startingPrice: 5000, currentBid: 5000, bids: 0, increment: 100, startAt: at(now, 30), endAt: at(now, 120),
    }),
    build(cullet, {
      startingPrice: 7500, currentBid: 8600, bids: 5, increment: 200,
      reservePrice: 8000, startAt: at(now, -90), endAt: at(now, -6),
    }),
    build(pet, {
      id: 'auc-p-pet-2', startingPrice: 30000, currentBid: 36000, bids: 11, increment: 500,
      startAt: at(now, -140), endAt: at(now, -30),
    }),
  ];
}

export function getAuctionProducts() {
  return AUCTION_PRODUCTS;
}

export function getAuctionCategories() {
  return [...new Set(AUCTION_PRODUCTS.map((product) => product.category))].sort();
}

export async function fetchAuctions(now = Date.now()) {
  await new Promise((resolve) => setTimeout(resolve, 450));
  return getAuctions(now);
}