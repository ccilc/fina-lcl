import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth } from "../middleware/auth";
import {
  listBankAccounts,
  getAccountTransactions,
  downloadRib,
  downloadStatement,
} from "../controllers/bankAccountController";

const router = Router();

router.get("/", requireAuth, asyncHandler(listBankAccounts));
router.get("/:id/transactions", requireAuth, asyncHandler(getAccountTransactions));
router.get("/:id/rib", requireAuth, asyncHandler(downloadRib));
router.get("/:id/statement", requireAuth, asyncHandler(downloadStatement));

export default router;
