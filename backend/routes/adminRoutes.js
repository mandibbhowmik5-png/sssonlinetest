import { Router } from "express";
import {
  getAdminStats,
  getStudents,
  toggleStudentStatus,
  updateStudentClass,
  deleteStudent,
  getAdmins,
  demoteAdmin,
  deleteAdmin
} from "../controllers/adminController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect, authorizeRoles("admin"));

router.get("/stats", getAdminStats);
router.get("/students", getStudents);
router.patch("/students/:id/status", toggleStudentStatus);
router.patch("/students/:id/class", updateStudentClass);
router.delete("/students/:id", deleteStudent);
router.get("/admins", getAdmins);
router.patch("/admins/:id/demote", demoteAdmin);
router.delete("/admins/:id", deleteAdmin);

export default router;
