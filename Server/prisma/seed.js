import "dotenv/config";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { prisma } from "../src/config/db.js";
import uploadToCloudinary from "../src/utils/upload.to.cloudinary.js";
import { createListingService } from "../src/features/Listing/create/listing.service.js";
import { createAuctionService, calculateBidIncrement, calculateDeposit } from "../src/features/auction/auction.service.js";
import { createPurchaseRequestService } from "../src/features/purchaseRequest/create/create.purchase.request.service.js";
import { approvePurchaseRequestService } from "../src/features/purchaseRequest/approve/approve.purchase.request.service.js";
import { rejectPurchaseRequestService } from "../src/features/purchaseRequest/reject/reject.purchase.request.service.js";
import { payPurchaseOrder } from "../src/features/purchaseRequest/pay/pay.purchase.request.service.js";
import {
    confirmOrderDelivery,
    openOrderDispute,
    updateOrderShipping,
} from "../src/features/auction/order.service.js";
import {
    changeLockedBalance,
    creditAvailableWallet,
    debitAvailableWallet,
} from "../src/features/auction/wallet.ledger.service.js";
import { getPlatformWallet } from "../src/features/auction/platform.company.service.js";
import { buyerPlatformFee } from "../src/features/auction/escrow.settlement.service.js";
import { toDecimal } from "../src/features/auction/money.js";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const now = new Date();
const SEED = "demo-v4";
const KEY = "seed-v4";

const ACTORS = {
    ind: { companyName: "Industrial Solutions", userEmail: "malakhany1422006@gmail.com" },
    abd: { companyName: "شركة الحاج عبدالغفور البرعي", userEmail: "bca26945@gmail.com" },
};

const listingData = (over) => ({
    description: "Industrial surplus material, sorted and inspected before listing.",
    type: "DYNAMIC",
    price: "5000",
    totalQuantity: "10",
    unit: "ton",
    condition: "Used",
    governorate: "Cairo",
    city: "Obour",
    fullAddress: "Industrial Area, Obour City",
    storageRequirements: "Store in a dry covered area.",
    defects: "Minor contamination may be present.",
    specifications: { source: "Industrial surplus", seedVersion: SEED },
    shippingResponsibility: "ANY",
    salesMethod: "FIXED_PRICE",
    categoryId: null,
    ...over,
});

// ---------- seed media (Desktop "فيديو ai" folder -> Cloudinary) ----------
// Cloudinary assets for the Desktop "فيديو ai" folder — pre-uploaded once,
// embedded here so the seed is a single self-contained file.
const SEED_MEDIA_ASSETS = {
    images: [
        { name: "1.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386521/Bikia/seed/keyo8s3tu5eizesq7q5d.jpg", public_id: "Bikia/seed/keyo8s3tu5eizesq7q5d", resource_type: "image" },
        { name: "11.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386522/Bikia/seed/vhvkfptqbyjyjsrngesa.jpg", public_id: "Bikia/seed/vhvkfptqbyjyjsrngesa", resource_type: "image" },
        { name: "12.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386523/Bikia/seed/xyunrlg2l2euxommhw15.jpg", public_id: "Bikia/seed/xyunrlg2l2euxommhw15", resource_type: "image" },
        { name: "123.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386524/Bikia/seed/bgdtib9lfpilmrz9s0rh.jpg", public_id: "Bikia/seed/bgdtib9lfpilmrz9s0rh", resource_type: "image" },
        { name: "124.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386525/Bikia/seed/s02p1yagpqrmpd0ugita.jpg", public_id: "Bikia/seed/s02p1yagpqrmpd0ugita", resource_type: "image" },
        { name: "2.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386527/Bikia/seed/bf5wr0vfgjcv0p81elic.jpg", public_id: "Bikia/seed/bf5wr0vfgjcv0p81elic", resource_type: "image" },
        { name: "22.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386528/Bikia/seed/siez2hpqo1mxqtipcubg.jpg", public_id: "Bikia/seed/siez2hpqo1mxqtipcubg", resource_type: "image" },
        { name: "3.webp", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386529/Bikia/seed/j5mbudvo1ye56osx4z0v.webp", public_id: "Bikia/seed/j5mbudvo1ye56osx4z0v", resource_type: "image" },
        { name: "33.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386530/Bikia/seed/oqblqln4ja7ioktbd9vn.jpg", public_id: "Bikia/seed/oqblqln4ja7ioktbd9vn", resource_type: "image" },
        { name: "images (1).jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386580/Bikia/seed/nymq6bicocgksj03b1ra.jpg", public_id: "Bikia/seed/nymq6bicocgksj03b1ra", resource_type: "image" },
        { name: "images.jfif", url: "https://res.cloudinary.com/gfznvxap/image/upload/v1797386581/Bikia/seed/abtwnvq8jeojg9t27hk9.jpg", public_id: "Bikia/seed/abtwnvq8jeojg9t27hk9", resource_type: "image" },
    ],
    videos: [
        { name: "BIKIA_Gear_Story_Final.mp4", url: "https://res.cloudinary.com/gfznvxap/video/upload/v1797386541/Bikia/seed/xlwqibx6fgyrnrwq3prt.mp4", public_id: "Bikia/seed/xlwqibx6fgyrnrwq3prt", resource_type: "video" },
        { name: "bikia_gear_story_silent.mp4", url: "https://res.cloudinary.com/gfznvxap/video/upload/v1797386547/Bikia/seed/r2ygndaat5svqhxgmztb.mp4", public_id: "Bikia/seed/r2ygndaat5svqhxgmztb", resource_type: "video" },
        { name: "bikia_life_of_wood_silent.mp4", url: "https://res.cloudinary.com/gfznvxap/video/upload/v1797386561/Bikia/seed/bbremxyuc0r5iigt0dvx.mp4", public_id: "Bikia/seed/bbremxyuc0r5iigt0dvx", resource_type: "video" },
        { name: "bikia_nail_story_teaser_silent.mp4", url: "https://res.cloudinary.com/gfznvxap/video/upload/v1797386564/Bikia/seed/kcjkuqab2eiolltzbf9o.mp4", public_id: "Bikia/seed/kcjkuqab2eiolltzbf9o", resource_type: "video" },
        { name: "bikia_screw_auction_departure_silent.mp4", url: "https://res.cloudinary.com/gfznvxap/video/upload/v1797386570/Bikia/seed/fs7gsg7nfsovpji6hn7w.mp4", public_id: "Bikia/seed/fs7gsg7nfsovpji6hn7w", resource_type: "video" },
        { name: "bikia_screw_part1.mp4", url: "https://res.cloudinary.com/gfznvxap/video/upload/v1797386578/Bikia/seed/gllkna3unernbymex3mv.mp4", public_id: "Bikia/seed/gllkna3unernbymex3mv", resource_type: "video" },
    ],
};

const MEDIA_DIR = path.join(os.homedir(), "Desktop", "فيديو ai");
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".jfif", ".gif"]);
const VIDEO_EXT = new Set([".mp4", ".mov", ".webm"]);
const MIME = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
    ".webp": "image/webp", ".jfif": "image/jpeg", ".gif": "image/gif",
    ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
};

