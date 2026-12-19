import mongoose from "mongoose";
import MockTest from "../models/MockTest.js";
import Result from "../models/Result.js";
import { canStudentAccessClass } from "../utils/classAccess.js";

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

    if (
      req.user.role !== "admin" &&
      !canStudentAccessClass(req.user.studentClass, test.classLevel)
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied for this class mock test."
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
      .populate("testId", "title language classLevel duration totalMarks")
      .populate("userId", "name email studentClass")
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

/**
 * GET /api/results/leaderboard/:testId
 * Returns ranked leaderboard for a mock test using each student's best attempt.
 * Only exposes display name and score metrics (never email, phone, or answers).
 */
export async function getTestLeaderboard(req, res, next) {
  try {
    const { testId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(testId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mock test ID."
      });
    }

    const test = await MockTest.findById(testId)
      .select("title language classLevel duration totalMarks published")
      .lean();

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

    if (
      req.user.role !== "admin" &&
      !canStudentAccessClass(req.user.studentClass, test.classLevel)
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied for this class leaderboard."
      });
    }

    const aggregated = await Result.aggregate([
      {
        $match: {
          testId: new mongoose.Types.ObjectId(testId)
        }
      },
      {
        $sort: {
          score: -1,
          percentage: -1,
          timeTaken: 1,
          submittedAt: 1
        }
      },
      {
        $group: {
          _id: "$userId",
          score: { $first: "$score" },
          totalMarks: { $first: "$totalMarks" },
          percentage: { $first: "$percentage" },
          correctCount: { $first: "$correctCount" },
          totalQuestions: { $first: "$totalQuestions" },
          timeTaken: { $first: "$timeTaken" },
          submittedAt: { $first: "$submittedAt" },
          attempts: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "student"
        }
      },
      {
        $unwind: {
          path: "$student",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $sort: {
          score: -1,
          percentage: -1,
          timeTaken: 1,
          submittedAt: 1
        }
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          studentName: { $ifNull: ["$student.name", "Student"] },
          score: 1,
          totalMarks: 1,
          percentage: 1,
          correctCount: 1,
          totalQuestions: 1,
          timeTaken: 1,
          submittedAt: 1,
          attempts: 1
        }
      }
    ]);

    const currentUserId = String(req.user._id);
    const leaderboard = aggregated.map((entry, index) => ({
      rank: index + 1,
      studentName: entry.studentName,
      score: entry.score,
      totalMarks: entry.totalMarks,
      percentage: Number(Number(entry.percentage || 0).toFixed(2)),
      correctCount: entry.correctCount,
      totalQuestions: entry.totalQuestions,
      timeTaken: entry.timeTaken,
      submittedAt: entry.submittedAt,
      attempts: entry.attempts,
      isCurrentUser: String(entry.userId) === currentUserId
    }));

    const currentUserEntry = leaderboard.find((item) => item.isCurrentUser) || null;

    return res.json({
      success: true,
      test,
      totalParticipants: leaderboard.length,
      currentUserEntry,
      leaderboard
    });
  } catch (error) {
    next(error);
  }
}
