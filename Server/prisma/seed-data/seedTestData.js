// BIKIA – test data seed.
//
//   node prisma/seed-data/seedTestData.js            (asks for confirmation first)
//   node prisma/seed-data/seedTestData.js --yes      (skips the question)
//
// Safe to run many times: every record has a fixed id / unique email, so it is
// created the first time and only refreshed afterwards (upsert). Nothing is deleted.
// It does NOT touch the existing owner created by prisma/seed.js.
// This folder holds every fake record; delete it to drop the test data from the code.

import readline from "node:readline/promises";
import { createHash } from "node:crypto";
import bcryptjs from "bcryptjs";
import prisma from "../../src/prismaClient.js";
import {
    TEST_PASSWORD, uid, inviteToken, ROLE_NAMES, supportTeam, categories, companies,
    governorateOf, users, listings, documents, reviews, extraHistory, purchaseRequests, invitations,
} from "./testData.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();
const daysAgo = (n) => new Date(NOW - n * DAY);
const daysAhead = (n) => new Date(NOW + n * DAY);
const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const IMAGE_URL = (key, i) => `https://picsum.photos/seed/bikia-${key}-${i}/800/600`;
const VIDEO_URL = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
const PUBLISHED_LIKE = ["PUBLISHED", "PAUSED", "SOLD", "ARCHIVED"];

const byKey = (arr) => new Map(arr.map((x) => [x.key, x]));
const need = (map, key, what) => {
    const v = map.get(key);
    if (!v) throw new Error(`Test data error: unknown ${what} "${key}"`);
    return v;
};

// ------------------------------------------------------------------ 1. Check the data BEFORE writing anything
function validate() {
    const problems = [];
    const cats = byKey(categories), cos = byKey(companies), usr = byKey(users), sup = byKey(supportTeam), lst = byKey(listings);

    const dupes = (arr, field, label) => {
        const seen = new Set();
        for (const x of arr) {
            if (seen.has(x[field])) problems.push(`Duplicate ${label}: ${x[field]}`);
            seen.add(x[field]);
        }
    };
    dupes(companies, "email", "company email"); dupes(companies, "phone", "company phone");
    dupes(users, "email", "user email"); dupes(users, "phone", "user phone");
    dupes(listings, "key", "listing key"); dupes(purchaseRequests, "key", "request key");
    dupes(invitations, "token", "invitation token");

    for (const u of users) {
        if (!cos.has(u.company)) problems.push(`User ${u.key}: unknown company ${u.company}`);
        for (const r of u.roles) if (!ROLE_NAMES.includes(r)) problems.push(`User ${u.key}: invalid role ${r}`);
    }
    for (const c of categories) if (c.parent && !cats.has(c.parent)) problems.push(`Category ${c.key}: unknown parent`);

    const approvedByListing = new Map();
    for (const p of purchaseRequests) if (p.status === "APPROVED")
        approvedByListing.set(p.listing, (approvedByListing.get(p.listing) || 0) + p.qty);

    for (const l of listings) {
        const owner = usr.get(l.by), cat = cats.get(l.cat);
        if (!cos.has(l.co)) problems.push(`Listing ${l.key}: unknown company`);
        if (!owner || owner.company !== l.co) problems.push(`Listing ${l.key}: creator is not in the seller company`);
        if (l.mgr && usr.get(l.mgr)?.company !== l.co) problems.push(`Listing ${l.key}: manager is not in the seller company`);
        if (!cat) problems.push(`Listing ${l.key}: unknown category`);
        if (l.avail > l.total) problems.push(`Listing ${l.key}: available > total`);
        if (l.moq != null && l.moq > l.total) problems.push(`Listing ${l.key}: minimum order > total`);
        if (l.status === "SOLD" && l.avail !== 0) problems.push(`Listing ${l.key}: SOLD must have 0 available`);
        if (l.status === "PUBLISHED" && l.avail <= 0) problems.push(`Listing ${l.key}: PUBLISHED with nothing available`);
        if (l.status === "PUBLISHED" && (cat?.eligibility === "PROHIBITED" || cat?.isActive === false))
            problems.push(`Listing ${l.key}: published in a prohibited/disabled category`);
        if (l.avail > l.total - (approvedByListing.get(l.key) || 0))
            problems.push(`Listing ${l.key}: available quantity ignores approved requests`);
        if (!governorateOf[l.city]) problems.push(`Listing ${l.key}: no governorate for city ${l.city}`);
    }
    for (const p of purchaseRequests) {
        const l = need(lst, p.listing, "listing"), b = need(usr, p.buyer, "buyer");
        if (b.company === l.co) problems.push(`Request ${p.key}: buyer belongs to the seller company`);
        if (l.moq != null && p.qty < l.moq) problems.push(`Request ${p.key}: quantity below minimum order`);
        if (p.qty > l.total) problems.push(`Request ${p.key}: quantity above total`);
        if (p.responder && usr.get(p.responder)?.company !== l.co) problems.push(`Request ${p.key}: responder not in seller company`);
        const responded = ["APPROVED", "REJECTED", "PRICE_CHANGE_PENDING"].includes(p.status);
        if (responded !== Boolean(p.responder)) problems.push(`Request ${p.key}: responder does not match status`);
        if (p.status === "APPROVED" && p.agreed !== p.priceAtReq) problems.push(`Request ${p.key}: approved price must equal requested price`);
    }
    for (const d of documents) { need(lst, d.listing, "listing"); if (d.reviewer) need(sup, d.reviewer, "support member"); }
    for (const r of reviews) { need(lst, r.listing, "listing"); if (r.reviewer) need(sup, r.reviewer, "support member"); }
    for (const h of extraHistory) { need(lst, h.listing, "listing"); need(usr, h.by, "user"); }
    for (const i of invitations) {
        const sender = need(usr, i.from, "sender");
        if (!ROLE_NAMES.includes(i.role)) problems.push(`Invitation ${i.key}: invalid role`);
        if (sender.company == null) problems.push(`Invitation ${i.key}: sender has no company`);
    }
    return problems;
}

