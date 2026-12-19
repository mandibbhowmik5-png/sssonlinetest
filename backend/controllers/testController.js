import crypto from "crypto";
import MockTest from "../models/MockTest.js";
import Question from "../models/Question.js";
import Result from "../models/Result.js";
import {
  buildStudentClassFilter,
  canStudentAccessClass,
  normalizeContentClass
} from "../utils/classAccess.js";

/**
 * Deterministic Fisher-Yates shuffle seeded per (student, test, attemptNumber)
 * so concurrent students receive different question positions while page refreshes
 * during the same attempt preserve their question order.
 */
function shuffleQuestionsForSeed(items, seedString) {
  const arr = [...items];
  let seed = crypto.createHash("sha256").update(seedString).digest();
  let offset = 0;

  const nextUint32 = () => {
    if (offset + 4 > seed.length) {
      seed = crypto.createHash("sha256").update(seed).digest();
      offset = 0;
    }
    const val = seed.readUInt32BE(offset);
    offset += 4;
    return val;
  };

  for (let i = arr.length - 1; i > 0; i--) {
    const j = nextUint32() % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * POST /api/tests
 * Create a new mock test (Admin only).
 */
export async function createTest(req, res, next) {
  try {
    const {
      title,
      description = "",
      language = "English",
      classLevel = "All",
      questions = [],
      duration = 40,
      totalMarks,
      marksPerQuestion = 1,
      negativeMarking = 0,
      tabViolationLimit = 3,
      shuffleQuestions = true,
      published = false
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: "Test title is required."
      });
    }

    const validQuestions = await Question.find({ _id: { $in: questions } }).select(
      "_id correctAnswer"
    );

    if (published && validQuestions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot publish a mock test with zero questions."
      });
    }

    if (published && validQuestions.some((q) => q.correctAnswer < 0)) {
      return res.status(400).json({
        success: false,
        message:
          "All questions in a published test must have a verified correct answer."
      });
    }

    const computedMarks =
      Number(totalMarks) > 0
        ? Number(totalMarks)
        : Math.max(validQuestions.length * Number(marksPerQuestion || 1), 1);

    const test = await MockTest.create({
      title: String(title).trim(),
      description: String(description).trim(),
      language,
      classLevel: normalizeContentClass(classLevel, "All"),
      questions: validQuestions.map((q) => q._id),
      duration: Number(duration) || 40,
      totalMarks: computedMarks,
      marksPerQuestion: Number(marksPerQuestion) || 1,
      negativeMarking: Number(negativeMarking) || 0,
      tabViolationLimit:
        tabViolationLimit === undefined ? 3 : Number(tabViolationLimit),
      shuffleQuestions:
        shuffleQuestions === undefined ? true : Boolean(shuffleQuestions),
      published: Boolean(published),
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Mock test created successfully.",
      test
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tests
 * Students see only published tests; admins see all tests.
 */
export async function getTests(req, res, next) {
  try {
    const filter = {};
    if (req.user.role !== "admin") {
      if (!req.user.studentClass) {
        return res.status(403).json({
          success: false,
          code: "CLASS_REQUIRED",
          message: "Please select your class (Class 11 or Class 12) to access mock tests."
        });
      }
      filter.published = true;
      filter.language = { $ne: "Hindi" };
      filter.classLevel = buildStudentClassFilter(req.user.studentClass);
    } else {
      if (req.query.published === "true") {
        filter.published = true;
      } else if (req.query.published === "false") {
        filter.published = false;
      }
      if (req.query.classLevel && req.query.classLevel !== "All") {
        filter.classLevel = req.query.classLevel;
      }
    }

    if (req.query.language && req.query.language !== "All") {
      filter.language = req.query.language;
    }

    const tests = await MockTest.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const formatted = tests.map((t) => ({
      ...t,
      questionCount: Array.isArray(t.questions) ? t.questions.length : 0
    }));

    return res.json({
      success: true,
      tests: formatted
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tests/:id
 * Returns test details with questions.
 * SECURITY: For students, correctAnswer and explanation are NEVER sent before submission!
 */
export async function getTestById(req, res, next) {
  try {
    const isAdmin = req.user.role === "admin";
    const selectFields = isAdmin
      ? "questionText options correctAnswer explanation language subject difficulty isVerified"
      : "questionText options language subject difficulty";

    const test = await MockTest.findById(req.params.id)
      .populate({
        path: "questions",
        select: selectFields
      })
      .lean();

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Mock test not found."
      });
    }

    if (!isAdmin && !test.published) {
      return res.status(403).json({
        success: false,
        message: "This mock test is not currently published."
      });
    }

    if (!isAdmin && !canStudentAccessClass(req.user.studentClass, test.classLevel)) {
      return res.status(403).json({
        success: false,
        message: req.user.studentClass
          ? `Access denied. This mock test is only for ${test.classLevel} students.`
          : "Please select your class (Class 11 or Class 12) first."
      });
    }

    if (
      !isAdmin &&
      test.shuffleQuestions !== false &&
      Array.isArray(test.questions) &&
      test.questions.length > 1
    ) {
      const attemptCount = await Result.countDocuments({
        userId: req.user._id,
        testId: test._id
      });
      const seed = `${req.user._id}:${test._id}:${attemptCount}`;
      test.questions = shuffleQuestionsForSeed(test.questions, seed);
    }

    return res.json({
      success: true,
      test
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/tests/:id
 */
export async function updateTest(req, res, next) {
  try {
    const existing = await MockTest.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Mock test not found."
      });
    }

    const {
      title,
      description,
      language,
      classLevel,
      questions,
      duration,
      totalMarks,
      marksPerQuestion,
      negativeMarking,
      tabViolationLimit,
      shuffleQuestions,
      published
    } = req.body;

    if (title !== undefined) existing.title = String(title).trim();
    if (description !== undefined) existing.description = String(description).trim();
    if (language !== undefined) existing.language = language;
    if (classLevel !== undefined) {
      existing.classLevel = normalizeContentClass(
        classLevel,
        existing.classLevel || "All"
      );
    }
    if (duration !== undefined) existing.duration = Number(duration);
    if (marksPerQuestion !== undefined)
      existing.marksPerQuestion = Number(marksPerQuestion);
    if (negativeMarking !== undefined)
      existing.negativeMarking = Number(negativeMarking);
    if (tabViolationLimit !== undefined)
      existing.tabViolationLimit = Number(tabViolationLimit);
    if (shuffleQuestions !== undefined)
      existing.shuffleQuestions = Boolean(shuffleQuestions);

    if (Array.isArray(questions)) {
      const validQuestions = await Question.find({ _id: { $in: questions } }).select(
        "_id"
      );
      existing.questions = validQuestions.map((q) => q._id);
    }

    if (totalMarks !== undefined && Number(totalMarks) > 0) {
      existing.totalMarks = Number(totalMarks);
    } else if (Array.isArray(questions)) {
      existing.totalMarks = Math.max(
        existing.questions.length * (existing.marksPerQuestion || 1),
        1
      );
    }

    if (published !== undefined) {
      if (published && existing.questions.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Cannot publish a mock test with zero questions."
        });
      }
      if (published) {
        const unverifiedCount = await Question.countDocuments({
          _id: { $in: existing.questions },
          correctAnswer: { $lt: 0 }
        });
        if (unverifiedCount > 0) {
          return res.status(400).json({
            success: false,
            message: `${unverifiedCount} question(s) still need a verified correct answer before publishing.`
          });
        }
      }
      existing.published = Boolean(published);
    }

    await existing.save();

    return res.json({
      success: true,
      message: "Mock test updated.",
      test: existing
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/tests/:id
 */
export async function deleteTest(req, res, next) {
  try {
    const deleted = await MockTest.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Mock test not found."
      });
    }

    return res.json({
      success: true,
      message: "Mock test deleted."
    });
  } catch (error) {
    next(error);
  }
}
