import assert from "node:assert/strict";
import { test } from "node:test";
import { claimListingCreationOperation } from "../src/features/Listing/create/listing.idempotency.service.js";

function createOperationStore() {
    const operations = new Map();
    const keyOf = (sellerId, idempotencyKey) => `${sellerId}:${idempotencyKey}`;
    return {
        operations,
        listingCreationOperation: {
            async create({ data }) {
                const key = keyOf(data.sellerId, data.idempotencyKey);
                if (operations.has(key)) {
                    const error = new Error("unique conflict");
                    error.code = "P2002";
                    throw error;
                }
                const operation = {
                    id: `${data.sellerId}:${data.idempotencyKey}`,
                    ...data,
                    updatedAt: new Date(),
                };
                operations.set(key, operation);
                return operation;
            },
            async findUnique({ where }) {
                const { sellerId, idempotencyKey } = where.sellerId_idempotencyKey;
                return operations.get(keyOf(sellerId, idempotencyKey)) ?? null;
            },
            async updateMany({ where, data }) {
                const operation = [...operations.values()].find((item) => item.id === where.id);
                if (!operation || operation.status !== where.status) return { count: 0 };
                if (where.updatedAt && operation.updatedAt >= where.updatedAt.lt) return { count: 0 };
                Object.assign(operation, data, { updatedAt: new Date() });
                return { count: 1 };
            },
        },
    };
}

test("concurrent requests with one seller key claim only one operation", async () => {
    const store = createOperationStore();
    const results = await Promise.all([
        claimListingCreationOperation("seller-1", "key-1", store),
        claimListingCreationOperation("seller-1", "key-1", store),
    ]);

    assert.equal(results.filter((result) => result.state === "CLAIMED").length, 1);
    assert.equal(results.filter((result) => result.state === "PROCESSING").length, 1);
    assert.equal(store.operations.size, 1);
});

test("the same key is isolated by authenticated seller", async () => {
    const store = createOperationStore();
    const first = await claimListingCreationOperation("seller-1", "key-1", store);
    const second = await claimListingCreationOperation("seller-2", "key-1", store);

    assert.equal(first.state, "CLAIMED");
    assert.equal(second.state, "CLAIMED");
    assert.equal(store.operations.size, 2);
});

test("a failed operation can be retried with its original key", async () => {
    const store = createOperationStore();
    await claimListingCreationOperation("seller-1", "key-1", store);
    store.operations.get("seller-1:key-1").status = "FAILED";

    const retry = await claimListingCreationOperation("seller-1", "key-1", store);

    assert.equal(retry.state, "CLAIMED");
    assert.equal(retry.operation.status, "PROCESSING");
});
