import { Router } from "express";
import {
  createQuestions,
  getQuestions,
  updateQuestion,
  deleteQuestion,
  getPracticeQuestions,
  checkPracticeAnswer
} from "../controllers/questionController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = Router();

// Student & Admin Question Bank Practice routes
router.get("/practice", protect, getPracticeQuestions);
router.post("/practice/:id/check", protect, checkPracticeAnswer);

// Admin-only Question Bank CRUD routes
router.use(protect, authorizeRoles("admin"));

router.post("/", createQuestions);
router.get("/", getQuestions);
router.put("/:id", updateQuestion);
router.delete("/:id", deleteQuestion);

export default router;
