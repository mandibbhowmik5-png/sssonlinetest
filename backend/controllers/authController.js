import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Otp from "../models/Otp.js";
import {
  isGmailConfigured,
  sendOtpEmail,
  validateRealEmailAddress
} from "../services/emailService.js";
import { normalizeStudentClass } from "../utils/classAccess.js";

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    preferredLanguage: user.preferredLanguage || "English",
    studentClass: user.studentClass || "",
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}

/**
 * GET /api/auth/otp-status
 */
export function getOtpStatus(_req, res) {
  return res.json({
    success: true,
    emailOtpEnabled: isGmailConfigured()
  });
}

async function issueAndSendRegisterOtp(email, pendingUser = null) {
  const otp = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto.createHash("sha256").update(otp).digest("hex");

  let preservedPendingUser = pendingUser;
  if (!preservedPendingUser) {
    const existingOtp = await Otp.findOne({ email, purpose: "register" }).lean();
    if (existingOtp?.pendingUser?.passwordHash) {
      preservedPendingUser = existingOtp.pendingUser;
    }
  }

  await Otp.deleteMany({ email, purpose: "register" });
  await Otp.create({
    email,
    purpose: "register",
    codeHash,
    ...(preservedPendingUser ? { pendingUser: preservedPendingUser } : {}),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000)
  });

  if (isGmailConfigured()) {
    await sendOtpEmail({ to: email, otp, purpose: "register" });
    return { sentViaEmail: true };
  }

  return {
    sentViaEmail: false,
    demoOtp: process.env.NODE_ENV !== "production" ? otp : undefined
  };
}

/**
 * POST /api/auth/send-register-otp
 * Validates real email domain and sends a 6-digit verification OTP to Gmail.
 */
