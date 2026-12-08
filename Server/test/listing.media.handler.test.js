import assert from "node:assert/strict";
import { test } from "node:test";
import handleListingMedia from "../src/utils/listing.media.handler.js";

const file = (name) => ({ originalname: name });
const uploaded = (name, resourceType) => ({
    public_id: `test/${name}`,
    resource_type: resourceType,
    url: `https://example.test/${name}`,
});

test("a failed optional video upload remains a warning when another video succeeds", async () => {
    const uploadCalls = [];
    const upload = async (item) => {
        uploadCalls.push(item.originalname);
        if (item.originalname === "failed.mp4") throw new Error("test upload failure");
        return uploaded(item.originalname, item.originalname.endsWith(".mp4") ? "video" : "image");
    };
    const removed = [];

    const result = await handleListingMedia(
        [file("one.jpg"), file("two.jpg"), file("three.jpg")],
        [file("ok.mp4"), file("failed.mp4")],
        { upload, remove: async (id, type) => removed.push({ id, type }) }
    );

    assert.equal(result.uploadedImages.length, 3);
    assert.equal(result.uploadedVideos.length, 1);
    assert.equal(result.failedVideos.length, 1);
    assert.equal(removed.length, 0);
    assert.equal(uploadCalls.length, 5);
});

test("all failed video uploads reject listing creation and clean uploaded images", async () => {
    const removed = [];
    const upload = async (item) => {
        if (item.originalname.endsWith(".mp4")) throw new Error("test video failure");
        return uploaded(item.originalname, "image");
    };

    await assert.rejects(
        handleListingMedia(
            [file("one.jpg"), file("two.jpg"), file("three.jpg")],
            [file("bad.mp4")],
            { upload, remove: async (id, type) => removed.push({ id, type }) }
        ),
        { status: 500, message: "At least one video must be uploaded successfully" }
    );
    assert.equal(removed.length, 3);
    assert.ok(removed.every((item) => item.type === "image"));
});

test("a failed required image upload cleans successful uploads and rejects creation", async () => {
    const removed = [];
    const upload = async (item) => {
        if (item.originalname === "bad.jpg") throw new Error("test image failure");
        return uploaded(item.originalname, "image");
    };

    await assert.rejects(
        handleListingMedia(
            [file("good.jpg"), file("bad.jpg")],
            [file("ok.mp4")],
            { upload, remove: async (id, type) => removed.push({ id, type }) }
        ),
        { status: 500, message: "Failed to upload one or more images" }
    );
    assert.deepEqual(removed, [{ id: "test/good.jpg", type: "image" }]);
});
