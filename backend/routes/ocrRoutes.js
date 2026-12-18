import { Router } from "express";
import {
  getOcrStatus,
  uploadOcrFiles,
  scanUploadedFiles
} from "../controllers/ocrController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { uploadDocument } from "../middleware/uploadMiddleware.js";

const router = Router();

router.use(protect, authorizeRoles("admin"));

router.get("/status", getOcrStatus);
router.post("/upload", uploadDocument.array("files", 20), uploadOcrFiles);
router.post("/scan", scanUploadedFiles);

export default router;