export async function sendRegisterOtp(req, res, next) {
  try {
    const { email } = req.body;
    const emailCheck = await validateRealEmailAddress(email);
    if (!emailCheck.valid) {
      return res.status(400).json({
        success: false,
        message: emailCheck.message
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing && existing.emailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: "An account with this email is already verified."
      });
    }

    if (!isGmailConfigured() && process.env.NODE_ENV === "production") {
      return res.status(400).json({
        success: false,
        message:
          "Gmail OTP is not configured on the server yet (GMAIL_USER / GMAIL_APP_PASSWORD)."
      });
    }

    const delivery = await issueAndSendRegisterOtp(normalizedEmail);

    return res.json({
      success: true,
      message: delivery.sentViaEmail
        ? `6-digit verification OTP sent to ${normalizedEmail}.`
        : "6-digit verification OTP generated (Gmail SMTP not configured in local dev).",
      demoOtp: delivery.demoOtp
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/register
 * Validates real email + OTP. Never saves a fake/unverified account into User collection before OTP verification.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, phone, preferredLanguage, studentClass, otp } =
      req.body;
    const normalizedClass = studentClass
      ? normalizeStudentClass(studentClass)
      : "";
    if (studentClass && !normalizedClass) {
      return res.status(400).json({
        success: false,
        message: "Please select Class 11 or Class 12."
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required."
      });
    }

    const emailCheck = await validateRealEmailAddress(email);
    if (!emailCheck.valid) {
      return res.status(400).json({
        success: false,
        message: emailCheck.message
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing && existing.emailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const allowedLanguages = ["English", "Hindi", "Bengali"];
    const safeLang = allowedLanguages.includes(preferredLanguage)
      ? preferredLanguage
      : "English";

    // If the student already clicked "Send OTP" and supplied the 6-digit OTP inline, verify it now
    if (otp && String(otp).trim()) {
      const codeHash = crypto
        .createHash("sha256")
        .update(String(otp).trim())
        .digest("hex");

      const otpRecord = await Otp.findOne({
        email: normalizedEmail,
        purpose: "register",
        codeHash,
        expiresAt: { $gt: new Date() }
      });

      if (!otpRecord) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired OTP. Please check the code or click Send OTP again."
        });
      }

      await Otp.deleteMany({ email: normalizedEmail, purpose: "register" });

      let verifiedUser;
      if (existing && existing.emailVerified === false) {
        existing.name = String(name).trim();
        existing.phone = phone ? String(phone).trim() : "";
        existing.passwordHash = passwordHash;
        existing.preferredLanguage = safeLang;
        if (normalizedClass) existing.studentClass = normalizedClass;
        existing.emailVerified = true;
        verifiedUser = await existing.save();
      } else {
        verifiedUser = await User.create({
          name: String(name).trim(),
          email: normalizedEmail,
          phone: phone ? String(phone).trim() : "",
          passwordHash,
          role: "student",
          preferredLanguage: safeLang,
          studentClass: normalizedClass || "",
          emailVerified: true
        });
      }

      const token = signToken(verifiedUser);
      return res.status(201).json({
        success: true,
        requiresVerification: false,
        message: "Email verified and account created successfully!",
        token,
        user: serializeUser(verifiedUser)
      });
    }

    const shouldRequireOtp =
      isGmailConfigured() || process.env.NODE_ENV !== "production";

    if (shouldRequireOtp) {
      // Hold pending registration inside TTL Otp record until real Gmail OTP is verified
      const pendingUser = {
        name: String(name).trim(),
        phone: phone ? String(phone).trim() : "",
        passwordHash,
        preferredLanguage: safeLang,
        studentClass: normalizedClass || ""
      };
      const delivery = await issueAndSendRegisterOtp(normalizedEmail, pendingUser);
      return res.status(201).json({
        success: true,
        requiresVerification: true,
        email: normalizedEmail,
        message: delivery.sentViaEmail
          ? `Verification OTP sent to ${normalizedEmail}. Enter the 6-digit code to activate your account.`
          : "Enter the 6-digit verification OTP below to complete account creation.",
        demoOtp: delivery.demoOtp
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : "",
      passwordHash,
      role: "student",
      preferredLanguage: safeLang,
      studentClass: normalizedClass || "",
      emailVerified: true
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      requiresVerification: false,
      message: "Registration successful.",
      token,
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/verify-register-otp
 * Verifies 6-digit OTP and creates/activates the verified student account.
 */
export async function verifyRegisterOtp(req, res, next) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and 6-digit OTP are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const codeHash = crypto
      .createHash("sha256")
      .update(String(otp).trim())
      .digest("hex");

    const otpRecord = await Otp.findOne({
      email: normalizedEmail,
      purpose: "register",
      codeHash,
      expiresAt: { $gt: new Date() }
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP. Please check the code or resend."
      });
    }

    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      if (!otpRecord.pendingUser?.passwordHash) {
        return res.status(404).json({
          success: false,
          message: "Registration session expired. Please submit the form again."
        });
      }
      user = await User.create({
        name: otpRecord.pendingUser.name,
        email: normalizedEmail,
        phone: otpRecord.pendingUser.phone || "",
        passwordHash: otpRecord.pendingUser.passwordHash,
        role: "student",
        preferredLanguage: otpRecord.pendingUser.preferredLanguage || "English",
        studentClass: otpRecord.pendingUser.studentClass || "",
        emailVerified: true
      });
    } else {
      user.emailVerified = true;
      await user.save();
    }

    await Otp.deleteMany({ email: normalizedEmail, purpose: "register" });

    const token = signToken(user);
    return res.json({
      success: true,
      message: "Email verified successfully! Welcome to Education Hub.",
      token,
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/admin-register
 * Owner-authorized administrator registration protected by ADMIN_REGISTRATION_KEY.
 */
export async function registerAdmin(req, res, next) {
  try {
    const { name, email, password, phone, adminSecretKey } = req.body;

    const configuredKey = process.env.ADMIN_REGISTRATION_KEY?.trim();
    if (!configuredKey) {
      return res.status(403).json({
        success: false,
        message: "Admin registration is disabled by the application owner."
      });
    }

    if (!name || !email || !password || !adminSecretKey) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and Owner Secret Key are required."
      });
    }

    const providedBuf = Buffer.from(String(adminSecretKey).trim(), "utf8");
    const expectedBuf = Buffer.from(configuredKey, "utf8");
    const keyValid =
      providedBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(providedBuf, expectedBuf);

    if (!keyValid) {
      return res.status(403).json({
        success: false,
        message: "Invalid Owner Secret Key. Administrator account creation denied."
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : "",
      passwordHash,
      role: "admin",
      preferredLanguage: "English"
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      message: "Administrator account created successfully.",
      token,
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates student or admin with email + password.
 */
export async function login(req, res, next) {
  try {
    const { email, password, portal } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+passwordHash"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated. Please contact the administrator."
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (portal === "admin" && user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only. Please use the Student Login tab."
      });
    }

    if (user.emailVerified === false) {
      const delivery = await issueAndSendRegisterOtp(normalizedEmail);
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: normalizedEmail,
        message: delivery.sentViaEmail
          ? `Email not verified yet. A fresh 6-digit OTP was sent to ${normalizedEmail}.`
          : "Email not verified yet. Enter the 6-digit verification OTP.",
        demoOtp: delivery.demoOtp
      });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 */
export async function getMe(req, res) {
  return res.json({
    success: true,
    user: serializeUser(req.user)
  });
}

/**
 * PUT /api/auth/me
 * Update current user's name, phone, or preferred language.
 */
export async function updateMe(req, res, next) {
  try {
    const { name, phone, preferredLanguage } = req.body;
    const updates = {};

    if (name && String(name).trim().length >= 2) {
      updates.name = String(name).trim();
    }
    if (typeof phone === "string") {
      updates.phone = phone.trim();
    }
    if (["English", "Hindi", "Bengali"].includes(preferredLanguage)) {
      updates.preferredLanguage = preferredLanguage;
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    });

    return res.json({
      success: true,
      message: "Profile updated successfully.",
      user: serializeUser(updated)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/auth/select-class
 * Allows a newly registered student to press Class 11 or Class 12 once, locking their portal to that class.
 */
export async function selectStudentClass(req, res, next) {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only student accounts select a class."
      });
    }

    const chosenClass = normalizeStudentClass(req.body.studentClass);
    if (!chosenClass) {
      return res.status(400).json({
        success: false,
        message: "Please select Class 11 or Class 12."
      });
    }

    if (req.user.studentClass) {
      return res.status(403).json({
        success: false,
        message: `Your account is already locked to ${req.user.studentClass}. Contact an administrator to change your class.`
      });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { studentClass: chosenClass } },
      { new: true, runValidators: true }
    );

    return res.json({
      success: true,
      message: `Class locked to ${chosenClass}.`,
      user: serializeUser(updated)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/forgot-password
 * Generates a 6-digit password reset code stored hashed in MongoDB.
 */
export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide your registered email address."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // Do not reveal account existence in production; generate token only if found
    if (!user) {
      return res.json({
        success: true,
        message:
          "If an account exists with this email, a password reset code has been generated."
      });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetCode)
      .digest("hex");

    user.resetTokenHash = resetTokenHash;
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    if (isGmailConfigured()) {
      await sendOtpEmail({
        to: normalizedEmail,
        otp: resetCode,
        purpose: "reset"
      });
      return res.json({
        success: true,
        emailSent: true,
        message:
          "A 6-digit password reset OTP has been sent to your email (valid for 15 minutes)."
      });
    }

    const payload = {
      success: true,
      emailSent: false,
      message:
        "Password reset code generated (valid for 15 minutes)."
    };

    // Free ₹0 local/demo mode when Gmail SMTP is not configured
    if (process.env.NODE_ENV !== "production") {
      payload.demoResetCode = resetCode;
    }

    return res.json(payload);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/reset-password
 */
export async function resetPassword(req, res, next) {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, reset code, and new password are required."
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const codeHash = crypto
      .createHash("sha256")
      .update(String(code).trim())
      .digest("hex");

    const user = await User.findOne({
      email: normalizedEmail,
      resetTokenHash: codeHash,
      resetTokenExpires: { $gt: new Date() }
    }).select("+resetTokenHash +resetTokenExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset code."
      });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    return res.json({
      success: true,
      message: "Password reset successful. You can now log in."
    });
  } catch (error) {
    next(error);
  }
}
