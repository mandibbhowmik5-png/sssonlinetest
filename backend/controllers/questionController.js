import Question from "../models/Question.js";
import MockTest from "../models/MockTest.js";
import {
  buildStudentClassFilter,
  canStudentAccessClass,
  normalizeContentClass
} from "../utils/classAccess.js";

function normalizeTextForDuplicateCheck(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function validateQuestionPayload(item) {
  const questionText = String(item.questionText || item.question || "").trim();
  const options = Array.isArray(item.options)
    ? item.options.map((opt) => String(opt || "").trim())
    : [];
  const correctAnswer = Number(item.correctAnswer);
  const language = ["English", "Hindi", "Bengali"].includes(item.language)
    ? item.language
    : "English";
  const subject = String(item.subject || "Mathematics").trim();
  const classLevel = normalizeContentClass(item.classLevel, "All");
  const difficulty = ["Easy", "Medium", "Hard"].includes(item.difficulty)
    ? item.difficulty
    : "Medium";
  const explanation = String(item.explanation || "").trim();

  if (!questionText) {
    return { error: "Question text is required." };
  }
  if (options.length !== 4 || options.some((opt) => !opt)) {
    return { error: "Each question must have 4 non-empty options." };
  }
  if (!Number.isInteger(correctAnswer) || correctAnswer < -1 || correctAnswer > 3) {
    return { error: "correctAnswer must be 0-3 (or -1 if unverified)." };
  }

  return {
    data: {
      questionText,
      options,
      correctAnswer,
      explanation,
      language,
      subject,
      classLevel,
      difficulty,
      isVerified: correctAnswer >= 0
    }
  };
}

/**
 * POST /api/questions
 * Create a single question or bulk array of questions (Admin only).
 * Automatically skips duplicates by normalized questionText + language.
 */
export async function createQuestions(req, res, next) {
  try {
    const incoming = Array.isArray(req.body.questions)
      ? req.body.questions
      : [req.body];

    if (incoming.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No questions provided."
      });
    }

    const existingQuestions = await Question.find({}, "questionText language").lean();
    const existingSet = new Set(
      existingQuestions.map(
        (q) => `${q.language}::${normalizeTextForDuplicateCheck(q.questionText)}`
      )
    );

    const toInsert = [];
    const skippedDuplicates = [];

    for (const raw of incoming) {
      const { error, data } = validateQuestionPayload(raw);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error
        });
      }

      const key = `${data.language}::${normalizeTextForDuplicateCheck(
        data.questionText
      )}`;
      if (existingSet.has(key)) {
        skippedDuplicates.push(data.questionText);
        continue;
      }

      existingSet.add(key);
      toInsert.push({
        ...data,
        createdBy: req.user._id
      });
    }

    const created = toInsert.length > 0 ? await Question.insertMany(toInsert) : [];

    return res.status(201).json({
      success: true,
      message: `${created.length} question(s) saved.${
        skippedDuplicates.length > 0
          ? ` ${skippedDuplicates.length} duplicate(s) skipped.`
          : ""
      }`,
      questions: created,
      question: created[0] || null,
      skippedDuplicatesCount: skippedDuplicates.length
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/questions
 * List and filter question bank (Admin only).
 */
export async function getQuestions(req, res, next) {
  try {
    const { language, subject, classLevel, difficulty, verified, search, limit = 100, page = 1 } =
      req.query;

    const filter = {};
    if (language && language !== "All") filter.language = language;
    if (subject && subject !== "All") filter.subject = subject;
    if (classLevel && classLevel !== "All") filter.classLevel = classLevel;
    if (difficulty && difficulty !== "All") filter.difficulty = difficulty;
    if (verified === "true") filter.isVerified = true;
    if (verified === "false") filter.isVerified = false;
    if (search && String(search).trim()) {
      filter.questionText = {
        $regex: String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i"
      };
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
    const parsedPage = Math.max(Number(page) || 1, 1);

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .sort({ createdAt: -1 })
        .skip((parsedPage - 1) * parsedLimit)
        .limit(parsedLimit)
        .lean(),
      Question.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      questions,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/questions/:id
 */
export async function updateQuestion(req, res, next) {
  try {
    const { error, data } = validateQuestionPayload(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error
      });
    }

    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Question not found."
      });
    }

    return res.json({
      success: true,
      message: "Question updated.",
      question: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/questions/:id
 */
export async function deleteQuestion(req, res, next) {
  try {
    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Question not found."
      });
    }

    // Remove references from any MockTest containing this question
    await MockTest.updateMany(
      { questions: deleted._id },
      { $pull: { questions: deleted._id } }
    );

    return res.json({
      success: true,
      message: "Question deleted."
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/questions/practice
 * Student Question Bank listing (verified questions only; answers & explanations withheld until checked).
 */
export async function getPracticeQuestions(req, res, next) {
  try {
    const {
      language,
      subject,
      classLevel,
      difficulty,
      search,
      limit = 20,
      page = 1
    } = req.query;

    const isAdmin = req.user.role === "admin";
    if (!isAdmin && !req.user.studentClass) {
      return res.status(403).json({
        success: false,
        code: "CLASS_REQUIRED",
        message: "Please select your class (Class 11 or Class 12) to practice questions."
      });
    }

    const filter = {
      isVerified: true,
      correctAnswer: { $gte: 0 },
      language: { $ne: "Hindi" },
      subject: "Mathematics"
    };
    if (!isAdmin) {
      filter.classLevel = buildStudentClassFilter(req.user.studentClass);
    } else if (classLevel && classLevel !== "All") {
      filter.classLevel = classLevel;
    }
    if (language && language !== "All") filter.language = language;
    if (subject && subject !== "All") filter.subject = subject;
    if (difficulty && difficulty !== "All") filter.difficulty = difficulty;
    if (search && String(search).trim()) {
      filter.questionText = {
        $regex: String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i"
      };
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const parsedPage = Math.max(Number(page) || 1, 1);

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .select("questionText options language subject classLevel difficulty createdAt")
        .sort({ createdAt: -1 })
        .skip((parsedPage - 1) * parsedLimit)
        .limit(parsedLimit)
        .lean(),
      Question.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      questions,
      total,
      page: parsedPage,
      pages: Math.max(1, Math.ceil(total / parsedLimit))
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/questions/practice/:id/check
 * Validates a student's chosen option for a single practice question and reveals Right/Wrong + explanation.
 */
export async function checkPracticeAnswer(req, res, next) {
  try {
    const selectedOption = Number(req.body.selectedOption);
    if (
      !Number.isInteger(selectedOption) ||
      selectedOption < 0 ||
      selectedOption > 3
    ) {
      return res.status(400).json({
        success: false,
        message: "selectedOption must be 0, 1, 2, or 3."
      });
    }

    const question = await Question.findById(req.params.id)
      .select("correctAnswer explanation isVerified classLevel")
      .lean();

    if (!question || question.correctAnswer < 0) {
      return res.status(404).json({
        success: false,
        message: "Verified practice question not found."
      });
    }

    if (
      req.user.role !== "admin" &&
      !canStudentAccessClass(req.user.studentClass, question.classLevel)
    ) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This question belongs to ${question.classLevel}.`
      });
    }

    const isCorrect = selectedOption === question.correctAnswer;

    return res.json({
      success: true,
      questionId: req.params.id,
      selectedOption,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation || ""
    });
  } catch (error) {
    next(error);
  }
}
