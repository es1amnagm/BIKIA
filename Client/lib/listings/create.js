import { CATEGORIES, CONDITIONS } from "./listings";

// Constants.

export const STEPS = ["material", "quantity", "pricing", "location", "review"];
export const STEP_COUNT = STEPS.length;
export const STEP_PERCENT = 100 / STEP_COUNT; // every completed step adds exactly 20%

// Limits.
export const LIMITS = {
  titleMin: 3, // words
  titleMax: 10, // words
  notesMax: 500,
  imagesMin: 3,
  imagesMax: 10,
  imageBytes: 10 * 1024 * 1024,
  videosMin: 1, // how many videos
  videosMax: 2,
  videoMin: 5, // seconds, every video
  videoMax: 60, // seconds, every video
  videoBytes: 100 * 1024 * 1024,
  priceMax: 9_999_999_999.99,
  quantityMax: 99_999_999_999.999,
};

// File types.
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

// Options.
export const MATERIAL_CATEGORIES = CATEGORIES;
export const MATERIAL_CONDITIONS = CONDITIONS; // new | used | scrap
/** The existing last category ("others") is the wizard's "Other": it asks for a custom category. */
export const OTHER_CATEGORY = "others";
export const QUANTITY_MODES = ["fixed", "dynamic"];
export const SHIPPING_RESPONSIBILITIES = ["buyer", "seller", "platform"];

// Units.
export const UNIT_GROUPS = [
  {
    id: "weight",
    units: [
      { symbol: "g", en: "Gram", ar: "جرام" },
      { symbol: "kg", en: "Kilogram", ar: "كيلوجرام" },
      { symbol: "ton", en: "Ton", ar: "طن", abbr: "TON" },
    ],
  },
  {
    id: "volume",
    units: [
      { symbol: "L", en: "Liter", ar: "لتر" },
      { symbol: "m³", en: "Cubic meter", ar: "متر مكعب" },
    ],
  },
  {
    id: "length",
    units: [
      { symbol: "mm", en: "Millimeter", ar: "مليمتر" },
      { symbol: "cm", en: "Centimeter", ar: "سنتيمتر" },
      { symbol: "m", en: "Meter", ar: "متر" },
    ],
  },
  {
    id: "area",
    units: [{ symbol: "m²", en: "Square meter", ar: "متر مربع" }],
  },
  {
    id: "count",
    units: [
      { symbol: "piece", en: "Piece", ar: "قطعة" },
      { symbol: "unit", en: "Unit", ar: "وحدة" },
      { symbol: "set", en: "Set", ar: "مجموعة" },
      { symbol: "roll", en: "Roll", ar: "لفة" },
      { symbol: "bale", en: "Bale", ar: "بالة" },
      { symbol: "box", en: "Box", ar: "صندوق" },
      { symbol: "container", en: "Container", ar: "حاوية" },
    ],
  },
];

// Units list.
const UNITS = UNIT_GROUPS.flatMap((g) => g.units);
export const UNIT_SYMBOLS = UNITS.map((u) => u.symbol);

// Check symbols.
const isSymbol = (symbol) => /^[A-Za-z]{1,2}[²³]?$/.test(symbol);

// Unit labels.
export function unitLabel(symbol, lang) {
  const u = UNITS.find((x) => x.symbol === symbol);
  if (!u) return symbol;
  if (u.abbr) return `${lang === "ar" ? u.ar : u.en} (${u.abbr})`; // e.g. Ton (Ton), same shape as Kilogram (kg)
  if (lang === "ar") return isSymbol(u.symbol) ? `${u.ar} (${u.symbol})` : u.ar;
  return u.en.toLowerCase() === u.symbol.toLowerCase()
    ? u.en
    : `${u.en} (${u.symbol})`;
}

// Short unit labels.
export function unitShort(symbol, lang) {
  const u = UNITS.find((x) => x.symbol === symbol);
  return lang === "ar" && u && !isSymbol(u.symbol) ? u.ar : symbol;
}

// Specifications.
export const MATERIAL_SPECS = {};

