import prisma from "../../../config/db.js";

const PROCESSING_LEASE_MS = 15 * 60 * 1000;

const operationWhere = (sellerId, idempotencyKey) => ({
    sellerId_idempotencyKey: { sellerId, idempotencyKey },
});

export async function findListingByIdempotencyKey(sellerId, idempotencyKey, db = prisma) {
    return db.listing.findUnique({
        where: {
            createdById_idempotencyKey: {
                createdById: sellerId,
                idempotencyKey,
            },
        },
        include: { media: true },
    });
}

export async function getListingCreationOperation(sellerId, idempotencyKey, db = prisma) {
    return db.listingCreationOperation.findUnique({
        where: operationWhere(sellerId, idempotencyKey),
    });
}

export async function claimListingCreationOperation(sellerId, idempotencyKey, db = prisma) {
    try {
        const operation = await db.listingCreationOperation.create({
            data: { sellerId, idempotencyKey, status: "PROCESSING" },
        });
        return { state: "CLAIMED", operation };
    } catch (error) {
        if (error?.code !== "P2002") throw error;
    }

    let operation = await getListingCreationOperation(sellerId, idempotencyKey, db);
    if (!operation) {
        throw new Error("Listing creation operation disappeared after a uniqueness conflict");
    }
    if (operation.status === "COMPLETED") {
        return { state: "COMPLETED", operation };
    }

    const staleBefore = new Date(Date.now() - PROCESSING_LEASE_MS);
    const mayReclaim = operation.status === "FAILED" ||
        (operation.status === "PROCESSING" && operation.updatedAt < staleBefore);
    if (mayReclaim) {
        const result = await db.listingCreationOperation.updateMany({
            where: {
                id: operation.id,
                status: operation.status,
                ...(operation.status === "PROCESSING" ? { updatedAt: { lt: staleBefore } } : {}),
            },
            data: { status: "PROCESSING", failureMessage: null },
        });
        if (result.count === 1) {
            operation = await getListingCreationOperation(sellerId, idempotencyKey, db);
            return { state: "CLAIMED", operation };
        }
        operation = await getListingCreationOperation(sellerId, idempotencyKey, db);
        if (!operation) {
            throw new Error("Listing creation operation disappeared while reclaiming it");
        }
    }
    return {
        state: operation.status === "COMPLETED" ? "COMPLETED" : "PROCESSING",
        operation,
    };
}

export async function markListingCreationFailed(sellerId, idempotencyKey, db = prisma) {
    await db.listingCreationOperation.updateMany({
        where: { ...operationWhere(sellerId, idempotencyKey), status: "PROCESSING" },
        data: {
            status: "FAILED",
            failureMessage: "Listing creation failed; retry with the same idempotency key.",
        },
    });
}

export async function completeListingCreationOperation(sellerId, idempotencyKey, listingId, db = prisma) {
    await db.listingCreationOperation.update({
        where: operationWhere(sellerId, idempotencyKey),
        data: { status: "COMPLETED", listingId, failureMessage: null },
    });
}
