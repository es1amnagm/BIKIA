import { prisma } from "../../config/db.js";

const SORTS = {
    newest: { createdAt: "desc" },
    "price-asc": { price: "asc" },
    "price-desc": { price: "desc" },
};

const number = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
};

export const getFilterOptions = async () => {
    const [categories, conditions, used, peak] = await Promise.all([
        prisma.materialCategory.findMany({
            where: { isActive: true, eligibility: "ALLOWED" },
            select: { id: true, name: true, parentCategoryId: true },
        }),
        prisma.listing.groupBy({
            by: ["condition"],
            where: { status: "PUBLISHED" },
            orderBy: { condition: "asc" },
        }),
        prisma.listing.findMany({
            where: { status: "PUBLISHED" },
            distinct: ["categoryId"],
            select: { categoryId: true },
        }),
        prisma.listing.aggregate({
            where: { status: "PUBLISHED" },
            _max: { price: true },
        }),
    ]);

    // only categories that actually have a published listing, plus their parents
    const byId = new Map(categories.map((c) => [c.id, c]));
    const visible = new Set();
    for (const { categoryId } of used) {
        visible.add(categoryId);
        const parentId = byId.get(categoryId)?.parentCategoryId;
        if (parentId) visible.add(parentId);
    }

    const byName = (a, b) => a.name.localeCompare(b.name);
    const shown = categories.filter((c) => visible.has(c.id));
    const ordered = shown
        .filter((c) => !c.parentCategoryId)
        .sort(byName)
        .flatMap((parent) => [
            parent,
            ...shown.filter((c) => c.parentCategoryId === parent.id).sort(byName),
        ]);

    return {
        categories: ordered,
        conditions: conditions.map((c) => c.condition),
        priceMax: Number(peak._max.price) || 0,
    };
};

export const getListings = async (query = {}) => {
    const { q, categoryId, type, minPrice, maxPrice, governorate, country, city, condition, sort } = query;
    const where = { status: "PUBLISHED" };

    if (q) where.title = { contains: q, mode: "insensitive" };
    if (categoryId) {
        where.OR = [{ categoryId }, { category: { parentCategoryId: categoryId } }];
    }
    if (type === "fixed" || type === "dynamic") where.type = type.toUpperCase();

    const lo = number(minPrice);
    const hi = number(maxPrice);
    if (lo !== undefined || hi !== undefined) {
        where.price = {
            ...(lo !== undefined && { gte: lo }),
            ...(hi !== undefined && { lte: hi }),
        };
    }

    // the filter form calls this "country"; listings store a governorate
    const place = governorate || country;
    if (place) where.governorate = { contains: place, mode: "insensitive" };
    if (city) where.city = { contains: city, mode: "insensitive" };
    if (condition) where.condition = condition;

    const listings = await prisma.listing.findMany({
        where,
        include: { category: { select: { id: true, name: true } } },
        orderBy: Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.newest,
    });

    return listings.map((listing) => ({
        id: listing.id,
        title: listing.title,
        category: listing.category.name,
        categoryId: listing.category.id,
        location: [...new Set([listing.governorate, listing.city].filter(Boolean))].join(", "),
        quantity: `${Number(listing.availableQuantity)} ${listing.unit}`,
        price: Number(listing.price),
        unit: listing.unit,
        type: listing.type,
        condition: listing.condition,
    }));
};
