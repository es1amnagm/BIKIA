import { createListingService } from "./listing.service.js";
import asyncWrapper from "../../../middlewares/async.wrapper.js";
import uploadToCloudinary from "../../../utils/upload.to.cloudinary.js";
import validateListingMedia from "../../../utils/validate.listing.media.js"
import deleteFromCloudinary from "../../../utils/delete.from.cloudinary.js";
import generateError from "../../../utils/generate.error.js";
import handleListingMedia  from "../../../utils/listing.media.handler.js";
import {
    claimListingCreationOperation,
    completeListingCreationOperation,
    findListingByIdempotencyKey,
    markListingCreationFailed,
} from "./listing.idempotency.service.js";

const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const createListingController = asyncWrapper(async (req, res) => {
    const listingData = req.body;

    // User data from JWT payload
    const { userId, companyId } = req.userData;

    // Uploaded files from Multer
    const images = req.files?.images || [];
    const videos = req.files?.videos || [];
    const idempotencyKey = req.get("Idempotency-Key")?.trim();

    if (idempotencyKey && !isUuid(idempotencyKey)) {
        throw generateError("Idempotency-Key must be a UUID", 400);
    }

    await validateListingMedia({ images, videos });
    let operationClaimed = false;
    if (idempotencyKey) {
        const existing = await findListingByIdempotencyKey(userId, idempotencyKey);
        if (existing) {
            return res.status(200).json({
                success: true,
                message: "Listing creation already completed",
                data: existing,
                idempotentReplay: true,
            });
        }

        const claim = await claimListingCreationOperation(userId, idempotencyKey);
        if (claim.state === "COMPLETED") {
            const listing = await findListingByIdempotencyKey(userId, idempotencyKey);
            if (listing) {
                return res.status(200).json({
                    success: true,
                    message: "Listing creation already completed",
                    data: listing,
                    idempotentReplay: true,
                });
            }
            throw generateError("The completed listing is no longer available", 410);
        }
        if (claim.state === "PROCESSING") {
            return res.status(202).json({
                success: true,
                data: { state: "PROCESSING", operationId: idempotencyKey, idempotencyKey },
            });
        }
        operationClaimed = true;
    }

    const uploadedFiles = [];

    try {

        const { uploadedImages, uploadedVideos, failedVideos } = await handleListingMedia(images, videos);
        uploadedFiles.push(...uploadedImages, ...uploadedVideos);


        // Create listing
        const listing = await createListingService({
            data: listingData,
            userId,
            companyId,
            idempotencyKey,
            media: {
                images: uploadedImages,
                videos: uploadedVideos,
            },
        });



        return res.status(201).json({
            success: true,
            message: "Listing created successfully",
            data: listing,
            warnings: failedVideos.length > 0
                ? {
                    message: "Some videos failed to upload",
                    failedVideosCount: failedVideos.length,
                }
                : undefined,
        });

    } catch (error) {
        // Delete successfully uploaded files if listing creation fails
        const cleanupResults = await Promise.allSettled(
            uploadedFiles.map((file) =>
                deleteFromCloudinary(file.public_id, file.resource_type)
            )
        );
        cleanupResults.forEach((result) => {
            if (result.status === "rejected") {
                console.error("Failed to clean up uploaded listing media", result.reason);
            }
        });

        if (idempotencyKey && operationClaimed) {
            if (error?.code === "P2002") {
                const existing = await findListingByIdempotencyKey(userId, idempotencyKey);
                if (existing) {
                    await completeListingCreationOperation(userId, idempotencyKey, existing.id);
                    return res.status(200).json({
                        success: true,
                        message: "Listing creation already completed",
                        data: existing,
                        idempotentReplay: true,
                    });
                }
            }
            await markListingCreationFailed(userId, idempotencyKey);
        }

        throw error;
    }
});

export { createListingController };
