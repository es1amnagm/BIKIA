import { Router } from "express";
import { createHash } from "node:crypto";
import { z } from "zod";
import { verifyAccessToken } from "../../middlewares/verify.tokens.js";
import allowedTo from "../../middlewares/allowed.to.js";
import validateSchema from "../../middlewares/validate.schema.js";
import asyncWrapper from "../../middlewares/async.wrapper.js";
import generateError from "../../utils/generate.error.js";
import { getListingCreationOperation } from "../Listing/create/listing.idempotency.service.js";

const router = Router();

// Where the barter bot listens. Override with BARTER_BOT_URL when it runs elsewhere.
const BOT_URL = (process.env.BARTER_BOT_URL || "http://127.0.0.1:8080").replace(/\/+$/, "");
const BOT_TIMEOUT_MS = 20000;
const LISTING_MEDIA_TIMEOUT_MS = 10 * 60 * 1000;
const LISTING_PUBLISH_TIMEOUT_MS = 110 * 1000;
const MAX_LISTING_MULTIPART_BYTES = 300 * 1024 * 1024 + 256 * 1024;
const BOT_PROXY_SECRET = (process.env.BARTER_BOT_PROXY_SECRET || "").trim();
const LISTING_ROLES = ["OWNER", "ADMIN", "SELLER"];

const sendBotMessageSchema = z.object({
    sessionId: z.string().trim().min(1, "sessionId is required").max(128, "sessionId is too long"),
    text: z.string().trim().max(4000, "Message is too long").optional().default(""),
    button: z.string().trim().max(200, "button is too long").optional(),
}).strict();

const listingPublishSchema = z.object({
    sessionId: z.string().trim().min(1).max(128),
    draftId: z.string().trim().min(1).max(128),
    token: z.string().trim().min(1).max(128),
    idempotencyKey: z.string().uuid(),
}).strict();

function proxyHeaders(req) {
    if (!BOT_PROXY_SECRET) {
        throw generateError("Chat service proxy is not configured", 503);
    }
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token || !req.userData?.userId) {
        throw generateError("Authorization is required", 401);
    }
    return {
        "X-Bikia-Bot-Proxy-Secret": BOT_PROXY_SECRET,
        "X-Bikia-User-Id": req.userData.userId,
        "X-Bikia-User-Roles": JSON.stringify(req.userData.roles || []),
        "X-Bikia-Company-Id": req.userData.companyId || "",
        "X-Bikia-Access-Token": token,
    };
}

function scopedSessionId(userId, sessionId) {
    return createHash("sha256").update(`${userId}:${sessionId}`).digest("hex");
}

const sendMessageController = asyncWrapper(async (req, res) => {
    const { sessionId, text, button } = req.body;
    const headers = proxyHeaders(req);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), BOT_TIMEOUT_MS);

    let answer;
    try {
        answer = await fetch(`${BOT_URL}/message`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...headers,
            },
            body: JSON.stringify({
                session_id: scopedSessionId(req.userData.userId, sessionId),
                text,
                ...(button ? { button } : {}),
            }),
            signal: controller.signal,
        });
    } catch {
        throw generateError("Chat service is unavailable", 503);
    } finally {
        clearTimeout(timer);
    }

    let payload = null;
    try {
        payload = await answer.json();
    } catch {
        payload = null;
    }

    if (answer.status === 400) {
        throw generateError(payload?.error || "Invalid message", 400);
    }

    if (!answer.ok) {
        throw generateError("Chat service rejected the message", 502);
    }

    res.status(200).json({ success: true, data: payload });
});

const sendListingMessageController = asyncWrapper(async (req, res) => {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
        throw generateError("Listing media must be sent as multipart form data", 415);
    }
    const length = Number(req.headers["content-length"] || 0);
    if (length > MAX_LISTING_MULTIPART_BYTES) {
        throw generateError("Listing media request is too large", 413);
    }
    const headers = proxyHeaders(req);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LISTING_MEDIA_TIMEOUT_MS);
    let answer;
    try {
        answer = await fetch(`${BOT_URL}/listing/message`, {
            method: "POST",
            headers: {
                "Content-Type": contentType,
                ...(req.headers["content-length"] ? { "Content-Length": req.headers["content-length"] } : {}),
                ...headers,
            },
            body: req,
            duplex: "half",
            signal: controller.signal,
        });
    } catch (error) {
        if (error?.name === "AbortError") {
            return res.status(202).json({
                success: true,
                data: { state: "PROCESSING", message: "Media processing is still in progress." },
            });
        }
        throw generateError("Chat service is unavailable", 503);
    } finally {
        clearTimeout(timer);
    }

    let payload = null;
    try {
        payload = await answer.json();
    } catch {
        payload = null;
    }
    if (answer.status === 400 || answer.status === 413) {
        throw generateError(payload?.error || "Invalid listing media", answer.status);
    }
    if (!answer.ok) {
        throw generateError("Chat service rejected the listing message", 502);
    }
    res.status(200).json({ success: true, data: payload });
});

const publishListingController = asyncWrapper(async (req, res) => {
    const { sessionId, draftId, token, idempotencyKey } = req.body;
    const headers = proxyHeaders(req);
    const operation = await getListingCreationOperation(req.userData.userId, idempotencyKey);
    if (operation?.status === "COMPLETED") {
        return res.status(200).json({
            success: true,
            data: {
                state: "COMPLETED",
                idempotencyKey,
                listingId: operation.listingId,
            },
        });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LISTING_PUBLISH_TIMEOUT_MS);
    let answer;
    try {
        answer = await fetch(`${BOT_URL}/listing/publish`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...headers,
            },
            body: JSON.stringify({
                session_id: scopedSessionId(req.userData.userId, sessionId),
                draft_id: draftId,
                token,
                idempotency_key: idempotencyKey,
            }),
            signal: controller.signal,
        });
    } catch (error) {
        if (error?.name === "AbortError") {
            return res.status(202).json({
                success: true,
                data: { state: "PROCESSING", idempotencyKey },
            });
        }
        throw generateError("Chat service is unavailable", 503);
    } finally {
        clearTimeout(timer);
    }

    let payload = null;
    try {
        payload = await answer.json();
    } catch {
        payload = null;
    }
    if (!answer.ok) {
        throw generateError("Chat service rejected the listing publish request", 502);
    }
    const processing = payload?.state === "PROCESSING";
    res.status(processing ? 202 : 200).json({ success: true, data: payload });
});

const listingStatusController = asyncWrapper(async (req, res) => {
    const parsedKey = z.string().uuid().safeParse(req.params.idempotencyKey);
    if (!parsedKey.success) {
        throw generateError("Invalid idempotency key", 400);
    }
    const operation = await getListingCreationOperation(
        req.userData.userId,
        parsedKey.data
    );
    if (!operation) {
        return res.status(200).json({
            success: true,
            data: { state: "NOT_FOUND", idempotencyKey: parsedKey.data },
        });
    }
    res.status(200).json({
        success: true,
        data: {
            state: operation.status,
            idempotencyKey: operation.idempotencyKey,
            listingId: operation.listingId,
            message: operation.failureMessage,
        },
    });
});

router.use(verifyAccessToken);
router.post("/message", validateSchema(sendBotMessageSchema), sendMessageController);
router.post("/listing/message", allowedTo(...LISTING_ROLES), sendListingMessageController);
router.get("/listing/status/:idempotencyKey", allowedTo(...LISTING_ROLES), listingStatusController);
router.post(
    "/listing/publish",
    allowedTo(...LISTING_ROLES),
    validateSchema(listingPublishSchema),
    publishListingController
);

export default router;
