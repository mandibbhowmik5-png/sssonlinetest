import { Router } from "express";
import {
  createPyq,
  getPyqs,
  getPyqFile,
  updatePyq,
  deletePyq
} from "../controllers/pyqController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { uploadPyqPdf } from "../middleware/uploadMiddleware.js";

const router = Router();

router.use(protect);

router.get("/", getPyqs);
router.get("/:id/file", getPyqFile);
router.post("/", authorizeRoles("admin"), uploadPyqPdf.single("pdf"), createPyq);
router.put("/:id", authorizeRoles("admin"), uploadPyqPdf.single("pdf"), updatePyq);
router.delete("/:id", authorizeRoles("admin"), deletePyq);

export default router;
