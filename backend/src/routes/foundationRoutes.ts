import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { projectFilesUpload } from "../middleware/upload";
import {
  submitProjectApplication,
  listProjectApplications,
  downloadProjectFile,
} from "../controllers/foundationController";

const router = Router();

router.post("/", optionalAuth, projectFilesUpload, asyncHandler(submitProjectApplication));
router.get("/", requireAuth, asyncHandler(listProjectApplications));
router.get("/:id/file/:field", requireAuth, asyncHandler(downloadProjectFile));

export default router;
