import { Router } from "express";
import { filterOptionsController, listingsController } from "./listingController.js";

const router = Router();

router.get("/", listingsController);
router.get("/filters", filterOptionsController);

export default router;
