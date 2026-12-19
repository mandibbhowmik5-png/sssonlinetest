import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true
    },
    options: {
      type: [String],
      required: [true, "Four options are required"],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length === 4 &&
          arr.every((opt) => typeof opt === "string" && opt.trim().length > 0),
        message: "Exactly 4 non-empty options are required"
      }
    },
    // 0..3 maps to A..D; -1 means OCR could not verify the answer key yet
    correctAnswer: {
      type: Number,
      required: true,
      min: -1,
      max: 3,
      default: -1
    },
    explanation: {
      type: String,
      trim: true,
      default: ""
    },
    language: {
      type: String,
      enum: ["English", "Hindi", "Bengali"],
      default: "English"
    },
    subject: {
      type: String,
      trim: true,
      default: "Mathematics"
    },
    classLevel: {
      type: String,
      enum: ["Class 11", "Class 12", "All"],
      default: "All"
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium"
    },
    isVerified: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { versionKey: false }
);

questionSchema.index({ classLevel: 1, language: 1, subject: 1, difficulty: 1 });

export default mongoose.model("Question", questionSchema);