let mediaPool = null;
let mediaCursor = 0;

const loadMediaPool = async () => {
    if (mediaPool) return mediaPool;
    // clone the embedded assets, then upload any NEW files from the Desktop
    // folder that aren't in the list yet (kept in memory for this run only)
    const manifest = JSON.parse(JSON.stringify(SEED_MEDIA_ASSETS));
    let files = [];
    try {
        files = await readdir(MEDIA_DIR);
    } catch {}
    for (const name of files.filter((f) => !f.startsWith("."))) {
        const ext = path.extname(name).toLowerCase();
        const kind = IMAGE_EXT.has(ext) ? "images" : VIDEO_EXT.has(ext) ? "videos" : null;
        if (!kind || manifest[kind].some((m) => m.name === name)) continue;
        const buffer = await readFile(path.join(MEDIA_DIR, name));
        const up = await uploadToCloudinary(
            { buffer, originalname: name, mimetype: MIME[ext] ?? "application/octet-stream" },
            "Bikia/seed"
        );
        manifest[kind].push({ name, url: up.url, public_id: up.public_id, resource_type: up.resource_type });
        console.log(`media uploaded: ${name}`);
    }

    mediaPool = { images: manifest.images ?? [], videos: manifest.videos ?? [] };
    if (!mediaPool.images.length) throw new Error('seed media missing — put images/videos in Desktop\\"فيديو ai" and re-run');
    return mediaPool;
};

// { images: [3], videos: [1] } rotated per call so listings differ
const nextSeedMedia = async () => {
    const { images, videos } = await loadMediaPool();
    const pick = (arr, n, offset) =>
        Array.from({ length: n }, (_, i) => arr[(offset + i * 5) % arr.length]);
    const media = {
        images: pick(images, 3, mediaCursor).map((m) => ({
            url: m.url,
            public_id: m.public_id,
            resource_type: m.resource_type ?? "image",
        })),
        videos: videos.length
            ? pick(videos, 1, mediaCursor).map((m) => ({
                  url: m.url,
                  public_id: m.public_id,
                  resource_type: m.resource_type ?? "video",
              }))
            : [],
    };
    mediaCursor += 1;
    return media;
};

