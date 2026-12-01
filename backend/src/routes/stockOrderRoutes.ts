import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth } from "../middleware/auth";
import { submitStockOrder, listStockOrders } from "../controllers/stockOrderController";

const router = Router();

router.post("/", requireAuth, asyncHandler(submitStockOrder));
router.get("/", requireAuth, asyncHandler(listStockOrders));

export default router;
