import {
  DEFAULT_SORT,
  PRICE_MAX,
  PRICE_MIN,
  getFilterOptions as getRemoteFilterOptions,
  getListingById as getRemoteListingById,
  searchListings as searchRemoteListings,
} from '@bikia/catalog/listings';
import { readDemoRecord, readDemoRecords } from '@/lib/demo/server';
import { isDemoMode } from '@/lib/demo/mode';
import { DEMO_LISTINGS } from './seed';

const text = (value) => String(value ?? '').trim();
const lower = (value) => text(value).toLocaleLowerCase();
const priceValue = (listing) => Number(text(listing.price).replaceAll(',', '')) || 0;

async function localListings() {
  const cookieListings = await readDemoRecords('listing');
  if (!isDemoMode()) return cookieListings;

  const seedIds = new Set(DEMO_LISTINGS.map((listing) => String(listing.id)));
  return [...DEMO_LISTINGS, ...cookieListings.filter((listing) => !seedIds.has(String(listing.id)))];
}

function normalizeListing(listing) {
  const images = Array.isArray(listing.images) ? listing.images.filter(Boolean) : [];
  return {
    ...listing,
    href: `/listings/${listing.id}`,
    title: listing.title ?? '',
    category: listing.category ?? '',
    type: listing.type ?? 'fixed',
    location: listing.location ?? [listing.city, listing.country].filter(Boolean).join(', '),
    quantity: listing.quantity ?? '',
    price: Number(listing.price ?? 0).toLocaleString('en-US'),
    unit: listing.unit ?? '',
    images,
    image: images[0] ?? listing.image ?? '',
    rating: Number(listing.rating ?? 0),
    ratingCount: Number(listing.ratingCount ?? 0),
  };
}

function matchesFilters(listing, filters) {
  const query = lower(filters.q);
  const searchable = lower([listing.title, listing.description, listing.category, listing.customCategory].join(' '));
  const categoryOk = !filters.category || listing.categoryId === filters.category;
  const typeOk = !filters.type || listing.type === filters.type;
  const countryOk = !filters.country || lower(listing.country) === lower(filters.country);
  const cityOk = !filters.city || lower(listing.city) === lower(filters.city);
  const conditionOk = !filters.condition || listing.condition === filters.condition;
  const price = priceValue(listing);
  const priceOk = price >= (filters.minPrice ?? PRICE_MIN) && price <= (filters.maxPrice ?? PRICE_MAX);
  const queryOk = !query || searchable.includes(query);
  return categoryOk && typeOk && countryOk && cityOk && conditionOk && priceOk && queryOk;
}

function sortListings(listings, sort) {
  const sorted = [...listings];
  if (sort === 'price-asc') return sorted.sort((first, second) => priceValue(first) - priceValue(second));
  if (sort === 'price-desc') return sorted.sort((first, second) => priceValue(second) - priceValue(first));
  if (sort === DEFAULT_SORT) {
    return sorted.sort((first, second) => Date.parse(second.createdAt ?? '') - Date.parse(first.createdAt ?? ''));
  }
  return sorted;
}

export async function getFilterOptions() {
  const demo = isDemoMode();
  const remote = demo ? { categories: [], conditions: [], priceMax: 0 } : await getRemoteFilterOptions();
  const local = await localListings();
  const categories = [...(remote.categories ?? [])];
  const conditions = [...(remote.conditions ?? [])];

  for (const listing of local) {
    if (!categories.some((category) => category.id === listing.categoryId)) {
      categories.push({ id: listing.categoryId, name: listing.category });
    }
    if (!conditions.includes(listing.condition)) conditions.push(listing.condition);
  }

  const localPriceMax = local.reduce((maximum, listing) => Math.max(maximum, priceValue(listing)), 0);
  return {
    ...remote,
    categories,
    conditions,
    priceMax: Math.max(remote.priceMax ?? 0, localPriceMax),
  };
}

export async function searchListings(filters = {}) {
  const demo = isDemoMode();
  const remote = demo ? [] : await searchRemoteListings(filters);
  const local = (await localListings()).filter((listing) => matchesFilters(listing, filters)).map(normalizeListing);
  const merged = [...local];
  const localIds = new Set(local.map((listing) => String(listing.id)));

  for (const listing of remote) {
    if (!localIds.has(String(listing.id))) merged.push(listing);
  }

  return sortListings(merged, filters.sort ?? DEFAULT_SORT);
}

export async function getListingById(id) {
  const cookieListing = await readDemoRecord('listing', id);
  if (cookieListing) return normalizeListing(cookieListing);
  if (isDemoMode()) {
    const listing = DEMO_LISTINGS.find((candidate) => String(candidate.id) === String(id));
    return listing ? normalizeListing(listing) : null;
  }
  return getRemoteListingById(id);
}
