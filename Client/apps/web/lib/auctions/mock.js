import { calculateAuctionDeposit } from '@bikia/catalog/auctions';

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;
const MAX_PARTICIPANTS = 6;

const companies = [
  { companyId: 'nile-metals', company: 'Nile Metals' },
  { companyId: 'green-cycle', company: 'Green Cycle Egypt' },
  { companyId: 'atlas-recycling', company: 'Atlas Recycling' },
  { companyId: 'cairo-materials', company: 'Cairo Materials' },
  { companyId: 'eco-industry', company: 'Eco Industry' },
  { companyId: 'delta-scrap', company: 'Delta Scrap' },
  { companyId: 'masr-resources', company: 'Masr Resources' },
];

const at = (now, hours) => new Date(now + hours * HOUR).toISOString();
const DEMO_CREATOR_ID = process.env.DEV_SEED_EMAIL ? `dev:${process.env.DEV_SEED_EMAIL}` : 'demo-seller';

export const AUCTION_PRODUCTS = [
  {
    id: 'p-copper',
    title: 'Copper wire scrap — stripped, bright',
    category: 'Metals',
    condition: 'used',
    quantity: '2.5',
    unit: 'ton',
    location: 'Cairo',
    image: '/images/home/metal.webp',
    description: 'Clean, stripped copper wire sorted by grade and packed in ready-to-collect bales.',
    quantityNotes: 'The full 2.5 ton lot is collected from the seller warehouse in Cairo.',
  },
  {
    id: 'p-pet',
    title: 'PET bottle bales — clear',
    category: 'Plastic',
    condition: 'scrap',
    quantity: '12',
    unit: 'ton',
    location: 'Alexandria',
    image: '/images/home/plastic.webp',
    description: 'Clear PET bottle bales with low contamination, sorted for industrial recycling.',
    quantityNotes: 'All 12 tons are sold as one lot, with loading arranged by the buyer.',
  },
  {
    id: 'p-kraft',
    title: 'Kraft cardboard — baled',
    category: 'Paper & Cardboard',
    condition: 'scrap',
    quantity: '18',
    unit: 'ton',
    location: 'Giza',
    image: '/images/home/paper.png',
    description: 'Dry kraft cardboard compressed into uniform bales and kept under cover.',
    quantityNotes: 'The complete 18 ton lot must be collected in one pickup.',
  },
  {
    id: 'p-aluminium',
    title: 'Aluminium extrusion offcuts',
    category: 'Metals',
    condition: 'new',
    quantity: '1.8',
    unit: 'ton',
    location: '10th of Ramadan',
    image: '/images/home/metal.png',
    description: 'Clean aluminium extrusion offcuts from a production line, free of heavy attachments.',
    quantityNotes: 'Sold as one 1.8 ton lot. Collection is available from the industrial facility.',
  },
  {
    id: 'p-hdpe',
    title: 'HDPE regrind — washed',
    category: 'Plastic',
    condition: 'used',
    quantity: '6',
    unit: 'ton',
    location: 'Sadat City',
    image: '/images/home/plastic.webp',
    description: 'Washed HDPE regrind with consistent particle size and controlled moisture.',
    quantityNotes: 'The full 6 ton quantity is packed in sealed bags for collection.',
  },
  {
    id: 'p-oak',
    title: 'Oak offcuts — kiln dried',
    category: 'Wood',
    condition: 'new',
    quantity: '3',
    unit: 'ton',
    location: 'Damietta',
    image: '/images/home/wood.jpg',
    description: 'Kiln-dried oak offcuts suitable for furniture production and material recovery.',
    quantityNotes: 'All 3 tons are offered as a single lot from the workshop.',
  },
  {
    id: 'p-leather',
    title: 'Genuine leather offcuts',
    category: 'Leather',
    condition: 'scrap',
    quantity: '700',
    unit: 'kg',
    location: 'Cairo',
    image: '/images/home/leather.jpg',
    description: 'Mixed genuine leather offcuts sorted by colour and material thickness.',
    quantityNotes: 'The complete 700 kg lot is packed in collection sacks.',
  },
  {
    id: 'p-cullet',
    title: 'Clear glass cullet',
    category: 'Glass',
    condition: 'scrap',
    quantity: '9',
    unit: 'ton',
    location: 'Alexandria',
    image: '/images/home/glass.jpg',
    description: 'Sorted clear glass cullet screened for contaminants and ready for remelting.',
    quantityNotes: 'The complete 9 ton lot is loaded from the processing facility.',
  },
];

