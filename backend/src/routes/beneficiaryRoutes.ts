import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth } from "../middleware/auth";
import {
  addBeneficiary,
  listMyBeneficiaries,
  deleteBeneficiary,
} from "../controllers/beneficiaryController";

const router = Router();

router.post("/", requireAuth, asyncHandler(addBeneficiary));
router.get("/", requireAuth, asyncHandler(listMyBeneficiaries));
router.delete("/:id", requireAuth, asyncHandler(deleteBeneficiary));

export default router;
