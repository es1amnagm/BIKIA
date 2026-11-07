// BIKIA – structured TEST data (fake companies, fake people, fake materials).
// Everything here is made up for testing. No real personal data.
// The data only uses tables/fields that exist in prisma/schema.prisma.

import { createHash } from "node:crypto";

// Test-only password for ALL seeded accounts (it is hashed with bcryptjs before saving).
export const TEST_PASSWORD = "Test@12345";

// Stable UUIDs: the same key always gives the same id, so re-running the seed
// updates the same rows instead of creating duplicates.
export const uid = (key) => {
    const h = createHash("sha1").update(`bikia-seed:${key}`).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

// Raw invitation tokens (the DB stores only the sha256 hash, like the real code does).
export const inviteToken = (name) => `seed-invite-${name}`;

export const ROLE_NAMES = ["OWNER", "ADMIN", "BUYER", "SELLER"];

// ---------------------------------------------------------------- Support team
export const supportTeam = [
    { key: "support1", name: "Nadia Fouad", email: "support.nadia@bikia.example", isActive: true },
    { key: "support2", name: "Hany Selim", email: "support.hany@bikia.example", isActive: false },
];

// ---------------------------------------------------------------- Categories
// parent = key of parent category. eligibility: ALLOWED | PROHIBITED
export const categories = [
    { key: "wood", name: "Wood", description: "Timber, boards and wood by-products" },
    { key: "hardwood", name: "Hardwood", parent: "wood", description: "Beech, oak, teak and other hardwoods" },
    { key: "plywood", name: "Plywood & MDF", parent: "wood", description: "Engineered wood boards" },
    { key: "wood-offcuts", name: "Wood Offcuts", parent: "wood", description: "Cut-offs and pallets" },

    { key: "leather", name: "Leather", description: "Natural and synthetic leather" },
    { key: "genuine-leather", name: "Genuine Leather", parent: "leather" },
    { key: "synthetic-leather", name: "Synthetic Leather", parent: "leather" },

    { key: "fabric", name: "Fabric & Textiles", description: "Rolls, remnants and textile waste" },
    { key: "cotton", name: "Cotton", parent: "fabric" },
    { key: "polyester", name: "Polyester & Blends", parent: "fabric" },

    { key: "metal", name: "Metals", description: "Ferrous and non-ferrous metals" },
    { key: "steel", name: "Steel", parent: "metal" },
    { key: "aluminum", name: "Aluminium", parent: "metal" },
    { key: "copper", name: "Copper", parent: "metal" },

    { key: "plastic", name: "Plastic", description: "Polymers, regrind and flakes" },
    { key: "hdpe", name: "HDPE", parent: "plastic" },
    { key: "pet", name: "PET", parent: "plastic" },

    { key: "glass", name: "Glass", description: "Panels and cullet" },
    { key: "paper", name: "Paper & Cardboard", description: "Rolls, bales and cartons" },
    { key: "rubber", name: "Rubber", description: "Rubber sheets and granules" },

    // Not allowed on the platform / disabled – useful for testing filters and rejections.
    { key: "hazardous", name: "Hazardous Chemicals", eligibility: "PROHIBITED", description: "Not allowed on BIKIA" },
    { key: "asbestos", name: "Asbestos-Containing Materials", eligibility: "PROHIBITED", description: "Not allowed on BIKIA" },
    { key: "ewaste", name: "Electronic Waste (disabled)", isActive: false, description: "Category switched off" },
];

// ---------------------------------------------------------------- Companies
// Phones are unique in the DB: companies use 20101200xxxx, users use 20111200xxxx.
export const companies = [
    // ---- sellers (all VERIFIED)
    { key: "nile-wood", name: "Nile Wood Industries", email: "info@nilewood.bikia.example", phone: "201012000001", city: "6th of October City", street: "Industrial Zone 2, Block 14", verificationStatus: "VERIFIED", status: "verified", description: "Furniture-grade timber supplier with surplus from export orders." },
    { key: "robbiki-leather", name: "Robbiki Leather Works", email: "info@robbikileather.bikia.example", phone: "201012000002", city: "Cairo", street: "Robbiki Leather City, Unit 22", verificationStatus: "VERIFIED", status: "verified", description: "Tannery and leather goods manufacturer in Robbiki." },
    { key: "mahalla-textiles", name: "El-Mahalla Textile Surplus", email: "sales@mahallatextile.bikia.example", phone: "201012000003", city: "El-Mahalla El-Kubra", street: "Spinning & Weaving Road 5", verificationStatus: "VERIFIED", status: "verified", description: "Fabric overruns, remnants and export surplus." },
    { key: "alex-steel", name: "Alexandria Steel & Metals", email: "contact@alexsteel.bikia.example", phone: "201012000004", city: "Alexandria", street: "El-Amreya Industrial Area, Plot 87", verificationStatus: "VERIFIED", status: "verified", description: "Steel, aluminium and copper offcuts and scrap." },
    { key: "tenth-plastics", name: "Tenth Ramadan Plastics", email: "hello@tenthplastics.bikia.example", phone: "201012000005", city: "10th of Ramadan City", street: "Zone B3, Factory 41", verificationStatus: "VERIFIED", status: "verified", description: "Plastic and rubber production surplus." },
    { key: "suez-glass", name: "Suez Gulf Glass", email: "info@suezglass.bikia.example", phone: "201012000006", city: "Ain Sokhna", street: "Sokhna Industrial Zone, Gate 3", verificationStatus: "VERIFIED", status: "verified", description: "Architectural glass and cullet." },
    { key: "shubra-paper", name: "Shubra Paper & Packaging", email: "orders@shubrapaper.bikia.example", phone: "201012000007", city: "Shubra El-Kheima", street: "El-Sharabia Industrial Street 12", verificationStatus: "VERIFIED", status: "verified", description: "Kraft paper, cartons and cardboard bales." },
    // ---- buyers
    { key: "cairo-furniture", name: "Cairo Furniture Workshop", email: "workshop@cairofurniture.bikia.example", phone: "201012000008", city: "Cairo", street: "Nasr City, Zone 7, Workshop 9", verificationStatus: "VERIFIED", status: "verified", description: "Custom furniture workshop looking for timber and leather." },
    { key: "damietta-furniture", name: "Damietta Modern Furniture", email: "info@damiettamodern.bikia.example", phone: "201012000009", city: "Damietta", street: "New Damietta Furniture City, Block 6", verificationStatus: "VERIFIED", status: "verified", description: "Furniture manufacturer buying wood, fabric and foam." },
    { key: "giza-recycling", name: "Giza Recycling Hub", email: "team@gizarecycling.bikia.example", phone: "201012000010", city: "Haram", street: "Recycling Park, Warehouse 4", verificationStatus: "VERIFIED", status: "verified", description: "Recycler of metals, plastics, glass and paper." },
    // ---- companies in other states (for testing account/verification states)
    { key: "mansoura-pack", name: "Mansoura Packaging Co.", email: "info@mansourapack.bikia.example", phone: "201012000011", city: "Mansoura", street: "El-Gomhoria Street 30", verificationStatus: "PENDING", status: "unverified", description: "Packaging company waiting for verification." },
    { key: "aswan-crafts", name: "Aswan Handicrafts Workshop", email: "aswan.crafts@bikia.example", phone: "201012000012", city: "Aswan", street: "Souq Street 3", verificationStatus: "NOT_SUBMITTED", status: "unverified", description: null },
    { key: "assiut-rubber", name: "Assiut Rubber Trading", email: "info@assiutrubber.bikia.example", phone: "201012000013", city: "Assiut", street: "Industrial Area, Shop 18", verificationStatus: "REJECTED", status: "unverified", description: "Verification was rejected (documents unclear)." },
    { key: "old-factory", name: "Old Delta Factory", email: "old.factory@bikia.example", phone: "201012000014", city: "Mansoura", street: "Old Industrial Road 1", verificationStatus: "NOT_SUBMITTED", status: "INACTIVE", description: "Closed company (inactive)." },
].map((c) => ({ country: "Egypt", ...c }));

// Governorate of each company city (used by listings).
export const governorateOf = {
    "6th of October City": "Giza", Cairo: "Cairo", "El-Mahalla El-Kubra": "Gharbia", Alexandria: "Alexandria",
    "10th of Ramadan City": "Sharqia", "Ain Sokhna": "Suez", "Shubra El-Kheima": "Qalyubia",
};

// ---------------------------------------------------------------- Users
// status: ACTIVE | PENDING | INACTIVE.  roles: OWNER | ADMIN | BUYER | SELLER
export const users = [
    // Nile Wood
    { key: "nilewood-owner", name: "Ahmed Mostafa", email: "owner.nilewood@bikia.example", phone: "201112000001", company: "nile-wood", roles: ["OWNER"] },
    { key: "nilewood-admin", name: "Mona Adel", email: "admin.nilewood@bikia.example", phone: "201112000002", company: "nile-wood", roles: ["ADMIN"] },
    { key: "nilewood-seller", name: "Khaled Ibrahim", email: "seller.nilewood@bikia.example", phone: "201112000003", company: "nile-wood", roles: ["SELLER"] },
    // Robbiki Leather (owner has two roles)
    { key: "robbiki-owner", name: "Hassan El-Sayed", email: "owner.robbiki@bikia.example", phone: "201112000004", company: "robbiki-leather", roles: ["OWNER", "SELLER"] },
    { key: "robbiki-seller", name: "Nourhan Salah", email: "seller.robbiki@bikia.example", phone: "201112000005", company: "robbiki-leather", roles: ["SELLER"] },
    // Mahalla Textiles
    { key: "mahalla-owner", name: "Mahmoud Fathy", email: "owner.mahalla@bikia.example", phone: "201112000006", company: "mahalla-textiles", roles: ["OWNER"] },
    { key: "mahalla-seller", name: "Eman Gaber", email: "seller.mahalla@bikia.example", phone: "201112000007", company: "mahalla-textiles", roles: ["SELLER"] },
    // Alexandria Steel
    { key: "alexsteel-owner", name: "Tarek Abdelrahman", email: "owner.alexsteel@bikia.example", phone: "201112000008", company: "alex-steel", roles: ["OWNER"] },
    { key: "alexsteel-admin", name: "Sherif Nabil", email: "admin.alexsteel@bikia.example", phone: "201112000009", company: "alex-steel", roles: ["ADMIN"] },
    { key: "alexsteel-seller", name: "Yasmin Hosny", email: "seller.alexsteel@bikia.example", phone: "201112000010", company: "alex-steel", roles: ["SELLER"] },
    // Tenth Ramadan Plastics
    { key: "plastics-owner", name: "Omar Farouk", email: "owner.plastics@bikia.example", phone: "201112000011", company: "tenth-plastics", roles: ["OWNER"] },
    { key: "plastics-seller", name: "Heba Lotfy", email: "seller.plastics@bikia.example", phone: "201112000012", company: "tenth-plastics", roles: ["SELLER"] },
    // Suez Glass
    { key: "glass-owner", name: "Ali Rashad", email: "owner.glass@bikia.example", phone: "201112000013", company: "suez-glass", roles: ["OWNER"] },
    // Shubra Paper
    { key: "paper-owner", name: "Samir Anwar", email: "owner.paper@bikia.example", phone: "201112000014", company: "shubra-paper", roles: ["OWNER"] },
    { key: "paper-seller", name: "Dina Magdy", email: "seller.paper@bikia.example", phone: "201112000015", company: "shubra-paper", roles: ["SELLER"] },
    // Buyers
    { key: "cairofurn-owner", name: "Mostafa Kamal", email: "owner.cairofurniture@bikia.example", phone: "201112000016", company: "cairo-furniture", roles: ["OWNER"] },
    { key: "cairofurn-buyer", name: "Rania Zaki", email: "buyer.cairofurniture@bikia.example", phone: "201112000017", company: "cairo-furniture", roles: ["BUYER"] },
    { key: "damietta-owner", name: "Ibrahim Shawky", email: "owner.damietta@bikia.example", phone: "201112000018", company: "damietta-furniture", roles: ["OWNER"] },
    { key: "damietta-buyer", name: "Salma Raafat", email: "buyer.damietta@bikia.example", phone: "201112000019", company: "damietta-furniture", roles: ["BUYER"] },
    { key: "giza-owner", name: "Karim Helmy", email: "owner.gizarecycling@bikia.example", phone: "201112000020", company: "giza-recycling", roles: ["OWNER", "BUYER"] },
    { key: "giza-buyer", name: "Laila Mounir", email: "buyer.gizarecycling@bikia.example", phone: "201112000021", company: "giza-recycling", roles: ["BUYER"] },
    // Other account states
    { key: "mansoura-owner", name: "Waleed Sobhy", email: "owner.mansoura@bikia.example", phone: "201112000022", company: "mansoura-pack", roles: ["OWNER"], status: "PENDING" },
    { key: "aswan-owner", name: "Fatma Othman", email: "owner.aswan@bikia.example", phone: "201112000023", company: "aswan-crafts", roles: ["OWNER"], status: "PENDING" },
    { key: "assiut-owner", name: "Gamal Desouky", email: "owner.assiut@bikia.example", phone: "201112000024", company: "assiut-rubber", roles: ["OWNER"] },
    { key: "oldfactory-owner", name: "Reda Hegazy", email: "owner.oldfactory@bikia.example", phone: "201112000025", company: "old-factory", roles: ["OWNER"], status: "INACTIVE" },
].map((u) => ({ status: "ACTIVE", ...u }));

// ---------------------------------------------------------------- Listings
// price = price per unit (EGP). by = creator user key. mgr = manager user key (or null).
// ago = days since created. img/vid = number of images / videos to attach.
const img = (n) => n;
export const listings = [
    // ===== Wood – Nile Wood Industries (Giza)
    { key: "L01", co: "nile-wood", by: "nilewood-seller", mgr: "nilewood-owner", cat: "hardwood", type: "FIXED", status: "PUBLISHED", ago: 40,
      title: "Beech hardwood planks – 40mm, kiln dried", price: 18500, total: 40, avail: 28, moq: 2, unit: "m3", condition: "Like new – kiln dried",
      description: "Surplus beech planks from a cancelled export order. Straight grain, moisture content around 8%, ready for furniture making.",
      storage: "Keep dry and off the ground", defects: null, specs: { species: "Beech", thicknessMm: 40, moisturePercent: 8 },
      city: "6th of October City", address: "Industrial Zone 2, Block 14, 6th of October City", ship: "ANY", img: 3 },
    { key: "L02", co: "nile-wood", by: "nilewood-seller", mgr: null, cat: "plywood", type: "FIXED", status: "PUBLISHED", ago: 33,
      title: "MDF board offcuts, mixed sizes", price: 6.5, total: 5000, avail: 5000, moq: 100, unit: "kg", condition: "Offcuts",
      description: "Mixed MDF offcuts from daily cutting. Good for small furniture parts, crafts and shelving.",
      storage: null, defects: "Some edges chipped", specs: { thicknessMm: [12, 16, 18] },
      city: "6th of October City", address: "Industrial Zone 2, Block 14, 6th of October City", ship: "BUYER", img: 2 },
    { key: "L03", co: "nile-wood", by: "nilewood-owner", mgr: "nilewood-admin", cat: "plywood", type: "FIXED", status: "PUBLISHED", ago: 25,
      title: "Plywood 18mm sheets (1220 x 2440)", price: 650, total: 300, avail: 120, moq: 10, unit: "sheet", condition: "New – unused",
      description: "Unused 18mm birch plywood sheets, leftover from a finished project. Seller can deliver within Greater Cairo.",
      storage: "Store flat, away from moisture", defects: null, specs: { thicknessMm: 18, sizeMm: "1220x2440", grade: "B/BB" },
      city: "6th of October City", address: "Industrial Zone 2, Block 14, 6th of October City", ship: "SELLER", img: 3 },
    { key: "L04", co: "nile-wood", by: "nilewood-seller", mgr: "nilewood-owner", cat: "hardwood", type: "DYNAMIC", status: "PUBLISHED", ago: 12,
      title: "Oak veneer rolls – surplus from export order", price: 2400, total: 60, avail: 60, moq: 5, unit: "roll", condition: "New – unused",
      description: "Natural oak veneer rolls, 0.6mm. DYNAMIC listing type (behaviour not defined in the current backend code).",
      storage: "Cool, dry place", defects: null, specs: { species: "Oak", thicknessMm: 0.6 },
      city: "6th of October City", address: "Industrial Zone 2, Block 14, 6th of October City", ship: "ANY", img: 3, vid: 1 },
    { key: "L05", co: "nile-wood", by: "nilewood-seller", mgr: "nilewood-owner", cat: "hardwood", type: "FIXED", status: "DRAFT", ago: 4,
      title: "Teak flooring boards (draft)", price: 950, total: 120, avail: 120, moq: null, unit: "m2", condition: "Used – good",
      description: "Draft listing: reclaimed teak flooring. Photos and storage details still missing.",
      storage: null, defects: null, specs: null,
      city: "6th of October City", address: "Industrial Zone 2, Block 14, 6th of October City", ship: "ANY", img: 0 },
    { key: "L06", co: "nile-wood", by: "nilewood-seller", mgr: "nilewood-owner", cat: "wood-offcuts", type: "FIXED", status: "SOLD", ago: 70,
      title: "Pine pallets lot (EUR grade)", price: 140, total: 200, avail: 0, moq: 20, unit: "pallet", condition: "Used – good",
      description: "Standard EUR pallets, heat treated. Entire lot sold.",
      storage: null, defects: null, specs: { grade: "EUR", heatTreated: true },
      city: "6th of October City", address: "Industrial Zone 2, Block 14, 6th of October City", ship: "BUYER", img: 2 },

    // ===== Leather – Robbiki Leather Works (Cairo)
    { key: "L07", co: "robbiki-leather", by: "robbiki-seller", mgr: "robbiki-owner", cat: "genuine-leather", type: "FIXED", status: "PUBLISHED", ago: 28,
      title: "Full-grain cow leather hides – brown", price: 650, total: 800, avail: 520, moq: 20, unit: "m2", condition: "New – unused",
      description: "Vegetable-tanned full-grain cow hides, 1.4–1.6mm. Suitable for furniture upholstery and bags.",
      storage: "Roll loosely, avoid direct sunlight", defects: "Natural scars on some hides", specs: { thicknessMm: "1.4-1.6", tanning: "vegetable", colour: "Brown" },
      city: "Cairo", address: "Robbiki Leather City, Unit 22, Cairo", ship: "ANY", img: 3 },
    { key: "L08", co: "robbiki-leather", by: "robbiki-seller", mgr: "robbiki-owner", cat: "synthetic-leather", type: "FIXED", status: "PUBLISHED", ago: 21,
      title: "Synthetic leather (PU) rolls – black, 1.4m wide", price: 85, total: 3000, avail: 3000, moq: 50, unit: "meter", condition: "New – unused",
      description: "PU-coated fabric rolls, black, smooth finish. Production overrun.",
      storage: "Store rolls upright", defects: "Minor edge marks on 3 rolls", specs: { widthM: 1.4, colour: "Black" },
      city: "Cairo", address: "Robbiki Leather City, Unit 22, Cairo", ship: "ANY", img: 2 },
    { key: "L09", co: "robbiki-leather", by: "robbiki-owner", mgr: "robbiki-owner", cat: "genuine-leather", type: "FIXED", status: "PUBLISHED", ago: 55,
      title: "Leather scraps & trimmings for small goods", price: 38, total: 600, avail: 410, moq: 10, unit: "kg", condition: "Offcuts",
      description: "Assorted leather trimmings. Good for wallets, key holders and craft work.",
      storage: null, defects: "Mixed colours and thickness", specs: null,
      city: "Cairo", address: "Robbiki Leather City, Unit 22, Cairo", ship: "BUYER", img: 2 },
    { key: "L10", co: "robbiki-leather", by: "robbiki-seller", mgr: "robbiki-owner", cat: "genuine-leather", type: "FIXED", status: "PENDING_AI_REVIEW", ago: 2,
      title: "Goat leather sheets – tanned, assorted colours", price: 300, total: 150, avail: 150, moq: 10, unit: "m2", condition: "New – unused",
      description: "Soft tanned goat leather in six colours. Waiting for automatic review.",
      storage: null, defects: null, specs: { colours: 6 },
      city: "Cairo", address: "Robbiki Leather City, Unit 22, Cairo", ship: "ANY", img: 1 },
    { key: "L11", co: "robbiki-leather", by: "robbiki-seller", mgr: "robbiki-owner", cat: "genuine-leather", type: "FIXED", status: "PAUSED", ago: 48,
      title: "Patent leather lot – red and black", price: 520, total: 90, avail: 40, moq: 5, unit: "m2", condition: "New – unused",
      description: "Patent leather lot. Paused by the seller while stock is being recounted.",
      storage: null, defects: null, specs: null,
      city: "Cairo", address: "Robbiki Leather City, Unit 22, Cairo", ship: "ANY", img: 2 },

    // ===== Fabric – El-Mahalla Textile Surplus (Gharbia)
    { key: "L12", co: "mahalla-textiles", by: "mahalla-seller", mgr: "mahalla-owner", cat: "cotton", type: "FIXED", status: "PUBLISHED", ago: 36,
      title: "Cotton fabric rolls – white, 180 gsm", price: 42, total: 12000, avail: 9000, moq: 200, unit: "meter", condition: "New – unused",
      description: "100% cotton, plain weave, 180 gsm, 150 cm wide. Bleached white. Export overrun.",
      storage: "Dry storage, keep rolls wrapped", defects: null, specs: { gsm: 180, widthCm: 150, composition: "100% cotton" },
      city: "El-Mahalla El-Kubra", address: "Spinning & Weaving Road 5, El-Mahalla El-Kubra", ship: "ANY", img: 3 },
    { key: "L13", co: "mahalla-textiles", by: "mahalla-seller", mgr: "mahalla-owner", cat: "polyester", type: "DYNAMIC", status: "PUBLISHED", ago: 15,
      title: "Polyester blend fabric – export overruns", price: 30, total: 8000, avail: 8000, moq: 500, unit: "meter", condition: "New – unused",
      description: "Polyester/viscose blend in neutral colours. DYNAMIC listing type (behaviour not defined in the current backend code).",
      storage: null, defects: null, specs: { composition: "65% polyester / 35% viscose" },
      city: "El-Mahalla El-Kubra", address: "Spinning & Weaving Road 5, El-Mahalla El-Kubra", ship: "ANY", img: 2 },
    { key: "L14", co: "mahalla-textiles", by: "mahalla-owner", mgr: "mahalla-owner", cat: "cotton", type: "FIXED", status: "PUBLISHED", ago: 60,
      title: "Denim fabric ends (remnants)", price: 55, total: 2500, avail: 1800, moq: 50, unit: "kg", condition: "Remnants",
      description: "Denim remnants sold by weight. Different washes and weights.",
      storage: null, defects: "Lengths vary from 1m to 8m", specs: null,
      city: "El-Mahalla El-Kubra", address: "Spinning & Weaving Road 5, El-Mahalla El-Kubra", ship: "BUYER", img: 2 },
    { key: "L15", co: "mahalla-textiles", by: "mahalla-seller", mgr: "mahalla-owner", cat: "fabric", type: "FIXED", status: "PENDING_MANUAL_REVIEW", ago: 3,
      title: "Mixed textile waste – 10 ton lot", price: 9.5, total: 10000, avail: 10000, moq: 1000, unit: "kg", condition: "Scrap",
      description: "Mixed textile waste for recycling. Flagged by automatic review, waiting for a support team member.",
      storage: null, defects: "Mixed composition, may include stained pieces", specs: null,
      city: "El-Mahalla El-Kubra", address: "Spinning & Weaving Road 5, El-Mahalla El-Kubra", ship: "BUYER", img: 0 },
    { key: "L31", co: "mahalla-textiles", by: "mahalla-seller", mgr: "mahalla-owner", cat: "fabric", type: "FIXED", status: "PUBLISHED", ago: 9,
      title: "Premium assorted export-quality cotton and linen blend fabric remnants from three discontinued seasonal collections – suitable for upholstery, bags, cushions and small-batch garments",
      price: 120, total: 1500, avail: 1500, moq: 25, unit: "meter", condition: "New – unused",
      description: "Very long text on purpose (for testing long titles and descriptions on small screens). This lot contains remnants from three discontinued seasonal collections: natural linen blends, washed cotton, and printed cotton twill. Every roll is labelled with its length and composition. Colours include sand, olive, navy, terracotta, ivory and charcoal. Fabrics were never cut for production and were stored in a climate-controlled warehouse. Buyers can request swatches before ordering. Sample cuts can be collected from the factory in El-Mahalla on working days between 9am and 3pm. Larger orders may be split into several deliveries if needed.",
      storage: "Keep away from humidity and direct sunlight", defects: null, specs: { composition: "Linen/cotton blends", collections: 3 },
      city: "El-Mahalla El-Kubra", address: "Spinning & Weaving Road 5, El-Mahalla El-Kubra", ship: "ANY", img: 4 },

    // ===== Metals – Alexandria Steel & Metals
    { key: "L16", co: "alex-steel", by: "alexsteel-seller", mgr: "alexsteel-owner", cat: "steel", type: "FIXED", status: "PUBLISHED", ago: 45,
      title: "Steel sheet offcuts 2–6 mm", price: 22, total: 20000, avail: 14500, moq: 500, unit: "kg", condition: "Scrap – clean",
      description: "Clean mild-steel offcuts from laser cutting. No coating, light surface rust only.",
      storage: "Outdoor yard, covered", defects: "Light surface rust", specs: { grade: "S235", thicknessMm: "2-6" },
      city: "Alexandria", address: "El-Amreya Industrial Area, Plot 87, Alexandria", ship: "BUYER", img: 3 },
    { key: "L17", co: "alex-steel", by: "alexsteel-seller", mgr: "alexsteel-admin", cat: "aluminum", type: "FIXED", status: "PUBLISHED", ago: 18,
      title: "Aluminium profiles – extrusion surplus", price: 95, total: 3500, avail: 3000, moq: 100, unit: "kg", condition: "New – unused",
      description: "6063 aluminium profiles in standard lengths, anodised silver.",
      storage: null, defects: null, specs: { alloy: "6063", finish: "Anodised silver", lengthM: 6 },
      city: "Alexandria", address: "El-Amreya Industrial Area, Plot 87, Alexandria", ship: "ANY", img: 3 },
    { key: "L18", co: "alex-steel", by: "alexsteel-seller", mgr: "alexsteel-owner", cat: "copper", type: "DYNAMIC", status: "PUBLISHED", ago: 6,
      title: "Copper wire scrap – stripped, bright", price: 410, total: 900, avail: 900, moq: 25, unit: "kg", condition: "Scrap – clean",
      description: "Stripped bright copper wire. DYNAMIC listing type (behaviour not defined in the current backend code).",
      storage: "Indoor", defects: null, specs: { purityPercent: 99 },
      city: "Alexandria", address: "El-Amreya Industrial Area, Plot 87, Alexandria", ship: "ANY", img: 2 },
    { key: "L19", co: "alex-steel", by: "alexsteel-owner", mgr: "alexsteel-owner", cat: "steel", type: "FIXED", status: "PUBLISHED", ago: 80,
      title: "Galvanized pipes 2 inch, 6 m", price: 780, total: 450, avail: 450, moq: null, unit: "piece", condition: "New – unused",
      description: "No minimum order. Galvanized steel pipes, 2 inch, 6 metres each.",
      storage: null, defects: null, specs: { diameterInch: 2, lengthM: 6 },
      city: "Alexandria", address: "El-Amreya Industrial Area, Plot 87, Alexandria", ship: "SELLER", img: 1 },
    { key: "L20", co: "alex-steel", by: "alexsteel-seller", mgr: "alexsteel-owner", cat: "steel", type: "FIXED", status: "SOLD", ago: 90,
      title: "Stainless steel 304 coils", price: 118, total: 4000, avail: 0, moq: 500, unit: "kg", condition: "New – unused",
      description: "Stainless 304 coils, 1.2mm. Sold out to two buyers.",
      storage: null, defects: null, specs: { grade: "304", thicknessMm: 1.2 },
      city: "Alexandria", address: "El-Amreya Industrial Area, Plot 87, Alexandria", ship: "ANY", img: 2 },
    { key: "L21", co: "alex-steel", by: "alexsteel-seller", mgr: "alexsteel-owner", cat: "steel", type: "FIXED", status: "ARCHIVED", ago: 120,
      title: "Cast iron fittings (old stock)", price: 30, total: 1200, avail: 1200, moq: 50, unit: "kg", condition: "Used – fair",
      description: "Old stock cast iron fittings. Archived by the seller.",
      storage: null, defects: "Surface rust", specs: null,
      city: "Alexandria", address: "El-Amreya Industrial Area, Plot 87, Alexandria", ship: "BUYER", img: 1 },

    // ===== Plastic & Rubber – Tenth Ramadan Plastics
    { key: "L22", co: "tenth-plastics", by: "plastics-seller", mgr: "plastics-owner", cat: "hdpe", type: "FIXED", status: "PUBLISHED", ago: 30,
      title: "HDPE regrind – natural, clean", price: 14, total: 15000, avail: 11000, moq: 500, unit: "kg", condition: "Recycled – clean",
      description: "Natural HDPE regrind from blow-moulding scrap. Low contamination, ready for extrusion.",
      storage: "Indoor, bagged", defects: null, specs: { meltIndex: "0.3", colour: "Natural" },
      city: "10th of Ramadan City", address: "Zone B3, Factory 41, 10th of Ramadan City", ship: "ANY", img: 3 },
    { key: "L23", co: "tenth-plastics", by: "plastics-seller", mgr: null, cat: "pet", type: "FIXED", status: "PUBLISHED", ago: 14,
      title: "PET bottle flakes – washed", price: 17.5, total: 8000, avail: 8000, moq: 250, unit: "kg", condition: "Recycled – clean",
      description: "Washed clear PET flakes, hot-washed and dried.",
      storage: null, defects: null, specs: { colour: "Clear" },
      city: "10th of Ramadan City", address: "Zone B3, Factory 41, 10th of Ramadan City", ship: "BUYER", img: 2 },
    { key: "L24", co: "tenth-plastics", by: "plastics-owner", mgr: "plastics-owner", cat: "rubber", type: "FIXED", status: "PUBLISHED", ago: 22,
      title: "Rubber sheets 5 mm – production surplus", price: 55, total: 600, avail: 380, moq: 20, unit: "m2", condition: "New – unused",
      description: "SBR rubber sheets, 5mm, black. Good for flooring, gaskets and mats.",
      storage: null, defects: null, specs: { type: "SBR", thicknessMm: 5 },
      city: "10th of Ramadan City", address: "Zone B3, Factory 41, 10th of Ramadan City", ship: "ANY", img: 2 },
    { key: "L25", co: "tenth-plastics", by: "plastics-seller", mgr: "plastics-owner", cat: "hazardous", type: "FIXED", status: "REJECTED", ago: 10,
      title: "Empty chemical drums – 200 L", price: 250, total: 80, avail: 80, moq: 5, unit: "drum", condition: "Used – fair",
      description: "Empty 200L drums that previously contained industrial solvents. Rejected because the category is prohibited.",
      storage: null, defects: "Chemical residue possible", specs: null,
      city: "10th of Ramadan City", address: "Zone B3, Factory 41, 10th of Ramadan City", ship: "BUYER", img: 1 },

    // ===== Glass – Suez Gulf Glass
    { key: "L26", co: "suez-glass", by: "glass-owner", mgr: "glass-owner", cat: "glass", type: "FIXED", status: "PUBLISHED", ago: 19,
      title: "Tempered glass panels 10 mm – cancelled project", price: 890, total: 140, avail: 140, moq: 10, unit: "m2", condition: "New – unused",
      description: "Clear tempered glass, 10mm, standard sizes. Project was cancelled before installation.",
      storage: "Vertical racks only", defects: "Two panels with corner chips", specs: { thicknessMm: 10, type: "Tempered" },
      city: "Ain Sokhna", address: "Sokhna Industrial Zone, Gate 3, Ain Sokhna", ship: "BUYER", img: 2, vid: 1 },
    { key: "L27", co: "suez-glass", by: "glass-owner", mgr: "glass-owner", cat: "glass", type: "FIXED", status: "PUBLISHED", ago: 52,
      title: "Cullet – clear glass for recycling", price: 3.2, total: 50000, avail: 50000, moq: 2000, unit: "kg", condition: "Scrap – clean",
      description: "Crushed clear glass, sorted and washed. (No photos on purpose – tests the empty-image state.)",
      storage: null, defects: null, specs: null,
      city: "Ain Sokhna", address: "Sokhna Industrial Zone, Gate 3, Ain Sokhna", ship: "BUYER", img: 0 },

    // ===== Paper – Shubra Paper & Packaging
    { key: "L28", co: "shubra-paper", by: "paper-seller", mgr: "paper-owner", cat: "paper", type: "FIXED", status: "PUBLISHED", ago: 27,
      title: "Kraft paper rolls 120 gsm", price: 21, total: 7000, avail: 5200, moq: 300, unit: "kg", condition: "New – unused",
      description: "Brown kraft paper, 120 gsm, 100 cm wide rolls.",
      storage: "Dry storage", defects: null, specs: { gsm: 120, widthCm: 100 },
      city: "Shubra El-Kheima", address: "El-Sharabia Industrial Street 12, Shubra El-Kheima", ship: "ANY", img: 2 },
    { key: "L29", co: "shubra-paper", by: "paper-owner", mgr: "paper-owner", cat: "paper", type: "FIXED", status: "PUBLISHED", ago: 7,
      title: "Corrugated cardboard bales", price: 4.8, total: 25000, avail: 25000, moq: 1000, unit: "kg", condition: "Recycled – clean",
      description: "Pressed cardboard bales, about 400 kg each.",
      storage: null, defects: null, specs: { baleWeightKg: 400 },
      city: "Shubra El-Kheima", address: "El-Sharabia Industrial Street 12, Shubra El-Kheima", ship: "BUYER", img: 2 },
    { key: "L30", co: "shubra-paper", by: "paper-seller", mgr: "paper-owner", cat: "paper", type: "FIXED", status: "DRAFT", ago: 1,
      title: "ورق كرافت بنى – رولات للتغليف", price: 20, total: 3000, avail: 3000, moq: 100, unit: "kg", condition: "New – unused",
      description: "مسودة بالعربى لاختبار اتجاه الكتابة من اليمين لليسار. ورق كرافت بنى مناسب للتغليف والطباعة.",
      storage: null, defects: null, specs: null,
      city: "Shubra El-Kheima", address: "El-Sharabia Industrial Street 12, Shubra El-Kheima", ship: "ANY", img: 0 },
];

// ---------------------------------------------------------------- Listing documents
// documentType is a free string in the schema; the names below are only examples.
// reviewer: support key or null.  exp = days from now (negative = already expired)
export const documents = [
    { key: "D01", listing: "L02", documentType: "ORIGIN_CERTIFICATE", status: "APPROVED", reviewer: "support1", exp: null, notes: "Matches the listing." },
    { key: "D02", listing: "L16", documentType: "QUALITY_CERTIFICATE", status: "APPROVED", reviewer: "support1", exp: 300, notes: "Valid." },
    { key: "D03", listing: "L16", documentType: "MATERIAL_SAFETY_DATA_SHEET", status: "PENDING", reviewer: null, exp: null, notes: null },
    { key: "D04", listing: "L18", documentType: "QUALITY_CERTIFICATE", status: "EXPIRED", reviewer: "support1", exp: -20, notes: "Certificate expired, new one required." },
    { key: "D05", listing: "L22", documentType: "MATERIAL_SAFETY_DATA_SHEET", status: "APPROVED", reviewer: "support2", exp: 200, notes: null },
    { key: "D06", listing: "L25", documentType: "MATERIAL_SAFETY_DATA_SHEET", status: "REJECTED", reviewer: "support1", exp: null, notes: "Chemical residues are not documented." },
    { key: "D07", listing: "L26", documentType: "COMMERCIAL_INVOICE", status: "PENDING", reviewer: null, exp: null, notes: null },
];

// ---------------------------------------------------------------- Listing reviews
// Extra reviews. (PASSED AI reviews for published/paused/sold/archived listings are generated by the seed script.)
export const reviews = [
    { key: "R-L05", listing: "L05", type: "MANUAL", status: "NEEDS_CHANGES", reviewer: "support1", findings: "Photos and storage details are missing.", reason: "Please add at least 2 photos and storage requirements." },
    { key: "R-L15", listing: "L15", type: "AI", status: "FLAGGED", reviewer: null, findings: "Mixed composition; possible contamination in the description.", reason: null },
    { key: "R-L25a", listing: "L25", type: "AI", status: "FLAGGED", reviewer: null, findings: "Category is marked as PROHIBITED.", reason: null },
    { key: "R-L25b", listing: "L25", type: "MANUAL", status: "REJECTED", reviewer: "support1", findings: "Hazardous category is not allowed on the platform.", reason: "Prohibited material category." },
    { key: "R-L18", listing: "L18", type: "MANUAL", status: "PASSED", reviewer: "support1", findings: "Checked photos and certificate request.", reason: null },
    { key: "R-L26", listing: "L26", type: "MANUAL", status: "PASSED", reviewer: "support2", findings: "Checked photos.", reason: null },
];

// ---------------------------------------------------------------- Extra listing history
// (status changes are generated by the seed script from each listing's status)
export const extraHistory = [
    { key: "H-L01-price", listing: "L01", by: "nilewood-owner", field: "price", old: "17800", new: "18500", reason: "Market price adjustment", ago: 8 },
    { key: "H-L07-price", listing: "L07", by: "robbiki-owner", field: "price", old: "620", new: "650", reason: "Raw hide cost increased", ago: 3 },
    { key: "H-L12-qty", listing: "L12", by: "mahalla-owner", field: "availableQuantity", old: "10000", new: "9000", reason: "Stock recount", ago: 5 },
    { key: "H-L11-pause", listing: "L11", by: "robbiki-owner", field: "status", old: "PUBLISHED", new: "PAUSED", reason: "Stock being recounted", ago: 6 },
];

// ---------------------------------------------------------------- Purchase requests
// buyer = user key (company is taken from the user). dl = days from now for the response deadline.
// ago = days since created. responder = user key of the listing's company (or null).
export const purchaseRequests = [
    // ---- PENDING
    { key: "P01", listing: "L01", buyer: "cairofurn-buyer", qty: 5, priceAtReq: 18500, status: "PENDING", dl: 2, ago: 1 },
    { key: "P02", listing: "L03", buyer: "damietta-buyer", qty: 40, priceAtReq: 650, status: "PENDING", dl: 1, ago: 2 },
    { key: "P03", listing: "L07", buyer: "cairofurn-owner", qty: 50, priceAtReq: 650, status: "PENDING", dl: 3, ago: 0.5 },
    { key: "P04", listing: "L16", buyer: "giza-owner", qty: 3000, priceAtReq: 22, status: "PENDING", dl: 4, ago: 1 },
    { key: "P05", listing: "L22", buyer: "giza-buyer", qty: 1000, priceAtReq: 14, status: "PENDING", dl: 0.25, ago: 2.7 }, // deadline in ~6 hours
    // ---- APPROVED
    { key: "P06", listing: "L12", buyer: "damietta-buyer", qty: 1000, priceAtReq: 42, agreed: 42, status: "APPROVED", dl: -1, ago: 5, resp: 3, responder: "mahalla-seller" },
    { key: "P07", listing: "L17", buyer: "giza-owner", qty: 500, priceAtReq: 95, agreed: 95, status: "APPROVED", dl: -2, ago: 6, resp: 4, responder: "alexsteel-admin" },
    { key: "P08", listing: "L06", buyer: "damietta-owner", qty: 200, priceAtReq: 140, agreed: 140, status: "APPROVED", dl: -60, ago: 65, resp: 64, responder: "nilewood-owner" }, // sold listing
    { key: "P09", listing: "L20", buyer: "giza-owner", qty: 2500, priceAtReq: 118, agreed: 118, status: "APPROVED", dl: -80, ago: 85, resp: 84, responder: "alexsteel-owner" },
    { key: "P10", listing: "L20", buyer: "giza-buyer", qty: 1500, priceAtReq: 118, agreed: 118, status: "APPROVED", dl: -75, ago: 80, resp: 79, responder: "alexsteel-owner" },
    // ---- REJECTED
    { key: "P11", listing: "L18", buyer: "giza-owner", qty: 100, priceAtReq: 410, status: "REJECTED", dl: -3, ago: 5, resp: 4, responder: "alexsteel-owner" },
    { key: "P12", listing: "L26", buyer: "cairofurn-buyer", qty: 20, priceAtReq: 890, status: "REJECTED", dl: -5, ago: 8, resp: 7, responder: "glass-owner" },
    // ---- CANCELLED (by the buyer, no seller response)
    { key: "P13", listing: "L14", buyer: "damietta-buyer", qty: 100, priceAtReq: 55, status: "CANCELLED", dl: -2, ago: 6 },
    { key: "P14", listing: "L24", buyer: "giza-buyer", qty: 40, priceAtReq: 55, status: "CANCELLED", dl: 1, ago: 2 },
    // ---- EXPIRED (deadline passed, nobody responded)
    { key: "P15", listing: "L28", buyer: "giza-owner", qty: 500, priceAtReq: 21, status: "EXPIRED", dl: -2, ago: 6 },
    { key: "P16", listing: "L09", buyer: "cairofurn-buyer", qty: 20, priceAtReq: 38, status: "EXPIRED", dl: -5, ago: 9 },
    // ---- PRICE_CHANGE_PENDING (seller changed the price after the request; matches the price history rows)
    { key: "P17", listing: "L07", buyer: "damietta-buyer", qty: 30, priceAtReq: 620, agreed: 650, status: "PRICE_CHANGE_PENDING", dl: 2, ago: 4, resp: 3, responder: "robbiki-owner" },
    { key: "P18", listing: "L01", buyer: "cairofurn-buyer", qty: 8, priceAtReq: 17800, agreed: 18500, status: "PRICE_CHANGE_PENDING", dl: 1.5, ago: 9, resp: 8, responder: "nilewood-owner" },
];

// ---------------------------------------------------------------- Invitations
// from = user key of the sender (must belong to the company). expDays = days from now (negative = expired).
export const invitations = [
    { key: "I01", token: "new-user-seller", email: "newstaff1@bikia.example", from: "nilewood-owner", role: "SELLER", status: "PENDING", expDays: 3, note: "Brand-new person joins Nile Wood as SELLER (needs name, phone, password)." },
    { key: "I02", token: "transfer-aswan", email: "owner.aswan@bikia.example", from: "nilewood-owner", role: "BUYER", status: "PENDING", expDays: 3, note: "Existing user of an UNVERIFIED company: needs confirmTransfer=true." },
    { key: "I03", token: "transfer-blocked", email: "buyer.gizarecycling@bikia.example", from: "nilewood-owner", role: "SELLER", status: "PENDING", expDays: 3, note: "Existing user of a VERIFIED company: transfer must be refused (403)." },
    { key: "I04", token: "expired", email: "late.invitee@bikia.example", from: "nilewood-owner", role: "BUYER", status: "PENDING", expDays: -1, note: "Expired invitation (still PENDING in DB): must be refused." },
    { key: "I05", token: "accepted-old", email: "seller.alexsteel@bikia.example", from: "alexsteel-owner", role: "SELLER", status: "ACCEPTED", expDays: -17, acceptedDays: -20, note: "Already accepted (history)." },
    { key: "I06", token: "revoked", email: "revoked.invitee@bikia.example", from: "alexsteel-owner", role: "BUYER", status: "REVOKED", expDays: 2, note: "Revoked invitation: must be refused." },
    { key: "I07", token: "unverified-company", email: "newstaff2@bikia.example", from: "mansoura-owner", role: "SELLER", status: "PENDING", expDays: 3, note: "Sent by an unverified company: accept/complete must be refused (403)." },
    { key: "I08", token: "add-role", email: "buyer.cairofurniture@bikia.example", from: "cairofurn-owner", role: "SELLER", status: "PENDING", expDays: 3, note: "Existing user in the SAME company gets an extra role." },
];