function buildParticipants(auction, now) {
  const hasStarted = Date.parse(auction.startAt) <= now;
  const hasBids = Number(auction.bids) > 0;
  const count = hasBids
    ? Math.min(Number(auction.bids), MAX_PARTICIPANTS)
    : hasStarted
      ? Math.min(2, companies.length)
      : 0;
  const latestBidTime = Math.min(now, Date.parse(auction.endAt));
  const baseBidCount = hasBids ? Math.floor(Number(auction.bids) / count) : 0;
  const extraBidCount = hasBids ? Number(auction.bids) % count : 0;
  const companyOffset = auction.title.length % companies.length;

  return companies.slice(0, count).map((participant, index) => {
    const rotatedIndex = (index + companyOffset) % companies.length;
    const company = companies[rotatedIndex];
    const amount = hasBids
      ? index === 0
        ? Number(auction.currentBid)
        : Math.max(Number(auction.startingPrice), Number(auction.currentBid) - Number(auction.increment) * index * 2)
      : null;
    const placedAt = hasBids ? new Date(latestBidTime - (index + 1) * 35 * MINUTE).toISOString() : null;
    return {
      ...company,
      amount,
      bids: baseBidCount + (index < extraBidCount ? 1 : 0),
      placedAt,
      deposit: {
        amount: calculateAuctionDeposit(auction),
        status: 'held',
        paidAt: placedAt ?? (hasStarted ? new Date(now).toISOString() : null),
        forfeitedAt: null,
      },
    };
  });
}

function buildPaidSettlement(auction, participants, now) {
  const winner = participants[0];
  const secondBidder = participants[1];
  if (!winner) return null;

  return {
    status: 'paid',
    winnerId: winner.companyId,
    winnerAmount: winner.amount,
    paymentDeadline: new Date(Date.parse(auction.endAt) + 24 * HOUR).toISOString(),
    winnerPaidAt: new Date(now).toISOString(),
    secondBidderId: secondBidder?.companyId ?? null,
    secondBidAmount: secondBidder?.amount ?? null,
    offerCreatedAt: null,
    offerDeadline: null,
    offerAcceptedAt: null,
    soldAmount: winner.amount,
    soldToId: winner.companyId,
    newDepositCharged: false,
    closedAt: null,
  };
}

function build(product, extra, now) {
  const { settlementStatus, ...auctionExtra } = extra;
  const auction = {
    ...product,
    id: `auc-${product.id}`,
    type: 'ascending-open',
    saleMode: 'whole-lot',
    sellerCompanyId: 'delta-recyclers',
    sellerCompany: 'Delta Recyclers',
    creatorId: DEMO_CREATOR_ID,
    ...auctionExtra,
    scheduledEndAt: auctionExtra.endAt,
    extensions: [],
  };
  const participants = buildParticipants(auction, now);
  const settlement = settlementStatus === 'paid' ? buildPaidSettlement(auction, participants, now) : null;
  return { ...auction, participants, settlement };
}

export function getAuctions(now = Date.now()) {
  const [copper, pet, kraft, aluminium, hdpe, oak, leather, cullet] = AUCTION_PRODUCTS;
  return [
    build(
      copper,
      {
        startingPrice: 180000,
        currentBid: 205000,
        bids: 14,
        increment: 5000,
        reservePrice: 220000,
        startAt: at(now, -26),
        endAt: at(now, 5),
      },
      now,
    ),
    build(
      pet,
      {
        startingPrice: 24000,
        currentBid: 31500,
        bids: 21,
        increment: 500,
        reservePrice: 30000,
        startAt: at(now, -10),
        endAt: at(now, 18),
      },
      now,
    ),
    build(
      kraft,
      {
        startingPrice: 9000,
        currentBid: 11200,
        bids: 8,
        increment: 200,
        startAt: at(now, -2),
        endAt: at(now, 70),
      },
      now,
    ),
    build(
      aluminium,
      {
        startingPrice: 120000,
        currentBid: 120000,
        bids: 0,
        increment: 2500,
        startAt: at(now, -1),
        endAt: at(now, 46),
      },
      now,
    ),
    build(
      hdpe,
      {
        startingPrice: 42000,
        currentBid: 47500,
        bids: 6,
        increment: 500,
        reservePrice: 50000,
        startAt: at(now, -4),
        endAt: at(now, 12),
      },
      now,
    ),
    build(
      oak,
      {
        startingPrice: 15000,
        currentBid: 15000,
        bids: 0,
        increment: 250,
        startAt: at(now, 6),
        endAt: at(now, 78),
      },
      now,
    ),
    build(
      leather,
      {
        startingPrice: 5000,
        currentBid: 5000,
        bids: 0,
        increment: 100,
        startAt: at(now, 30),
        endAt: at(now, 120),
      },
      now,
    ),
    build(
      cullet,
      {
        startingPrice: 7500,
        currentBid: 8600,
        bids: 5,
        increment: 200,
        reservePrice: 8000,
        startAt: at(now, -90),
        endAt: at(now, -6),
      },
      now,
    ),
    build(
      oak,
      {
        id: 'auc-p-oak-unsold',
        startingPrice: 15000,
        currentBid: 15000,
        bids: 0,
        increment: 250,
        startAt: at(now, -120),
        endAt: at(now, -24),
      },
      now,
    ),
    build(
      pet,
      {
        id: 'auc-p-pet-2',
        startingPrice: 30000,
        currentBid: 36000,
        bids: 11,
        increment: 500,
        startAt: at(now, -140),
        endAt: at(now, -30),
        settlementStatus: 'paid',
      },
      now,
    ),
  ];
}

export function getAuctionProducts() {
  return AUCTION_PRODUCTS;
}

export function getAuctionCategories() {
  return [...new Set(AUCTION_PRODUCTS.map((product) => product.category))].sort();
}
