import { Router } from "express";
import {
  submitTestResult,
  getResults,
  getResultById,
  getTestLeaderboard
} from "../controllers/resultController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.post("/", submitTestResult);
router.get("/", getResults);
router.get("/leaderboard/:testId", getTestLeaderboard);
router.get("/:id", getResultById);

export default router;
