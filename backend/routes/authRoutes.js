import { Router } from "express";
import {
  getOtpStatus,
  sendRegisterOtp,
  register,
  verifyRegisterOtp,
  registerAdmin,
  login,
  getMe,
  updateMe,
  selectStudentClass,
  forgotPassword,
  resetPassword
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/otp-status", getOtpStatus);
router.post("/send-register-otp", sendRegisterOtp);
router.post("/register", register);
router.post("/verify-register-otp", verifyRegisterOtp);
router.post("/admin-register", registerAdmin);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);
router.put("/select-class", protect, selectStudentClass);

export default router;
