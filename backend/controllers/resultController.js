import MockTest from "../models/MockTest.js";
import Result from "../models/Result.js";

/**
 * POST /api/results
 * Grades submitted test answers exclusively on the server and stores the Result.
 */
export async function submitTestResult(req, res, next) {
  try {
    const {
      testId,
      answers = [],
      timeTaken = 0,
      autoSubmitted = false,
      submissionReason = "manual",
      tabSwitchCount = 0
    } = req.body;

    if (!testId) {
      return res.status(400).json({
        success: false,
        message: "testId is required."
      });
    }

    const test = await MockTest.findById(testId).populate("questions");
    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Mock test not found."
      });
    }

    if (!test.published && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "This mock test is not published."
      });
    }

    const answerMap = new Map();
    if (Array.isArray(answers)) {
      for (const entry of answers) {
        if (entry && entry.questionId) {
          answerMap.set(String(entry.questionId), {
            selectedOption:
              entry.selectedOption === null || entry.selectedOption === undefined
                ? null
                : Number(entry.selectedOption),
            markedForReview: Boolean(entry.markedForReview)
          });
        }
      }
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let attemptedCount = 0;

    const gradedAnswers = test.questions.map((question) => {
      const qId = String(question._id);
      const userEntry = answerMap.get(qId);
      const selected =
        userEntry &&
        userEntry.selectedOption !== null &&
        Number.isInteger(userEntry.selectedOption) &&
        userEntry.selectedOption >= 0 &&
        userEntry.selectedOption <= 3
          ? userEntry.selectedOption
          : null;

      let isCorrect = false;
      if (selected === null) {
        unansweredCount += 1;
      } else {
        attemptedCount += 1;
        if (question.correctAnswer >= 0 && selected === question.correctAnswer) {
          isCorrect = true;
          correctCount += 1;
        } else {
          incorrectCount += 1;
        }
      }

      return {
        questionId: question._id,
        selectedOption: selected,
        isCorrect,
        markedForReview: userEntry ? userEntry.markedForReview : false
      };
    });

    const marksPerQ = Number(test.marksPerQuestion) || 1;
    const negMark = Number(test.negativeMarking) || 0;
    const rawScore = correctCount * marksPerQ - incorrectCount * negMark;
    const score = Math.max(0, Number(rawScore.toFixed(2)));
    const totalQuestions = test.questions.length;
    const maxMarks = test.totalMarks || totalQuestions * marksPerQ;
    const percentage =
      maxMarks > 0 ? Number(((score / maxMarks) * 100).toFixed(2)) : 0;

    const safeReason = ["manual", "timer_expired", "tab_violation"].includes(
      submissionReason
    )
      ? submissionReason
      : "manual";

    const maxDurationSeconds = (test.duration || 40) * 60;
    const clampedTimeTaken = Math.min(
      Math.max(0, Math.round(Number(timeTaken) || 0)),
      maxDurationSeconds
    );

    const result = await Result.create({
      userId: req.user._id,
      testId: test._id,
      answers: gradedAnswers,
      score,
      totalMarks: maxMarks,
      totalQuestions,
      attemptedCount,
      correctCount,
      incorrectCount,
      unansweredCount,
      percentage,
      timeTaken: clampedTimeTaken,
      autoSubmitted: Boolean(autoSubmitted),
      submissionReason: safeReason,
      tabSwitchCount: Math.max(0, Number(tabSwitchCount) || 0)
    });

    return res.status(201).json({
      success: true,
      message: "Examination submitted and graded.",
      resultId: result._id,
      result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/results
 * Students get only their own results; Admins get all results (with optional filters).
 */
export async function getResults(req, res, next) {
  try {
    const filter = {};
    if (req.user.role !== "admin") {
      filter.userId = req.user._id;
    } else {
      if (req.query.userId) filter.userId = req.query.userId;
      if (req.query.testId) filter.testId = req.query.testId;
    }

    const results = await Result.find(filter)
      .populate("testId", "title language duration totalMarks")
      .populate("userId", "name email")
      .sort({ submittedAt: -1 })
      .lean();

    return res.json({
      success: true,
      results
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/results/:id
 * Detailed result with full question review, correct answers, and explanations.
 * Strictly checks ownership (or admin role).
 */
export async function getResultById(req, res, next) {
  try {
    const result = await Result.findById(req.params.id)
      .populate("testId", "title description language duration totalMarks marksPerQuestion negativeMarking")
      .populate("userId", "name email phone")
      .populate({
        path: "answers.questionId",
        select: "questionText options correctAnswer explanation language subject difficulty"
      })
      .lean();

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Result not found."
      });
    }

    const ownerId = result.userId?._id
      ? String(result.userId._id)
      : String(result.userId);

    if (req.user.role !== "admin" && ownerId !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only view your own results."
      });
    }

    return res.json({
      success: true,
      result
    });
  } catch (error) {
    next(error);
  }
}