const demoMain = async () => {
    const actors = {};
    for (const [key, cfg] of Object.entries(ACTORS)) {
        const user = await prisma.user.findUnique({
            where: { email: cfg.userEmail },
            include: { roles: { select: { name: true } }, company: true },
        });
        actors[key] = { user, companyId: user.companyId, roles: user.roles.map((r) => r.name) };
    }
    const extraCompany = await prisma.company.findFirst({
        where: { name: { contains: "amr", mode: "insensitive" }, isPlatformAccount: false },
        include: { users: { where: { status: "ACTIVE" }, take: 1, include: { roles: { select: { name: true } } } } },
    });
    const extra = extraCompany?.users?.[0]
        ? { user: extraCompany.users[0], companyId: extraCompany.id, roles: extraCompany.users[0].roles.map((r) => r.name) }
        : null;
    console.log("actors ready | extra bidder:", extra?.user?.email ?? "none");

    const cats = {};
    for (const c of await prisma.materialCategory.findMany()) cats[c.name] = c.id;

    // wallets for everyone who will pay deposits/orders
    for (const a of [...Object.values(actors), ...(extra ? [extra] : [])]) {
        const wallet = await prisma.wallet.findUnique({ where: { companyId: a.companyId } });
        const balance = toDecimal(wallet?.balance ?? 0);
        const target = toDecimal("300000");
        if (balance.lessThan(target)) {
            await prisma.$transaction((tx) =>
                creditAvailableWallet(tx, {
                    companyId: a.companyId,
                    amount: target.minus(balance),
                    type: "PURCHASE_CREDIT",
                    idempotencyKey: `${KEY}:topup:${a.companyId}:${Math.floor(now.getTime() / 60000)}`,
                    description: "Wallet top-up (demo data)",
                    createIfMissing: true,
                })
            );
        }
    }

    const mkListing = async (owner, def) => {
        const { key, status, category, availableQuantity, ...fields } = def;
        const created = await createListingService({
            data: listingData({ categoryId: cats[category], ...fields }),
            userId: actors[owner].user.id,
            companyId: actors[owner].companyId,
            media: await nextSeedMedia(),
            aiReview: { listingStatus: "PUBLISHED", reviewStatus: "PASSED" },
        });
        if (status !== "PUBLISHED" || availableQuantity !== undefined) {
            await prisma.listing.update({
                where: { id: created.id },
                data: {
                    status,
                    publishedAt: status === "PUBLISHED" ? created.publishedAt : created.publishedAt,
                    ...(availableQuantity !== undefined && { availableQuantity: String(availableQuantity) }),
                },
            });
        }
        return { id: created.id, ...def };
    };

    // ---------- fixed-price listings: 10 status-varied + 7 extra buyable ----------
    // states: PUBLISHED x3, DRAFT, PENDING_AI_REVIEW, PENDING_MANUAL_REVIEW,
    //         PAUSED, REJECTED, ARCHIVED, SOLD  (+ EXTRA buyable PUBLISHED for order flows)
    const FIXED_DEFS = [
        ["PUBLISHED", "Metals", "Copper Granules — Clean & Dry", "11500", "8", "DYNAMIC", "PLATFORM", "2"],
        ["PUBLISHED", "Plastics", "PP Random Copolymer Regrind", "6800", "14", "DYNAMIC", "SELLER", "3"],
        ["PUBLISHED", "Paper & Cardboard", "Kraft Paper Edges — Mill Grade", "2900", "10", "FIXED", "ANY", null],
        ["DRAFT", "Glass", "Tempered Glass Panels — Offcuts", "7400", "12", "DYNAMIC", "SELLER", "2"],
        ["PENDING_AI_REVIEW", "Wood", "Pine Pallets — Broken Boards", "2100", "30", "DYNAMIC", "ANY", "5"],
        ["PENDING_MANUAL_REVIEW", "Metals", "Stainless Steel Shavings", "9800", "7", "DYNAMIC", "PLATFORM", "1"],
        ["PAUSED", "Leather", "Leather Scrap — Mixed Colors", "3600", "20", "DYNAMIC", "SELLER", "4"],
        ["REJECTED", "Others", "Asbestos-Containing Insulation", "1500", "5", "DYNAMIC", "ANY", null],
        ["ARCHIVED", "Industrial Equipment", "Old Conveyor Rollers — Lot", "5200", "6", "FIXED", "BUYER", null],
        ["SOLD", "Plastics", "ABS Regrind — Natural Color", "8300", "9", "DYNAMIC", "SELLER", "2"],
    ];
    const FIXED_DEFS_ABD = [
        ["PUBLISHED", "Metals", "Brass Turnings — Untreated", "14200", "6", "DYNAMIC", "PLATFORM", "1"],
        ["PUBLISHED", "Wood", "Oak Sawdust — Kiln Dried", "1700", "25", "DYNAMIC", "SELLER", "4"],
        ["PUBLISHED", "Glass", "Glass Bottles — Crushed Cullet", "3800", "15", "DYNAMIC", "ANY", "3"],
        ["DRAFT", "Plastics", "HDPE Pipe Scraps — Regrind", "6100", "11", "DYNAMIC", "SELLER", "2"],
        ["PENDING_AI_REVIEW", "Paper & Cardboard", "Cardboard Tubes — Core Waste", "2500", "22", "DYNAMIC", "ANY", "5"],
        ["PENDING_MANUAL_REVIEW", "Metals", "Copper Tubes — Cut Ends", "10500", "8", "DYNAMIC", "PLATFORM", "1"],
        ["PAUSED", "Wood", "Wood Pallet Blocks — Heat Treated", "1900", "35", "DYNAMIC", "BUYER", "5"],
        ["REJECTED", "Others", "Mercury-Containing Devices", "800", "3", "DYNAMIC", "ANY", null],
        ["ARCHIVED", "Industrial Equipment", "Used Hydraulic Pumps — Batch", "4700", "4", "FIXED", "SELLER", null],
        ["SOLD", "Metals", "Aluminum Cans — Baled Premium", "9600", "10", "DYNAMIC", "PLATFORM", "2"],
    ];
    // extra PUBLISHED buyable listings so cross-company order flows have stock
    const EXTRA_BUYABLE = {
        ind: [
            ["Plastics", "LDPE Film Scrap — Clean & Sorted", "6200", "12", "DYNAMIC", "PLATFORM", "2"],
            ["Paper & Cardboard", "Cardboard Bales — Grade A", "3400", "8", "FIXED", "SELLER", null],
            ["Metals", "Steel Turnings — Mixed Grades", "4800", "15", "DYNAMIC", "ANY", "2"],
            ["Wood", "Rubber Mulch Crumb — Fine Grade", "2800", "25", "DYNAMIC", "ANY", "3"],
            ["Metals", "Brass Scrap — Mixed", "13500", "6", "FIXED", "SELLER", null],
            ["Plastics", "PP Raffia Bags Scrap — Sorted", "3900", "16", "DYNAMIC", "SELLER", "2"],
            ["Paper & Cardboard", "Cardboard Boxes — Used Bulk", "2200", "10", "FIXED", "BUYER", null],
        ],
        abd: [
            ["Metals", "Copper Scrap Millberry — Grade A", "9200", "10", "DYNAMIC", "PLATFORM", "2"],
            ["Paper & Cardboard", "ONP Sorted Pulp — Bright", "4100", "12", "FIXED", "SELLER", null],
            ["Wood", "Pine Sawdust — Kiln Dried", "1500", "20", "DYNAMIC", "ANY", "3"],
            ["Leather", "Cotton Yarn Waste — Combed", "4900", "14", "DYNAMIC", "ANY", "2"],
            ["Metals", "Zinc Sheet Offcuts — Mill Finish", "7200", "9", "FIXED", "PLATFORM", null],
            ["Leather", "Canvas Rags — Grade B", "3100", "18", "DYNAMIC", "SELLER", "2"],
            ["Plastics", "HDPE Bottle Flakes — Natural", "5600", "14", "DYNAMIC", "ANY", "2"],
        ],
    };

    for (const [i, d] of FIXED_DEFS.entries()) {
        const [status, category, title, price, qty, type, ship, minQty] = d;
        await mkListing("ind", {
            key: `v4_ind_fix_${i}`, status, category, title, price, totalQuantity: qty, type,
            shippingResponsibility: ship, minimumOrderQuantity: minQty, unit: "ton",
            ...(status === "SOLD" && { availableQuantity: "0" }),
        });
    }
    for (const [i, d] of FIXED_DEFS_ABD.entries()) {
        const [status, category, title, price, qty, type, ship, minQty] = d;
        await mkListing("abd", {
            key: `v4_abd_fix_${i}`, status, category, title, price, totalQuantity: qty, type,
            shippingResponsibility: ship, minimumOrderQuantity: minQty, unit: "ton",
            ...(status === "SOLD" && { availableQuantity: "0" }),
        });
    }
    for (const [i, d] of EXTRA_BUYABLE.ind.entries()) {
        const [category, title, price, qty, type, ship, minQty] = d;
        await mkListing("ind", {
            key: `v4_ind_buy_${i}`, status: "PUBLISHED", category, title, price,
            totalQuantity: qty, type, shippingResponsibility: ship, minimumOrderQuantity: minQty, unit: "ton",
        });
    }
    for (const [i, d] of EXTRA_BUYABLE.abd.entries()) {
        const [category, title, price, qty, type, ship, minQty] = d;
        await mkListing("abd", {
            key: `v4_abd_buy_${i}`, status: "PUBLISHED", category, title, price,
            totalQuantity: qty, type, shippingResponsibility: ship, minimumOrderQuantity: minQty, unit: "ton",
        });
    }
    console.log("fixed listings done");

    // ---------- auctions ----------
    const payDeposit = async ({ auctionId, bidder, amount, hoursAgo = 48 }) => {
        await prisma.$transaction(async (tx) => {
            const deposit = await tx.auctionDeposit.create({
                data: {
                    auctionId, userId: bidder.user.id, companyId: bidder.companyId,
                    amount, status: "PAID", paidAt: new Date(now.getTime() - hoursAgo * HOUR),
                    paymentReference: `wallet:${KEY}-${auctionId.slice(0, 8)}`,
                },
            });
            const { wallet: platformWallet } = await getPlatformWallet(tx);
            await debitAvailableWallet(tx, {
                companyId: bidder.companyId, amount, type: "DEPOSIT_PAYMENT",
                idempotencyKey: `${KEY}:dep:${deposit.id}:debit`,
                description: "Auction participation deposit", actorUserId: bidder.user.id,
                auctionDepositId: deposit.id,
            });
            await changeLockedBalance(tx, {
                walletId: platformWallet.id, amount, direction: "INCREASE", type: "ESCROW_LOCK",
                idempotencyKey: `${KEY}:dep:${deposit.id}:lock`,
                description: "Lock auction participation deposit", actorUserId: bidder.user.id,
                auctionDepositId: deposit.id,
            });
            return deposit;
        });
    };

    const placeBid = (auctionId, bidder, amount) =>
        prisma.bid.create({
            data: { auctionId, userId: bidder.user.id, companyId: bidder.companyId, amount },
        });

    const AUC_DEFS = [
        // [kind, title, category, startPrice, qty, ship]
        ["scheduled", "Copper Wire Scrap — Mixed Insulation", "Metals", "24000", "5", "PLATFORM"],
        ["scheduled", "PET Bottle Flakes — Clear", "Plastics", "19500", "7", "SELLER"],
        ["active", "Steel Rebar Offcuts — Heavy", "Metals", "16000", "9", "ANY"],
        ["active", "Cardboard Bales — Mixed Grades", "Paper & Cardboard", "8800", "12", "BUYER"],
        ["ended", "Rubber Mats — Industrial", "Leather", "5400", "10", "SELLER"],
        ["awaiting", "Copper Tubes — Clean Bundle", "Metals", "27800", "4", "PLATFORM"],
        ["offered", "Aluminum Profiles 6063 — T6", "Metals", "31000", "3", "SELLER"],
        ["sold", "HDPE Pipe Regrind — Premium", "Plastics", "22600", "6", "SELLER"],
        ["nosale", "Glass Cullet — Mixed Colors", "Glass", "6700", "18", "ANY"],
        ["cancelled", "Mixed E-Waste — Circuit Boards", "Industrial Equipment", "12000", "4", "BUYER"],
    ];
    const AUC_DEFS_ABD = [
        ["scheduled", "Brass Fittings — Sorted Lot", "Metals", "21500", "4", "PLATFORM"],
        ["scheduled", "Wood Pallets — EUR Standard", "Wood", "7300", "15", "SELLER"],
        ["active", "Copper Scrap — Millberry Mix", "Metals", "18900", "8", "ANY"],
        ["active", "Kraft Paper Rolls — Surplus", "Paper & Cardboard", "9400", "11", "PLATFORM"],
        ["ended", "PP Woven Bags — Baled", "Plastics", "4800", "14", "SELLER"],
        ["awaiting", "Stainless Steel 316 Scrap", "Metals", "25200", "5", "SELLER"],
        ["offered", "PET Preforms — Natural", "Plastics", "19800", "7", "ANY"],
        ["sold", "Copper Granules — Electrolytic", "Metals", "33400", "3", "SELLER"],
        ["nosale", "Glass Bottles — Amber Cullet", "Glass", "5900", "20", "BUYER"],
        ["cancelled", "Textile Scrap — Denim Mix", "Leather", "4100", "16", "ANY"],
    ];

    const mkAuctionListing = async (owner, def) => {
        const [kind, title, category, startPrice, qty, ship] = def;
        const l = await mkListing(owner, {
            key: `v4_${owner}_auc_${kind}_${title.slice(0, 8)}`,
            status: "PUBLISHED", category, title: `${title} — Auction`, price: startPrice,
            totalQuantity: qty, type: "FIXED", salesMethod: "AUCTION", shippingResponsibility: ship,
        });
        return l;
    };

    const createAuctionFor = async (ownerKey, listing, def) => {
        const [kind, , , startPrice] = def;
        const bidderKey = ownerKey === "ind" ? "abd" : "ind";
        const bidder = actors[bidderKey];
        const auction = await prisma.$transaction((tx) =>
            createAuctionService({
                auctionData: { startingPrice: startPrice, durationDays: 4 },
                listingId: listing.id,
                userId: actors[ownerKey].user.id,
                companyId: actors[ownerKey].companyId,
                roles: actors[ownerKey].roles,
                tx,
            })
        );
        const inc = toDecimal(calculateBidIncrement(startPrice).toString());
        const dep = toDecimal(calculateDeposit(startPrice).toString());
        const p = toDecimal(startPrice);

        if (kind === "scheduled") {
            const offset = listing.title.includes("Fittings") || listing.title.includes("Pallets") ? 5 : 2;
            await prisma.auction.update({ where: { id: auction.id }, data: { startsAt: new Date(now.getTime() + offset * DAY), status: "SCHEDULED" } });
        } else if (kind === "active") {
            await payDeposit({ auctionId: auction.id, bidder, amount: dep });
            await placeBid(auction.id, bidder, p);
            await placeBid(auction.id, bidder, p.plus(inc.mul(2)));
            await placeBid(auction.id, bidder, p.plus(inc.mul(3)));
            const startedAt = new Date(now.getTime() - DAY);
            const endsAt = new Date(now.getTime() + 2 * DAY);
            await prisma.auction.update({ where: { id: auction.id }, data: { status: "ACTIVE", startsAt: startedAt, startedAt, endsAt, originalEndsAt: endsAt } });
        } else if (kind === "ended") {
            const startedAt = new Date(now.getTime() - 5 * DAY);
            const endsAt = new Date(now.getTime() - 3 * HOUR);
            await prisma.auction.update({ where: { id: auction.id }, data: { status: "ENDED", startsAt: startedAt, startedAt, endsAt, originalEndsAt: endsAt } });
        } else if (kind === "awaiting") {
            await payDeposit({ auctionId: auction.id, bidder, amount: dep });
            const win = await placeBid(auction.id, bidder, p.plus(inc));
            await prisma.auctionDeposit.updateMany({ where: { auctionId: auction.id, companyId: bidder.companyId }, data: { status: "RETAINED" } });
            const startedAt = new Date(now.getTime() - 4 * DAY);
            const endsAt = new Date(now.getTime() - 20 * HOUR);
            await prisma.auction.update({
                where: { id: auction.id },
                data: { status: "AWAITING_WINNER_PAYMENT", startsAt: startedAt, startedAt, endsAt, originalEndsAt: endsAt, winnerBidId: win.id, winnerPaymentDeadline: new Date(now.getTime() + 2 * DAY) },
            });
        } else if (kind === "offered" && extra) {
            // two different companies bid; first winner defaulted -> offered to second
            await payDeposit({ auctionId: auction.id, bidder, amount: dep });
            const dep2 = toDecimal(calculateDeposit(p.plus(inc.mul(4))).toString());
            await payDeposit({ auctionId: auction.id, bidder: extra, amount: dep2 });
            const high = await placeBid(auction.id, bidder, p.plus(inc.mul(4)));
            const low = await placeBid(auction.id, extra, p.plus(inc));
            await prisma.auctionDeposit.updateMany({ where: { auctionId: auction.id, companyId: bidder.companyId }, data: { status: "RETAINED" } });
            const startedAt = new Date(now.getTime() - 6 * DAY);
            const endsAt = new Date(now.getTime() - 26 * HOUR);
            await prisma.auction.update({
                where: { id: auction.id },
                data: {
                    status: "OFFERED_TO_SECOND_BIDDER",
                    startsAt: startedAt, startedAt, endsAt, originalEndsAt: endsAt,
                    winnerBidId: high.id, offeredToBidId: low.id,
                    winnerPaymentDeadline: new Date(now.getTime() - 2 * DAY),
                    secondBidderPaymentDeadline: new Date(now.getTime() + 2 * DAY),
                },
            });
        } else if (kind === "sold") {
            // winner paid -> ESCROW order with consistent wallet movements
            const winnerBidAmount = p.plus(inc.mul(2));
            await payDeposit({ auctionId: auction.id, bidder, amount: dep });
            const win = await placeBid(auction.id, bidder, winnerBidAmount);
            const deposit = await prisma.auctionDeposit.findFirst({ where: { auctionId: auction.id, companyId: bidder.companyId } });
            const fee = buyerPlatformFee(winnerBidAmount);
            const total = winnerBidAmount.plus(fee);
            const remaining = total.minus(deposit.amount);

            await prisma.$transaction(async (tx) => {
                const { wallet: platformWallet } = await getPlatformWallet(tx);
                // release the applied deposit from platform locked
                await changeLockedBalance(tx, {
                    walletId: platformWallet.id, amount: deposit.amount, direction: "DECREASE", type: "DEPOSIT_RELEASE",
                    idempotencyKey: `${KEY}:auc:${auction.id}:dep-release`,
                    description: "Apply auction deposit to winning payment", actorUserId: bidder.user.id,
                    auctionDepositId: deposit.id, orderId: undefined,
                });
                if (remaining.greaterThan(0)) {
                    await debitAvailableWallet(tx, {
                        companyId: bidder.companyId, amount: remaining, type: "AUCTION_PAYMENT",
                        idempotencyKey: `${KEY}:auc:${auction.id}:buyer-debit`,
                        description: "Winning auction payment", actorUserId: bidder.user.id,
                    });
                }
                await changeLockedBalance(tx, {
                    walletId: platformWallet.id, amount: total, direction: "INCREASE", type: "ESCROW_LOCK",
                    idempotencyKey: `${KEY}:auc:${auction.id}:escrow-lock`,
                    description: "Lock winning auction payment in escrow", actorUserId: bidder.user.id,
                });
                await tx.auctionDeposit.update({ where: { id: deposit.id }, data: { status: "APPLIED" } });
                const startedAt = new Date(now.getTime() - 5 * DAY);
                const endsAt = new Date(now.getTime() - DAY);
                await tx.auction.update({
                    where: { id: auction.id },
                    data: { status: "SOLD", startsAt: startedAt, startedAt, endsAt, originalEndsAt: endsAt, winnerBidId: win.id },
                });
                const soldListing = await tx.listing.findUnique({ where: { id: listing.id } });
                await tx.listing.update({ where: { id: soldListing.id }, data: { status: "SOLD", availableQuantity: 0 } });
                await tx.order.create({
                    data: {
                        auctionId: auction.id, listingId: soldListing.id, winningBidId: win.id,
                        buyerCompanyId: bidder.companyId, sellerCompanyId: actors[ownerKey].companyId,
                        buyerUserId: bidder.user.id,
                        amount: total, escrowAmount: total, platformFee: fee,
                        shippingAmount: 0, shippingFee: 0,
                        quantity: soldListing.totalQuantity, unitPrice: winnerBidAmount,
                        status: "ESCROW",
                        shippingStatus: soldListing.shippingResponsibility === "BUYER" ? "NOT_STARTED" : "PROCESSING",
                        paidAt: now, escrowReleaseAt: new Date(now.getTime() + 7 * DAY),
                    },
                });
            });
        } else if (kind === "nosale") {
            await payDeposit({ auctionId: auction.id, bidder, amount: dep });
            await placeBid(auction.id, bidder, p.div(2));
            const startedAt = new Date(now.getTime() - 7 * DAY);
            const endsAt = new Date(now.getTime() - 2 * DAY);
            await prisma.auction.update({
                where: { id: auction.id },
                data: { status: "NO_SALE", reservePrice: p.mul(2), startsAt: startedAt, startedAt, endsAt, originalEndsAt: endsAt },
            });
        } else if (kind === "cancelled") {
            await prisma.auction.update({
                where: { id: auction.id },
                data: { status: "CANCELLED", cancellationReason: "Seller cancelled — material reserved for a direct contract.", archivedAt: new Date(now.getTime() - DAY) },
            });
        }
        console.log(`auction ${kind}: ${listing.title}`);
    };

    for (const [ownerKey, defs] of [["ind", AUC_DEFS], ["abd", AUC_DEFS_ABD]]) {
        for (const def of defs) {
            const listing = await mkAuctionListing(ownerKey, def);
            await createAuctionFor(ownerKey, listing, def);
        }
    }
    console.log("auctions done");

    // ---------- cross-company purchase requests & orders ----------
    const request = async ({ buyerKey, sellerKey, listingId, qty, note }) =>
        createPurchaseRequestService({
            listingId,
            requestedQuantity: String(qty),
            noteToSeller: note ?? "",
            userId: actors[buyerKey].user.id,
            companyId: actors[buyerKey].companyId,
        });

    const approve = async ({ sellerKey, requestId }) =>
        approvePurchaseRequestService({
            requestId,
            userId: actors[sellerKey].user.id,
            companyId: actors[sellerKey].companyId,
            roles: actors[sellerKey].roles,
        });

    const reject = async ({ sellerKey, requestId, reason }) =>
        rejectPurchaseRequestService({
            requestId,
            userId: actors[sellerKey].user.id,
            companyId: actors[sellerKey].companyId,
            roles: actors[sellerKey].roles,
            reason,
        });

    const pay = async ({ buyerKey, orderId }) =>
        payPurchaseOrder({
            orderId,
            userId: actors[buyerKey].user.id,
            companyId: actors[buyerKey].companyId,
        });

    // pick eligible published fixed-price listings per company (product <= ~95k)
    const eligibleListings = async (companyId) => {
        const rows = await prisma.listing.findMany({
            where: {
                companyId,
                status: "PUBLISHED",
                salesMethod: "FIXED_PRICE",
                availableQuantity: { gt: 0 },
                specifications: { path: ["seedVersion"], equals: SEED },
            },
            select: { id: true, title: true, price: true, availableQuantity: true, type: true, minimumOrderQuantity: true, unit: true, shippingResponsibility: true },
            orderBy: { createdAt: "desc" },
        });
        return rows.filter((r) => {
            const price = Number(r.price);
            const avail = Number(r.availableQuantity);
            if (r.type === "DYNAMIC" && (!r.minimumOrderQuantity || Number(r.minimumOrderQuantity) > avail)) return false;
            const qty = r.type === "FIXED" ? avail : Math.min(avail, 5);
            return price * qty <= 95000;
        });
    };

    const indBuyable = await eligibleListings(actors.ind.companyId); // abd buys these
    const abdBuyable = await eligibleListings(actors.abd.companyId); // ind buys these
    console.log(`buyable: ind=${indBuyable.length} abd=${abdBuyable.length}`);

    const qtyFor = (l, n = 3) =>
        l.type === "FIXED"
            ? Number(l.availableQuantity)
            : Math.max(n, Number(l.minimumOrderQuantity ?? 0));

    // Shared cross-company flow: pending x2, rejected x1, awaiting-payment x1,
    // escrow x3 (one PLATFORM), completed cycle x1 — all via real services.
    const runCrossFlow = async (buyerKey, sellerKey, pool) => {
        const used = new Set();
        const next = (pred = () => true) => {
            const l = pool.find((x) => !used.has(x.id) && pred(x));
            if (l) used.add(l.id);
            return l;
        };
        const tag = `${buyerKey}->${sellerKey}`;

        for (let i = 0; i < 2; i++) {
            const l = next();
            if (!l) break;
            await request({ buyerKey, sellerKey, listingId: l.id, qty: qtyFor(l, 3), note: "Please confirm availability and delivery time." });
            console.log(`req PENDING ${tag}: ${l.title}`);
        }

        const rej = next();
        if (rej) {
            const req = await request({ buyerKey, sellerKey, listingId: rej.id, qty: qtyFor(rej, 2) });
            await reject({ sellerKey, requestId: req.id, reason: "Price is below our current market rate for this grade." });
            console.log(`req REJECTED ${tag}: ${rej.title}`);
        }

        const awaiting = next();
        if (awaiting) {
            const req = await request({ buyerKey, sellerKey, listingId: awaiting.id, qty: qtyFor(awaiting, 4) });
            const { order } = await approve({ sellerKey, requestId: req.id });
            console.log(`order AWAITING_PAYMENT ${tag}: ${awaiting.title} (${order.id.slice(0, 8)})`);
        }

        // escrow orders — prefer one PLATFORM-shipping listing for the admin "Shipped" flow
        const platformL = next((l) => l.shippingResponsibility === "PLATFORM");
        const escrowPool = [platformL, next(), next()].filter(Boolean);
        for (const l of escrowPool) {
            const req = await request({ buyerKey, sellerKey, listingId: l.id, qty: qtyFor(l) });
            const { order } = await approve({ sellerKey, requestId: req.id });
            await pay({ buyerKey, orderId: order.id });
            console.log(`order ESCROW ${tag}: ${l.title} ship=${l.shippingResponsibility} (${order.id.slice(0, 8)})`);
        }

        // full cycle -> COMPLETED via seller ship + buyer confirm (skip PLATFORM listings)
        const cycleL = next((l) => l.shippingResponsibility !== "PLATFORM");
        if (cycleL) {
            const req = await request({ buyerKey, sellerKey, listingId: cycleL.id, qty: qtyFor(cycleL, 2) });
            const { order } = await approve({ sellerKey, requestId: req.id });
            await pay({ buyerKey, orderId: order.id });
            await updateOrderShipping({
                orderId: order.id,
                userId: actors[sellerKey].user.id,
                companyId: actors[sellerKey].companyId,
                shippingStatus: "SHIPPED",
                carrier: "Bikia Express",
                trackingNumber: `BK-${order.id.slice(0, 6).toUpperCase()}`,
            });
            await confirmOrderDelivery({ orderId: order.id, userId: actors[buyerKey].user.id, companyId: actors[buyerKey].companyId });
            console.log(`order COMPLETED ${tag}: ${cycleL.title} (${order.id.slice(0, 8)})`);
        }
    };

    await runCrossFlow("ind", "abd", abdBuyable.splice(0, 9));
    await runCrossFlow("abd", "ind", indBuyable.splice(0, 9));

    // one DISPUTED order per direction: pay an extra request then open dispute
    for (const [buyerKey, sellerKey, pool] of [
        ["ind", "abd", abdBuyable],
        ["abd", "ind", indBuyable],
    ]) {
        const extraL = pool[0];
        if (extraL) {
            const req = await request({ buyerKey, sellerKey, listingId: extraL.id, qty: qtyFor(extraL, 2) });
            const { order } = await approve({ sellerKey, requestId: req.id });
            await pay({ buyerKey, orderId: order.id });
            await openOrderDispute({
                orderId: order.id,
                userId: actors[buyerKey].user.id,
                companyId: actors[buyerKey].companyId,
                reason: "Delivered quantity is less than confirmed on the receipt.",
            });
            console.log(`order DISPUTED ${buyerKey}->${sellerKey}: ${extraL.title} (${order.id.slice(0, 8)})`);
        }
    }

    console.log("\nDemo seed complete.");
};

