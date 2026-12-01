import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth } from "../middleware/auth";
import { submitLoanModulation, listLoanModulations } from "../controllers/loanModulationController";

const router = Router();

router.post("/", requireAuth, asyncHandler(submitLoanModulation));
router.get("/", requireAuth, asyncHandler(listLoanModulations));

export default router;
