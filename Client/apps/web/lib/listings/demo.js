const CATEGORY_LABELS = {
  metals: 'Metals',
  plastics: 'Plastic',
  paper: 'Paper & Cardboard',
  glass: 'Glass',
  leather: 'Leather',
  wood: 'Wood',
  others: 'Others',
};

const text = (value) => String(value ?? '').trim();
const lower = (value) => text(value).toLocaleLowerCase();

export function listingCategoryName(categoryId, customCategory = '') {
  if (categoryId === 'others' && customCategory) return text(customCategory);
  return CATEGORY_LABELS[categoryId] ?? text(categoryId);
}

export function listingCategoryId(category) {
  const value = lower(category);
  const match = Object.entries(CATEGORY_LABELS).find(([, label]) => lower(label) === value);
  return match?.[0] ?? 'others';
}

export function buildFixedListing(auction, { actorId, now = Date.now() }) {
  const images = auction.image ? [auction.image] : [];
  return {
    id: `listing-${auction.id}`,
    sellerId: actorId,
    ownerId: actorId,
    sellerCompany: auction.sellerCompany,
    title: auction.title,
    category: auction.category,
    categoryId: listingCategoryId(auction.category),
    customCategory: auction.customCategory ?? '',
    description: auction.description ?? '',
    specification: '',
    condition: auction.condition,
    type: 'fixed',
    quantityMode: 'fixed',
    quantity: auction.quantity,
    minimumOrder: null,
    unit: auction.unit,
    quantityNotes: auction.quantityNotes ?? '',
    price: Number(auction.currentBid ?? auction.startingPrice),
    negotiable: false,
    shippingIncluded: false,
    shippingResponsibility: 'buyer',
    country: auction.country ?? '',
    city: auction.city ?? '',
    location: auction.location || [auction.city, auction.country].filter(Boolean).join(', '),
    images,
    image: images[0] ?? '',
    status: 'active',
    createdAt: new Date(now).toISOString(),
    rating: 0,
    ratingCount: 0,
  };
}
