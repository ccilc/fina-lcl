import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth, requireRole } from "../middleware/auth";
import {
  listClients,
  approveClient,
  rejectClient,
  approveAccountRequest,
  rejectAccountRequest,
  approvePersonalLoan,
  rejectPersonalLoan,
  approveProfessionalLoan,
  rejectProfessionalLoan,
} from "../controllers/adminController";
import { approveTransferRequest, rejectTransferRequest } from "../controllers/transferController";
import { treatCardOpposition } from "../controllers/cardOppositionController";
import { approveStockOrder, rejectStockOrder } from "../controllers/stockOrderController";
import { approveLoanModulation, rejectLoanModulation } from "../controllers/loanModulationController";
import {
  approveProjectApplication,
  rejectProjectApplication,
} from "../controllers/foundationController";
import {
  listAllBankAccountsWithOwner,
  depositToAccount,
} from "../controllers/bankAccountController";

const router = Router();

// Toutes les routes de ce fichier sont réservées à l'administrateur / au gérant
router.use(requireAuth, requireRole("admin", "advisor"));

router.get("/clients", asyncHandler(listClients));
router.patch("/clients/:id/approve", asyncHandler(approveClient));
router.patch("/clients/:id/reject", asyncHandler(rejectClient));

router.patch("/account-requests/:id/approve", asyncHandler(approveAccountRequest));
router.patch("/account-requests/:id/reject", asyncHandler(rejectAccountRequest));

router.patch("/personal-loans/:id/approve", asyncHandler(approvePersonalLoan));
router.patch("/personal-loans/:id/reject", asyncHandler(rejectPersonalLoan));
router.patch("/professional-loans/:id/approve", asyncHandler(approveProfessionalLoan));
router.patch("/professional-loans/:id/reject", asyncHandler(rejectProfessionalLoan));

router.patch("/transfers/:id/approve", asyncHandler(approveTransferRequest));
router.patch("/transfers/:id/reject", asyncHandler(rejectTransferRequest));

router.patch("/card-oppositions/:id/treat", asyncHandler(treatCardOpposition));

router.patch("/stock-orders/:id/approve", asyncHandler(approveStockOrder));
router.patch("/stock-orders/:id/reject", asyncHandler(rejectStockOrder));

router.patch("/loan-modulations/:id/approve", asyncHandler(approveLoanModulation));
router.patch("/loan-modulations/:id/reject", asyncHandler(rejectLoanModulation));

router.patch("/foundation-projects/:id/approve", asyncHandler(approveProjectApplication));
router.patch("/foundation-projects/:id/reject", asyncHandler(rejectProjectApplication));

router.get("/bank-accounts", asyncHandler(listAllBankAccountsWithOwner));
router.post("/bank-accounts/:id/deposit", asyncHandler(depositToAccount));

export default router;
