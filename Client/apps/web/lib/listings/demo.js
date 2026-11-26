const CATEGORY_LABELS = {
  metals: 'Metals',
  plastics: 'Plastic',
  paper: 'Paper & Cardboard',
  glass: 'Glass',
  leather: 'Leather',
  wood: 'Wood',
  others: 'Others',
};

const CATEGORY_IMAGES = {
  metals: '/images/home/metal.webp',
  plastics: '/images/home/plastic.webp',
  paper: '/images/home/paper.png',
  glass: '/images/home/glass.jpg',
  leather: '/images/home/leather.jpg',
  wood: '/images/home/wood.jpg',
  others: '',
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

export function buildDemoListing({ id, formData, actorId, now = Date.now() }) {
  const categoryId = text(formData.get('category'));
  const customCategory = text(formData.get('customCategory'));
  const country = text(formData.get('country'));
  const city = text(formData.get('city'));
  const quantityMode = text(formData.get('quantityMode'));
  const image = CATEGORY_IMAGES[categoryId] ?? '';

  return {
    id,
    sellerId: actorId,
    ownerId: actorId,
    sellerCompany: 'Bikia Demo Seller',
    sellerCompanyId: actorId,
    title: text(formData.get('title')),
    category: listingCategoryName(categoryId, customCategory),
    categoryId,
    customCategory,
    description: '',
    specification: text(formData.get('specification')),
    condition: text(formData.get('condition')),
    type: quantityMode,
    quantityMode,
    quantity: Number(formData.get('quantity')),
    minimumOrder: quantityMode === 'dynamic' ? Number(formData.get('minimumOrder')) : null,
    unit: text(formData.get('unit')),
    quantityNotes: text(formData.get('quantityNotes')),
    price: Number(formData.get('price')),
    negotiable: formData.get('negotiable') === 'true',
    shippingIncluded: formData.get('shippingIncluded') === 'true',
    shippingResponsibility: text(formData.get('shippingResponsibility')),
    country,
    city,
    location: [city, country].filter(Boolean).join(', '),
    images: image ? [image] : [],
    image,
    status: 'active',
    createdAt: new Date(now).toISOString(),
    rating: 0,
    ratingCount: 0,
  };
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
