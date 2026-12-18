import { Router } from "express";
import {
  createTest,
  getTests,
  getTestById,
  updateTest,
  deleteTest
} from "../controllers/testController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/", getTests);
router.get("/:id", getTestById);
router.post("/", authorizeRoles("admin"), createTest);
router.put("/:id", authorizeRoles("admin"), updateTest);
router.delete("/:id", authorizeRoles("admin"), deleteTest);

export default router;