// Form data.
export const initialForm = () => ({
  // Step 1
  title: "",
  category: "",
  customCategory: "", // only used when the category is "others"
  specification: "",
  condition: "",
  images: [], // [{ id, file, url }]
  videos: [], // [{ id, file, url, duration }]
  // Step 2
  quantityMode: "",
  quantity: "", // total available quantity
  minimumOrder: "", // dynamic quantity only
  unit: "",
  quantityNotes: "",
  // Step 3
  price: "",
  negotiable: "",
  shippingIncluded: "",
  // Step 4
  country: "",
  city: "",
  shippingResponsibility: "",
});

// Clean numbers.
export function cleanNumber(value) {
  const s = String(value ?? "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫،,]/g, ".")
    .replace(/[^\d.]/g, "");
  const [int, ...rest] = s.split(".");
  return rest.length ? `${int}.${rest.join("")}` : int;
}

// Validation.
const text = (v) => String(v ?? "").trim();
const countWords = (v) => text(v).split(/\s+/).filter(Boolean).length;
const oneOf = (v, list) => list.includes(v);
const REQUIRED = "listings.new.err.required";

// Number validation.
function number(value, { decimals, max }) {
  const s = text(value);
  if (!s) return REQUIRED;
  if (!/^\d+(\.\d+)?$/.test(s) || Number(s) <= 0)
    return "listings.new.err.number";
  if (Number(s) > max) return "listings.new.err.tooLarge";
  if ((s.split(".")[1] ?? "").length > decimals)
    return `listings.new.err.decimals${decimals}`;
  return null;
}

// Step validation.
const validators = {
  // Material.
  material(f) {
    const e = {};
    const title = text(f.title);
    const words = title.split(/\s+/).filter(Boolean).length;
    if (!title) e.title = REQUIRED;
    else if (words < LIMITS.titleMin || words > LIMITS.titleMax)
      e.title = {
        key: "listings.new.err.title",
        vars: { min: LIMITS.titleMin, max: LIMITS.titleMax },
      };

    if (!oneOf(f.category, MATERIAL_CATEGORIES)) e.category = REQUIRED;
    else if (f.category === OTHER_CATEGORY) {
      if (!text(f.customCategory)) e.customCategory = REQUIRED;
      else if (text(f.customCategory).length > 60)
        e.customCategory = "listings.new.err.long";
    }
    if (!text(f.specification)) e.specification = REQUIRED;
    else if (
      MATERIAL_SPECS[f.category]?.length &&
      !MATERIAL_SPECS[f.category].some((s) => s.value === f.specification)
    )
      e.specification = REQUIRED;

    if (!oneOf(f.condition, MATERIAL_CONDITIONS)) e.condition = REQUIRED;

    const n = f.images.length;
    if (n < LIMITS.imagesMin)
      e.images = {
        key: "listings.new.err.imagesMin",
        vars: { min: LIMITS.imagesMin },
      };
    else if (n > LIMITS.imagesMax)
      e.images = {
        key: "listings.new.err.imagesMax",
        vars: { max: LIMITS.imagesMax },
      };

    const vs = f.videos;
    if (vs.length < LIMITS.videosMin)
      e.videos = "listings.new.err.videoRequired";
    else if (vs.length > LIMITS.videosMax)
      e.videos = {
        key: "listings.new.err.videosMax",
        vars: { max: LIMITS.videosMax },
      };
    else if (vs.some((v) => !(v.duration >= LIMITS.videoMin)))
      e.videos = {
        key: "listings.new.err.videoShort",
        vars: { min: LIMITS.videoMin },
      };
    else if (vs.some((v) => v.duration > LIMITS.videoMax))
      e.videos = {
        key: "listings.new.err.videoLong",
        vars: { max: LIMITS.videoMax },
      };
    return e;
  },

  // Quantity.
  quantity(f) {
    const e = {};
    if (!oneOf(f.quantityMode, QUANTITY_MODES)) e.quantityMode = REQUIRED;
    const q = number(f.quantity, { decimals: 3, max: LIMITS.quantityMax });
    if (q) e.quantity = q;
    if (f.quantityMode === "dynamic") {
      const m = number(f.minimumOrder, {
        decimals: 3,
        max: LIMITS.quantityMax,
      });
      if (m) e.minimumOrder = m;
      else if (!q && Number(f.minimumOrder) > Number(f.quantity))
        e.minimumOrder = "listings.new.err.minOverTotal";
    }
    if (!oneOf(f.unit, UNIT_SYMBOLS)) e.unit = REQUIRED;
    if (text(f.quantityNotes).length > LIMITS.notesMax)
      e.quantityNotes = {
        key: "listings.new.err.notes",
        vars: { max: LIMITS.notesMax },
      };
    return e;
  },

  // Pricing.
  pricing(f) {
    const e = {};
    const p = number(f.price, { decimals: 2, max: LIMITS.priceMax });
    if (p) e.price = p;
    if (!oneOf(f.negotiable, ["yes", "no"])) e.negotiable = REQUIRED;
    if (!oneOf(f.shippingIncluded, ["yes", "no"]))
      e.shippingIncluded = REQUIRED;
    return e;
  },

  // Location.
  location(f) {
    const e = {};
    if (!text(f.country)) e.country = REQUIRED;
    else if (countWords(f.country) > 2) e.country = "listings.new.err.twoWords";
    else if (text(f.country).length > 60) e.country = "listings.new.err.long";
    if (!text(f.city)) e.city = REQUIRED;
    else if (countWords(f.city) > 2) e.city = "listings.new.err.twoWords";
    else if (text(f.city).length > 60) e.city = "listings.new.err.long";
    if (!oneOf(f.shippingResponsibility, SHIPPING_RESPONSIBILITIES))
      e.shippingResponsibility = REQUIRED;
    return e;
  },
};

// Validate one step.
export const validateStep = (step, form) =>
  (validators[STEPS[step - 1]] ?? (() => ({})))(form);

// Validate all steps.
export function validateAll(form) {
  for (let step = 1; step < STEP_COUNT; step += 1) {
    const errors = validateStep(step, form);
    if (Object.keys(errors).length) return { step, errors };
  }
  return null;
}

// Error messages.
export function errorText(t, error) {
  if (!error) return "";
  if (typeof error === "string") return t(error);
  return Object.entries(error.vars ?? {}).reduce(
    (s, [k, v]) => s.replaceAll(`{${k}}`, String(v)),
    t(error.key),
  );
}

// Submission.

// Pending status.
export const PENDING_STATUS = "pending_review";

// Pending listing.
export function buildPendingListing(f) {
  return {
    status: PENDING_STATUS,
    submittedAt: new Date().toISOString(),
    title: text(f.title),
    category: f.category,
    specification: text(f.specification),
    quantityMode: f.quantityMode,
    quantity: Number(f.quantity), // total available
    minimumOrder: f.quantityMode === "dynamic" ? Number(f.minimumOrder) : null,
    unit: f.unit,
    price: Number(f.price),
  };
}

// API endpoint.
export const LISTINGS_ENDPOINT = "/api/listings";

// Form data.
export function buildListingFormData(f) {
  const fd = new FormData();
  const add = (name, value) => fd.append(name, String(value));
  add("title", text(f.title));
  add("category", f.category);
  if (f.category === OTHER_CATEGORY)
    add("customCategory", text(f.customCategory));
  add("specification", text(f.specification));
  add("condition", f.condition);
  add("quantityMode", f.quantityMode);
  add("quantity", text(f.quantity)); // total available
  if (f.quantityMode === "dynamic") add("minimumOrder", text(f.minimumOrder));
  add("unit", f.unit);
  if (text(f.quantityNotes)) add("quantityNotes", text(f.quantityNotes));
  add("price", text(f.price));
  add("negotiable", f.negotiable === "yes");
  add("shippingIncluded", f.shippingIncluded === "yes");
  add("country", text(f.country));
  add("city", text(f.city));
  add("shippingResponsibility", f.shippingResponsibility);
  f.images.forEach((i) => fd.append("images", i.file));
  f.videos.forEach((v) => fd.append("videos", v.file));
  return fd;
}
