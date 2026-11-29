import { CATEGORIES, CONDITIONS } from '@bikia/catalog/listings';
import { translate } from '@bikia/i18n/dictionaries';

export const STEPS = ['material', 'quantity', 'pricing', 'location', 'review'];
export const STEP_COUNT = STEPS.length;
export const STEP_PERCENT = 100 / STEP_COUNT;

export const LIMITS = {
  titleMin: 3,
  titleMax: 10,
  notesMax: 500,
  imagesMin: 3,
  imagesMax: 10,
  imageBytes: 10 * 1024 * 1024,
  videosMin: 1,
  videosMax: 2,
  videoMin: 5,
  videoMax: 60,
  videoBytes: 100 * 1024 * 1024,
  priceMax: 9_999_999_999.99,
  quantityMax: 99_999_999_999.999,
};

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const MATERIAL_CATEGORIES = CATEGORIES;
export const MATERIAL_CONDITIONS = CONDITIONS;

export const OTHER_CATEGORY = 'others';
export const QUANTITY_MODES = ['fixed', 'dynamic'];
export const SHIPPING_RESPONSIBILITIES = ['buyer', 'seller', 'platform'];

export const UNIT_GROUPS = [
  {
    id: 'weight',
    units: [
      { symbol: 'g', labelKey: 'listings.unit.g' },
      { symbol: 'kg', labelKey: 'listings.unit.kg' },
      { symbol: 'ton', labelKey: 'listings.unit.ton', abbr: 'TON' },
    ],
  },
  {
    id: 'volume',
    units: [
      { symbol: 'L', labelKey: 'listings.unit.L' },
      { symbol: 'm³', labelKey: 'listings.unit.m³' },
    ],
  },
  {
    id: 'length',
    units: [
      { symbol: 'mm', labelKey: 'listings.unit.mm' },
      { symbol: 'cm', labelKey: 'listings.unit.cm' },
      { symbol: 'm', labelKey: 'listings.unit.m' },
    ],
  },
  {
    id: 'area',
    units: [{ symbol: 'm²', labelKey: 'listings.unit.m²' }],
  },
  {
    id: 'count',
    units: [
      { symbol: 'piece', labelKey: 'listings.unit.piece' },
      { symbol: 'unit', labelKey: 'listings.unit.unit' },
      { symbol: 'set', labelKey: 'listings.unit.set' },
      { symbol: 'roll', labelKey: 'listings.unit.roll' },
      { symbol: 'bale', labelKey: 'listings.unit.bale' },
      { symbol: 'box', labelKey: 'listings.unit.box' },
      { symbol: 'container', labelKey: 'listings.unit.container' },
    ],
  },
];

const UNITS = UNIT_GROUPS.flatMap((group) => group.units);
export const UNIT_SYMBOLS = UNITS.map((unit) => unit.symbol);

const isSymbol = (symbol) => /^[A-Za-z]{1,2}[²³]?$/.test(symbol);

export function unitLabel(symbol, lang) {
  const unit = UNITS.find((candidate) => candidate.symbol === symbol);
  if (!unit) return symbol;

  const label = translate(lang, unit.labelKey);
  if (unit.abbr) return `${label} (${unit.abbr})`;
  if (lang === 'ar') return isSymbol(unit.symbol) ? `${label} (${unit.symbol})` : label;
  return label.toLowerCase() === unit.symbol.toLowerCase() ? label : `${label} (${unit.symbol})`;
}

export function unitShort(symbol, lang) {
  const unit = UNITS.find((candidate) => candidate.symbol === symbol);
  if (lang === 'ar' && unit && !isSymbol(unit.symbol)) return translate(lang, unit.labelKey);
  return symbol;
}

export const MATERIAL_SPECS = {};

export const initialForm = () => ({
  title: '',
  category: '',
  customCategory: '',
  specification: '',
  condition: '',
  images: [],
  videos: [],

  quantityMode: '',
  quantity: '',
  minimumOrder: '',
  unit: '',
  quantityNotes: '',

  price: '',
  negotiable: '',
  shippingIncluded: '',

  country: '',
  city: '',
  shippingResponsibility: '',
});