// ------------------------------------------------------------------ 2. Safety checks against the real database
async function safetyChecks() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("NODE_ENV is 'production'. This test seed refuses to run on production.");
    }
    // A phone number that belongs to someone else would make the upsert fail halfway; catch it now.
    const emails = [...users.map((u) => u.email), ...companies.map((c) => c.email)];
    const clashUsers = await prisma.user.findMany({
        where: { phone: { in: users.map((u) => u.phone) }, email: { notIn: emails } }, select: { email: true, phone: true },
    });
    const clashCompanies = await prisma.company.findMany({
        where: { phone: { in: companies.map((c) => c.phone) }, email: { notIn: emails } }, select: { email: true, phone: true },
    });
    if (clashUsers.length || clashCompanies.length) {
        throw new Error(
            "Some test phone numbers are already used by other (real) records. Nothing was written.\n" +
            [...clashUsers, ...clashCompanies].map((x) => `  ${x.phone} -> ${x.email}`).join("\n")
        );
    }
}

function describeTarget() {
    try {
        const u = new URL(process.env.DATABASE_URL);
        return `${u.hostname}:${u.port || "5432"}${u.pathname}`;
    } catch {
        return "(could not read DATABASE_URL)";
    }
}

async function confirm() {
    if (process.argv.includes("--yes")) return;
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log(`\nThis will ADD/UPDATE test data in database: ${describeTarget()}`);
    console.log("Nothing will be deleted. Existing real data is not touched.");
    const answer = (await rl.question("Type 'yes' to continue: ")).trim().toLowerCase();
    rl.close();
    if (answer !== "yes") { console.log("Cancelled. Nothing was written."); process.exit(0); }
}

