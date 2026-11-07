import asyncWrapper from "../../middlewares/asyncWrapper.js";
import { getFilterOptions, getListings } from "./listingService.js";

const listingsController = asyncWrapper(async (req, res) => {
    const data = await getListings(req.query);

    return res.status(200).json({
        success: true,
        data,
    });
});

const filterOptionsController = asyncWrapper(async (req, res) => {
    const data = await getFilterOptions();

    return res.status(200).json({
        success: true,
        data,
    });
});

export { listingsController, filterOptionsController };