export function cleanNumber(value) {
  const cleaned = String(value ?? '')
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٫،,]/g, '.')
    .replace(/[^\d.]/g, '');
  const [integerPart, ...decimalParts] = cleaned.split('.');
  return decimalParts.length ? `${integerPart}.${decimalParts.join('')}` : integerPart;
}

const asText = (value) => String(value ?? '').trim();
const countWords = (value) => asText(value).split(/\s+/).filter(Boolean).length;
const oneOf = (value, list) => list.includes(value);
const REQUIRED = 'listings.new.err.required';

function number(value, { decimals, max }) {
  const cleaned = asText(value);
  if (!cleaned) return REQUIRED;
  if (!/^\d+(\.\d+)?$/.test(cleaned) || Number(cleaned) <= 0) return 'listings.new.err.number';
  if (Number(cleaned) > max) return 'listings.new.err.tooLarge';
  if ((cleaned.split('.')[1] ?? '').length > decimals) return `listings.new.err.decimals${decimals}`;
  return null;
}

const validators = {
  material(form) {
    const errors = {};
    const title = asText(form.title);
    const words = title.split(/\s+/).filter(Boolean).length;
    if (!title) errors.title = REQUIRED;
    else if (words < LIMITS.titleMin || words > LIMITS.titleMax)
      errors.title = {
        key: 'listings.new.err.title',
        vars: { min: LIMITS.titleMin, max: LIMITS.titleMax },
      };

    if (!oneOf(form.category, MATERIAL_CATEGORIES)) errors.category = REQUIRED;
    else if (form.category === OTHER_CATEGORY) {
      if (!asText(form.customCategory)) errors.customCategory = REQUIRED;
      else if (asText(form.customCategory).length > 60) errors.customCategory = 'listings.new.err.long';
    }
    if (!asText(form.specification)) errors.specification = REQUIRED;
    else if (
      MATERIAL_SPECS[form.category]?.length &&
      !MATERIAL_SPECS[form.category].some((specification) => specification.value === form.specification)
    )
      errors.specification = REQUIRED;

    if (!oneOf(form.condition, MATERIAL_CONDITIONS)) errors.condition = REQUIRED;

    const imageCount = form.images.length;
    if (imageCount < LIMITS.imagesMin)
      errors.images = {
        key: 'listings.new.err.imagesMin',
        vars: { min: LIMITS.imagesMin },
      };
    else if (imageCount > LIMITS.imagesMax)
      errors.images = {
        key: 'listings.new.err.imagesMax',
        vars: { max: LIMITS.imagesMax },
      };

    const videos = form.videos;
    if (videos.length < LIMITS.videosMin) errors.videos = 'listings.new.err.videoRequired';
    else if (videos.length > LIMITS.videosMax)
      errors.videos = {
        key: 'listings.new.err.videosMax',
        vars: { max: LIMITS.videosMax },
      };
    else if (videos.some((video) => !(video.duration >= LIMITS.videoMin)))
      errors.videos = {
        key: 'listings.new.err.videoShort',
        vars: { min: LIMITS.videoMin },
      };
    else if (videos.some((video) => video.duration > LIMITS.videoMax))
      errors.videos = {
        key: 'listings.new.err.videoLong',
        vars: { max: LIMITS.videoMax },
      };
    return errors;
  },

  quantity(form) {
    const errors = {};
    if (!oneOf(form.quantityMode, QUANTITY_MODES)) errors.quantityMode = REQUIRED;
    const quantityError = number(form.quantity, { decimals: 3, max: LIMITS.quantityMax });
    if (quantityError) errors.quantity = quantityError;
    if (form.quantityMode === 'dynamic') {
      const minimumOrderError = number(form.minimumOrder, {
        decimals: 3,
        max: LIMITS.quantityMax,
      });
      if (minimumOrderError) errors.minimumOrder = minimumOrderError;
      else if (!quantityError && Number(form.minimumOrder) > Number(form.quantity))
        errors.minimumOrder = 'listings.new.err.minOverTotal';
    }
    if (!oneOf(form.unit, UNIT_SYMBOLS)) errors.unit = REQUIRED;
    if (asText(form.quantityNotes).length > LIMITS.notesMax)
      errors.quantityNotes = {
        key: 'listings.new.err.notes',
        vars: { max: LIMITS.notesMax },
      };
    return errors;
  },

  pricing(form) {
    const errors = {};
    const priceError = number(form.price, { decimals: 2, max: LIMITS.priceMax });
    if (priceError) errors.price = priceError;
    if (!oneOf(form.negotiable, ['yes', 'no'])) errors.negotiable = REQUIRED;
    if (!oneOf(form.shippingIncluded, ['yes', 'no'])) errors.shippingIncluded = REQUIRED;
    return errors;
  },

  location(form) {
    const errors = {};
    if (!asText(form.country)) errors.country = REQUIRED;
    else if (countWords(form.country) > 2) errors.country = 'listings.new.err.twoWords';
    else if (asText(form.country).length > 60) errors.country = 'listings.new.err.long';
    if (!asText(form.city)) errors.city = REQUIRED;
    else if (countWords(form.city) > 2) errors.city = 'listings.new.err.twoWords';
    else if (asText(form.city).length > 60) errors.city = 'listings.new.err.long';
    if (!oneOf(form.shippingResponsibility, SHIPPING_RESPONSIBILITIES)) errors.shippingResponsibility = REQUIRED;
    return errors;
  },
};