// ---------- base roles ----------
const ROLE_NAMES = ["OWNER", "ADMIN", "BUYER", "SELLER", "SITE_ADMIN", "SUPPORT_TEAM"];

const seedRoles = async () => {
    for (const name of ROLE_NAMES) {
        await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    }
    console.log("Roles seeded.");
};

// ---------- cleanup: node prisma/seed.js --clean [version] ----------
// Deletes all seed-created data (listings, auctions, orders, requests,
// deposits, wallet transactions) and refunds locked balances.
const cleanupSeed = async (version = SEED) => {
    const keyPrefix = `seed-${version.replace(/^demo-/, "")}`;
    const listings = await prisma.listing.findMany({
        where: { specifications: { path: ["seedVersion"], equals: version } },
        select: { id: true },
    });
    const ids = listings.map((l) => l.id);
    console.log(`seed ${version} listings found:`, ids.length);
    if (!ids.length) return;

    const orders = await prisma.order.findMany({
        where: { listingId: { in: ids } },
        select: { id: true, escrowAmount: true, buyerCompanyId: true },
    });
    if (orders.length) {
        const platformWallet = await prisma.wallet.findUnique({ where: { companyId: process.env.PLATFORM_COMPANY_ID } });
        for (const o of orders) {
            const esc = toDecimal(o.escrowAmount ?? 0);
            if (esc.greaterThan(0)) {
                await prisma.wallet.update({ where: { companyId: o.buyerCompanyId }, data: { balance: { increment: esc } } });
                if (platformWallet) {
                    await prisma.wallet.update({ where: { id: platformWallet.id }, data: { lockedBalance: { decrement: esc } } });
                }
            }
        }
        const wtx = await prisma.walletTransaction.deleteMany({ where: { orderId: { in: orders.map((o) => o.id) } } });
        console.log("order walletTransactions deleted:", wtx.count, "| orders:", orders.length);
        await prisma.orderDispute.deleteMany({ where: { orderId: { in: orders.map((o) => o.id) } } });
        await prisma.order.deleteMany({ where: { id: { in: orders.map((o) => o.id) } } });
    }

    const reqs = await prisma.purchaseRequest.deleteMany({ where: { listingId: { in: ids } } });
    console.log("purchaseRequests deleted:", reqs.count);

    const auctions = await prisma.auction.findMany({ where: { listingId: { in: ids } }, select: { id: true } });
    const auctionIds = auctions.map((a) => a.id);
    for (const aid of auctionIds) {
        await prisma.walletTransaction.deleteMany({ where: { idempotencyKey: { startsWith: `${keyPrefix}:auc:${aid}:` } } });
    }
    const deposits = await prisma.auctionDeposit.findMany({
        where: { auctionId: { in: auctionIds } },
        select: { id: true, amount: true, companyId: true, status: true },
    });

    const platformWallet = await prisma.wallet.findUnique({ where: { companyId: process.env.PLATFORM_COMPANY_ID } });
    let lockedBack = toDecimal(0);
    for (const d of deposits) {
        if (d.status === "PAID" || d.status === "RETAINED") {
            lockedBack = lockedBack.plus(d.amount);
            await prisma.wallet.update({ where: { companyId: d.companyId }, data: { balance: { increment: d.amount } } });
        }
    }
    if (lockedBack.greaterThan(0) && platformWallet) {
        await prisma.wallet.update({ where: { id: platformWallet.id }, data: { lockedBalance: { decrement: lockedBack } } });
        console.log("platform lockedBalance refunded:", lockedBack.toString());
    }

    const depositIds = deposits.map((d) => d.id);
    const wtx = await prisma.walletTransaction.deleteMany({ where: { auctionDepositId: { in: depositIds } } });
    console.log("deposit walletTransactions deleted:", wtx.count, "| deposits:", deposits.length);

    const del = await prisma.listing.deleteMany({ where: { id: { in: ids } } });
    console.log("listings deleted:", del.count);
};

const cleanArg = process.argv.slice(2).find((a) => a === "--clean" || a.startsWith("--clean="));
const CLEAN_VERSION = cleanArg?.includes("=") ? cleanArg.split("=")[1] : SEED;

const main = async () => {
    if (cleanArg) {
        await cleanupSeed(CLEAN_VERSION);
        return;
    }
    await seedRoles();
    await demoMain();
};

main()
    .catch((e) => { console.error(e); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