// ------------------------------------------------------------------ 3. Seed
const main = async () => {
    const problems = validate();
    if (problems.length) throw new Error("Test data is inconsistent:\n - " + problems.join("\n - "));
    await safetyChecks();
    await confirm();

    const passwordHash = await bcryptjs.hash(TEST_PASSWORD, 10);
    const ids = { company: {}, user: {}, support: {}, category: {}, listing: {} };

    // Roles (same approach as prisma/seed.js)
    const role = {};
    for (const name of ROLE_NAMES) {
        role[name] = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    }

    // Support team
    for (const s of supportTeam) {
        const row = await prisma.supportTeam.upsert({
            where: { email: s.email },
            update: { name: s.name, password: passwordHash, isActive: s.isActive },
            create: { name: s.name, email: s.email, password: passwordHash, isActive: s.isActive },
        });
        ids.support[s.key] = row.id;
    }

    // Categories (parents first)
    const ordered = [...categories.filter((c) => !c.parent), ...categories.filter((c) => c.parent)];
    for (const c of ordered) {
        const data = {
            name: c.name, description: c.description ?? null,
            eligibility: c.eligibility ?? "ALLOWED", isActive: c.isActive ?? true,
            parentCategoryId: c.parent ? ids.category[c.parent] : null,
        };
        const id = uid(`category:${c.key}`);
        await prisma.materialCategory.upsert({ where: { id }, update: data, create: { id, ...data } });
        ids.category[c.key] = id;
    }

    // Companies
    for (const c of companies) {
        const data = {
            name: c.name, phone: c.phone, country: c.country, city: c.city, street: c.street,
            description: c.description, verificationStatus: c.verificationStatus, status: c.status,
        };
        const row = await prisma.company.upsert({
            where: { email: c.email }, update: data, create: { email: c.email, ...data },
        });
        ids.company[c.key] = row.id;
    }

    // Users (password is hashed; refresh/reset tokens are cleared so every run restores a clean state)
    for (const u of users) {
        const base = {
            name: u.name, phone: u.phone, password: passwordHash, status: u.status,
            refreshToken: null, verifyMailToken: null, resetPasswordToken: null, resetPasswordExpiresAt: null,
        };
        const roleRefs = u.roles.map((r) => ({ id: role[r].id }));
        const row = await prisma.user.upsert({
            where: { email: u.email },
            update: { ...base, company: { connect: { id: ids.company[u.company] } }, roles: { set: roleRefs } },
            create: { email: u.email, ...base, company: { connect: { id: ids.company[u.company] } }, roles: { connect: roleRefs } },
        });
        ids.user[u.key] = row.id;
    }

    // Invitations (raw tokens are in testData.js; only the sha256 hash is stored, like the real code)
    for (const i of invitations) {
        const id = uid(`invitation:${i.key}`);
        const sender = users.find((u) => u.key === i.from);
        const data = {
            email: i.email, token: sha256(inviteToken(i.token)), status: i.status,
            expiresAt: daysAhead(i.expDays), acceptedAt: i.status === "ACCEPTED" ? daysAgo(-i.acceptedDays) : null,
            companyId: ids.company[sender.company], invitedById: ids.user[i.from], roleId: role[i.role].id,
        };
        await prisma.invitation.upsert({ where: { id }, update: data, create: { id, ...data } });
    }

    // Listings + media + history + automatic reviews
    for (const l of listings) {
        const id = uid(`listing:${l.key}`);
        ids.listing[l.key] = id;
        const published = PUBLISHED_LIKE.includes(l.status);
        const createdAt = daysAgo(l.ago + (published ? 2 : 0));
        const data = {
            title: l.title, description: l.description, type: l.type, status: l.status,
            price: l.price, totalQuantity: l.total, availableQuantity: l.avail, minimumOrderQuantity: l.moq,
            unit: l.unit, condition: l.condition, storageRequirements: l.storage, defects: l.defects,
            specifications: l.specs ?? undefined, governorate: governorateOf[l.city], city: l.city, fullAddress: l.address,
            shippingResponsibility: l.ship, createdAt, publishedAt: published ? daysAgo(l.ago) : null,
            companyId: ids.company[l.co], createdById: ids.user[l.by], managerId: l.mgr ? ids.user[l.mgr] : null,
            categoryId: ids.category[l.cat],
        };
        await prisma.listing.upsert({ where: { id }, update: data, create: { id, ...data } });

        // media
        const media = [];
        for (let i = 1; i <= (l.img ?? 0); i++) media.push({ url: IMAGE_URL(l.key, i), type: "IMAGE" });
        for (let i = 1; i <= (l.vid ?? 0); i++) media.push({ url: VIDEO_URL, type: "VIDEO" });
        for (const [idx, m] of media.entries()) {
            const mid = uid(`media:${l.key}:${idx}`);
            const mdata = { url: m.url, type: m.type, displayOrder: idx, listingId: id };
            await prisma.listingMedia.upsert({ where: { id: mid }, update: mdata, create: { id: mid, ...mdata } });
        }

        // history (status steps are derived from the listing status)
        const actor = ids.user[l.mgr ?? l.by];
        const steps = [];
        if (l.status !== "DRAFT") steps.push({ k: "submit", by: ids.user[l.by], f: "status", o: "DRAFT", n: "PENDING_AI_REVIEW", r: null, at: daysAgo(l.ago + (published ? 1 : 0)) });
        if (published) steps.push({ k: "publish", by: actor, f: "status", o: "PENDING_AI_REVIEW", n: "PUBLISHED", r: null, at: daysAgo(l.ago) });
        if (l.status === "PENDING_MANUAL_REVIEW") steps.push({ k: "manual", by: actor, f: "status", o: "PENDING_AI_REVIEW", n: "PENDING_MANUAL_REVIEW", r: "Flagged by automatic review", at: daysAgo(l.ago - 0.5) });
        if (l.status === "REJECTED") steps.push({ k: "reject", by: actor, f: "status", o: "PENDING_AI_REVIEW", n: "REJECTED", r: "Prohibited material category", at: daysAgo(l.ago - 0.5) });
        if (l.status === "SOLD") steps.push({ k: "sold", by: actor, f: "status", o: "PUBLISHED", n: "SOLD", r: "All stock sold", at: daysAgo(Math.max(l.ago - 5, 1)) });
        if (l.status === "ARCHIVED") steps.push({ k: "archive", by: actor, f: "status", o: "PUBLISHED", n: "ARCHIVED", r: "Old stock removed by the seller", at: daysAgo(Math.max(l.ago - 30, 1)) });
        // PAUSED history comes from extraHistory (H-L11-pause)
        for (const s of steps) {
            const hid = uid(`history:${l.key}:${s.k}`);
            const hdata = { listingId: id, changedById: s.by, fieldName: s.f, oldValue: s.o, newValue: s.n, reason: s.r, createdAt: s.at };
            await prisma.listingHistory.upsert({ where: { id: hid }, update: hdata, create: { id: hid, ...hdata } });
        }

        // automatic review that passed (published / paused / sold / archived listings)
        if (published) {
            const rid = uid(`review:${l.key}:ai`);
            const rdata = { listingId: id, type: "AI", status: "PASSED", findings: "No issues found.", reason: null, reviewerId: null, createdAt: daysAgo(l.ago + 1) };
            await prisma.listingReview.upsert({ where: { id: rid }, update: rdata, create: { id: rid, ...rdata } });
        }
    }

    for (const h of extraHistory) {
        const hid = uid(`history:${h.key}`);
        const hdata = { listingId: ids.listing[h.listing], changedById: ids.user[h.by], fieldName: h.field, oldValue: h.old, newValue: h.new, reason: h.reason, createdAt: daysAgo(h.ago) };
        await prisma.listingHistory.upsert({ where: { id: hid }, update: hdata, create: { id: hid, ...hdata } });
    }

    for (const d of documents) {
        const did = uid(`document:${d.key}`);
        const reviewed = d.status !== "PENDING";
        const ddata = {
            listingId: ids.listing[d.listing], documentType: d.documentType,
            url: `https://example.com/seed-docs/${d.key.toLowerCase()}.pdf`, status: d.status,
            expiresAt: d.exp == null ? null : daysAhead(d.exp), reviewedAt: reviewed ? daysAgo(2) : null,
            reviewNotes: d.notes, reviewedById: d.reviewer ? ids.support[d.reviewer] : null,
        };
        await prisma.listingDocument.upsert({ where: { id: did }, update: ddata, create: { id: did, ...ddata } });
    }

    for (const r of reviews) {
        const rid = uid(`review:${r.key}`);
        const rdata = {
            listingId: ids.listing[r.listing], type: r.type, status: r.status, findings: r.findings, reason: r.reason,
            reviewerId: r.reviewer ? ids.support[r.reviewer] : null, createdAt: daysAgo(1),
        };
        await prisma.listingReview.upsert({ where: { id: rid }, update: rdata, create: { id: rid, ...rdata } });
    }

    // Purchase requests
    for (const p of purchaseRequests) {
        const pid = uid(`request:${p.key}`);
        const l = listings.find((x) => x.key === p.listing);
        const buyer = users.find((u) => u.key === p.buyer);
        const data = {
            requestedQuantity: p.qty, listingPriceAtRequest: p.priceAtReq, agreedUnitPrice: p.agreed ?? null,
            status: p.status, responseDeadline: daysAhead(p.dl), respondedAt: p.responder ? daysAgo(p.resp) : null,
            createdAt: daysAgo(p.ago), listingId: ids.listing[l.key], buyerCompanyId: ids.company[buyer.company],
            buyerUserId: ids.user[p.buyer], respondedById: p.responder ? ids.user[p.responder] : null,
        };
        await prisma.purchaseRequest.upsert({ where: { id: pid }, update: data, create: { id: pid, ...data } });
    }

    // ------------------------------------------------------------ 4. Verify what was saved
    const count = async (model, where) => prisma[model].count(where ? { where } : undefined);
    const emailList = users.map((u) => u.email);
    const checks = [];
    const check = (name, ok, detail = "") => checks.push({ name, ok, detail });

    const seededUsers = await prisma.user.findMany({ where: { email: { in: emailList } }, include: { roles: true, company: true } });
    check("all test users exist", seededUsers.length === users.length, `${seededUsers.length}/${users.length}`);
    let hashOk = 0;
    for (const u of seededUsers) if (u.password !== TEST_PASSWORD && (await bcryptjs.compare(TEST_PASSWORD, u.password))) hashOk++;
    check("passwords are bcrypt hashes of the test password", hashOk === users.length, `${hashOk}/${users.length}`);
    check("no plaintext passwords stored", seededUsers.every((u) => u.password.startsWith("$2")));
    check("no duplicate user emails", new Set(seededUsers.map((u) => u.email)).size === seededUsers.length);
    check("all seeded companies exist", (await count("company", { email: { in: companies.map((c) => c.email) } })) === companies.length);
    check("all listings exist", (await count("listing", { id: { in: Object.values(ids.listing) } })) === listings.length);
    check("all purchase requests exist", (await count("purchaseRequest", { id: { in: purchaseRequests.map((p) => uid(`request:${p.key}`)) } })) === purchaseRequests.length);
    check("all invitations exist", (await count("invitation", { id: { in: invitations.map((i) => uid(`invitation:${i.key}`)) } })) === invitations.length);
    const badRequests = await prisma.purchaseRequest.findMany({
        where: { id: { in: purchaseRequests.map((p) => uid(`request:${p.key}`)) } },
        include: { listing: true },
    });
    check("no request is for the buyer's own company listing", badRequests.every((r) => r.buyerCompanyId !== r.listing.companyId));
    check("every listing's available quantity <= total", (await prisma.listing.findMany({ where: { id: { in: Object.values(ids.listing) } } })).every((x) => Number(x.availableQuantity) <= Number(x.totalQuantity)));

    console.log("\nSeed completed.\n--------------------------------");
    console.log(`Companies: ${companies.length} | Users: ${users.length} | Support team: ${supportTeam.length} | Categories: ${categories.length}`);
    console.log(`Listings: ${listings.length} | Purchase requests: ${purchaseRequests.length} | Invitations: ${invitations.length}`);
    console.log("\nVerification:");
    for (const c of checks) console.log(`  ${c.ok ? "OK  " : "FAIL"} ${c.name}${c.detail ? " (" + c.detail + ")" : ""}`);
    console.log(`\nTest password for all seeded accounts: ${TEST_PASSWORD}`);
    if (checks.some((c) => !c.ok)) process.exitCode = 1;
};

main()
    .catch((error) => { console.error("Seed failed:", error.message ?? error); process.exitCode = 1; })
    .finally(async () => { await prisma.$disconnect(); });