export const validateStep = (step, form) => (validators[STEPS[step - 1]] ?? (() => ({})))(form);

export function validateAll(form) {
  for (let step = 1; step < STEP_COUNT; step += 1) {
    const errors = validateStep(step, form);
    if (Object.keys(errors).length) return { step, errors };
  }
  return null;
}

export function errorText(translate, error) {
  if (!error) return '';
  if (typeof error === 'string') return translate(error);
  return Object.entries(error.vars ?? {}).reduce(
    (output, [name, value]) => output.replaceAll(`{${name}}`, String(value)),
    translate(error.key),
  );
}

export const PENDING_STATUS = 'pending_review';

export function buildPendingListing(form) {
  return {
    status: PENDING_STATUS,
    submittedAt: new Date().toISOString(),
    title: asText(form.title),
    category: form.category,
    specification: asText(form.specification),
    quantityMode: form.quantityMode,
    quantity: Number(form.quantity),
    minimumOrder: form.quantityMode === 'dynamic' ? Number(form.minimumOrder) : null,
    unit: form.unit,
    price: Number(form.price),
  };
}

export const LISTINGS_ENDPOINT = '/api/listings';

export function buildListingFormData(form) {
  const formData = new FormData();
  const add = (name, value) => formData.append(name, String(value));
  add('title', asText(form.title));
  add('category', form.category);
  if (form.category === OTHER_CATEGORY) add('customCategory', asText(form.customCategory));
  add('specification', asText(form.specification));
  add('condition', form.condition);
  add('quantityMode', form.quantityMode);
  add('quantity', asText(form.quantity));
  if (form.quantityMode === 'dynamic') add('minimumOrder', asText(form.minimumOrder));
  add('unit', form.unit);
  if (asText(form.quantityNotes)) add('quantityNotes', asText(form.quantityNotes));
  add('price', asText(form.price));
  add('negotiable', form.negotiable === 'yes');
  add('shippingIncluded', form.shippingIncluded === 'yes');
  add('country', asText(form.country));
  add('city', asText(form.city));
  add('shippingResponsibility', form.shippingResponsibility);
  form.images.forEach((image) => formData.append('images', image.file));
  form.videos.forEach((video) => formData.append('videos', video.file));
  return formData;
}
