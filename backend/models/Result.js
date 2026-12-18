import mongoose from "mongoose";

const answerEntrySchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true
    },
    selectedOption: {
      type: Number,
      min: 0,
      max: 3,
      default: null
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    markedForReview: {
      type: Boolean,
      default: false
    }
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MockTest",
      required: true
    },
    answers: {
      type: [answerEntrySchema],
      default: []
    },
    score: {
      type: Number,
      required: true
    },
    totalMarks: {
      type: Number,
      required: true
    },
    totalQuestions: {
      type: Number,
      required: true
    },
    attemptedCount: {
      type: Number,
      required: true
    },
    correctCount: {
      type: Number,
      required: true
    },
    incorrectCount: {
      type: Number,
      required: true
    },
    unansweredCount: {
      type: Number,
      required: true
    },
    percentage: {
      type: Number,
      required: true
    },
    timeTaken: {
      type: Number,
      required: true,
      min: 0
    },
    autoSubmitted: {
      type: Boolean,
      default: false
    },
    submissionReason: {
      type: String,
      enum: ["manual", "timer_expired", "tab_violation"],
      default: "manual"
    },
    tabSwitchCount: {
      type: Number,
      default: 0
    },
    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  { versionKey: false }
);

resultSchema.index({ userId: 1, submittedAt: -1 });
resultSchema.index({ testId: 1, submittedAt: -1 });

export default mongoose.model("Result", resultSchema);
