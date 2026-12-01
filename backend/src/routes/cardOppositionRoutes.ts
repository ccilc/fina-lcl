import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth } from "../middleware/auth";
import { submitCardOpposition, listCardOppositions } from "../controllers/cardOppositionController";

const router = Router();

router.post("/", requireAuth, asyncHandler(submitCardOpposition));
router.get("/", requireAuth, asyncHandler(listCardOppositions));

export default router;
