import User from "../models/User.js";
import Question from "../models/Question.js";
import MockTest from "../models/MockTest.js";
import Result from "../models/Result.js";
import { normalizeStudentClass } from "../utils/classAccess.js";

/**
 * GET /api/admin/stats
 * Aggregate statistics for the Admin Dashboard.
 */
export async function getAdminStats(_req, res, next) {
  try {
    const [
      totalStudents,
      class11Students,
      class12Students,
      totalQuestions,
      unverifiedQuestions,
      totalTests,
      publishedTests,
      totalAttempts,
      avgScoreAgg,
      recentResults
    ] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "student", studentClass: "Class 11" }),
      User.countDocuments({ role: "student", studentClass: "Class 12" }),
      Question.countDocuments(),
      Question.countDocuments({ isVerified: false }),
      MockTest.countDocuments(),
      MockTest.countDocuments({ published: true }),
      Result.countDocuments(),
      Result.aggregate([
        { $group: { _id: null, avgPercentage: { $avg: "$percentage" } } }
      ]),
      Result.find()
        .populate("userId", "name email studentClass")
        .populate("testId", "title language classLevel")
        .sort({ submittedAt: -1 })
        .limit(10)
        .lean()
    ]);

    return res.json({
      success: true,
      stats: {
        totalStudents,
        class11Students,
        class12Students,
        totalQuestions,
        unverifiedQuestions,
        totalTests,
        publishedTests,
        totalAttempts,
        averagePercentage: avgScoreAgg[0]
          ? Number(avgScoreAgg[0].avgPercentage.toFixed(1))
          : 0
      },
      recentResults
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/students
 */
export async function getStudents(_req, res, next) {
  try {
    const students = await User.find({ role: "student" })
      .sort({ createdAt: -1 })
      .lean();

    const attemptAgg = await Result.aggregate([
      {
        $group: {
          _id: "$userId",
          attempts: { $sum: 1 },
          avgPercentage: { $avg: "$percentage" },
          bestScore: { $max: "$score" }
        }
      }
    ]);

    const statsMap = new Map(attemptAgg.map((a) => [String(a._id), a]));

    const enriched = students.map((s) => {
      const st = statsMap.get(String(s._id));
      return {
        id: s._id,
        name: s.name,
        email: s.email,
        phone: s.phone || "",
        preferredLanguage: s.preferredLanguage || "English",
        studentClass: s.studentClass || "",
        isActive: s.isActive,
        createdAt: s.createdAt,
        attempts: st ? st.attempts : 0,
        avgPercentage: st ? Number(st.avgPercentage.toFixed(1)) : 0,
        bestScore: st ? st.bestScore : 0
      };
    });

    return res.json({
      success: true,
      students: enriched
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/students/:id/status
 */
export async function toggleStudentStatus(req, res, next) {
  try {
    const student = await User.findOne({ _id: req.params.id, role: "student" });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student account not found."
      });
    }

    student.isActive =
      typeof req.body.isActive === "boolean"
        ? req.body.isActive
        : !student.isActive;
    await student.save();

    return res.json({
      success: true,
      message: `Student account ${student.isActive ? "activated" : "deactivated"}.`,
      student: {
        id: student._id,
        isActive: student.isActive
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/admin/students/:id
 * Permanently delete a student account and their associated examination results.
 */
export async function deleteStudent(req, res, next) {
  try {
    const student = await User.findOne({ _id: req.params.id, role: "student" });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student account not found."
      });
    }

    await Promise.all([
      Result.deleteMany({ userId: student._id }),
      User.deleteOne({ _id: student._id })
    ]);

    return res.json({
      success: true,
      message: `Student account (${student.email}) and results permanently deleted.`
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/students/:id/class
 * Allows an admin to assign or reset a student's class (Class 11, Class 12, or "").
 */
export async function updateStudentClass(req, res, next) {
  try {
    const rawClass = req.body.studentClass;
    const nextClass = rawClass ? normalizeStudentClass(rawClass) : "";
    if (rawClass && !nextClass) {
      return res.status(400).json({
        success: false,
        message: "Invalid class. Choose Class 11, Class 12, or empty to reset."
      });
    }

    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: "student" },
      { $set: { studentClass: nextClass } },
      { new: true }
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student account not found."
      });
    }

    return res.json({
      success: true,
      message: nextClass
        ? `Student class updated to ${nextClass}.`
        : "Student class cleared (student can re-select on next login).",
      student: {
        id: student._id,
        studentClass: student.studentClass || ""
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/admins
 * List all administrator accounts.
 */
export async function getAdmins(_req, res, next) {
  try {
    const admins = await User.find({ role: "admin" })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      admins: admins.map((a) => ({
        id: a._id,
        name: a.name,
        email: a.email,
        phone: a.phone || "",
        isActive: a.isActive,
        createdAt: a.createdAt
      }))
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/admins/:id/demote
 * Change an admin account to a regular student account.
 * Prevents locking out the platform by requiring at least one remaining active admin.
 */
export async function demoteAdmin(req, res, next) {
  try {
    const targetAdmin = await User.findOne({ _id: req.params.id, role: "admin" });
    if (!targetAdmin) {
      return res.status(404).json({
        success: false,
        message: "Administrator account not found."
      });
    }

    const activeAdminCount = await User.countDocuments({
      role: "admin",
      isActive: true
    });
    if (targetAdmin.isActive && activeAdminCount <= 1) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot remove the last remaining administrator. Create another admin account at /admin/signup first."
      });
    }

    targetAdmin.role = "student";
    await targetAdmin.save();

    const isSelf = String(targetAdmin._id) === String(req.user._id);
    return res.json({
      success: true,
      message: isSelf
        ? "Your administrator role has been removed. You are now a student account."
        : `${targetAdmin.name} has been changed to a student account.`,
      selfChanged: isSelf
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/admin/admins/:id
 * Permanently delete an administrator account (requires at least one remaining active admin).
 */
export async function deleteAdmin(req, res, next) {
  try {
    const targetAdmin = await User.findOne({ _id: req.params.id, role: "admin" });
    if (!targetAdmin) {
      return res.status(404).json({
        success: false,
        message: "Administrator account not found."
      });
    }

    const activeAdminCount = await User.countDocuments({
      role: "admin",
      isActive: true
    });
    if (targetAdmin.isActive && activeAdminCount <= 1) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete the last remaining administrator. Create another admin account at /admin/signup first."
      });
    }

    await User.deleteOne({ _id: targetAdmin._id });
    const isSelf = String(targetAdmin._id) === String(req.user._id);

    return res.json({
      success: true,
      message: isSelf
        ? "Your administrator account has been permanently removed."
        : `Administrator ${targetAdmin.name} removed.`,
      selfChanged: isSelf
    });
  } catch (error) {
    next(error);
  }
}
