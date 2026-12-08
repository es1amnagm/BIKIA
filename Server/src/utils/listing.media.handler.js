import uploadToCloudinary from "./upload.to.cloudinary.js";
import generateError from "./generate.error.js";
import deleteFromCloudinary from "./delete.from.cloudinary.js";

const cleanupUploaded = async (files, removeUploaded = deleteFromCloudinary) => {
    const results = await Promise.allSettled(
        files.map((file) => removeUploaded(file.public_id, file.resource_type))
    );
    if (results.some((result) => result.status === "rejected")) {
        console.error("Failed to clean up one or more listing media uploads");
    }
};

const handleListingMedia = async (
    images,
    videos,
    { upload = uploadToCloudinary, remove = deleteFromCloudinary } = {}
) => {
    const uploadedFiles = [];

    // Upload images
    const imageResults = await Promise.allSettled(
        images.map((image) => upload(image))
    );

    const uploadedImages = imageResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

    uploadedFiles.push(...uploadedImages);

    //reject images
    const failedImages = imageResults.filter(
        (result) => result.status === "rejected"
    );
    if (failedImages.length > 0) {
        await cleanupUploaded(uploadedImages, remove);
        throw generateError("Failed to upload one or more images", 500);
    }

    // Upload videos
    const videoResults = await Promise.allSettled(
        videos.map((video) => upload(video))
    );

    const uploadedVideos = videoResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

    uploadedFiles.push(...uploadedVideos);

    // At least one video must be uploaded successfully
    if (uploadedVideos.length === 0) {
        await cleanupUploaded(uploadedImages, remove);
        throw generateError(
            "At least one video must be uploaded successfully",
            500
        );
    }
    return { uploadedImages, uploadedVideos, failedVideos: videoResults.filter((result) => result.status === "rejected") };
}

export default handleListingMedia;