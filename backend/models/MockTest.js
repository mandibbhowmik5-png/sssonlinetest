import mongoose from "mongoose";

const mockTestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Test title is required"],
      trim: true,
      maxlength: 180
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    language: {
      type: String,
      enum: ["English", "Hindi", "Bengali", "Multilingual"],
      default: "English"
    },
    classLevel: {
      type: String,
      enum: ["Class 11", "Class 12", "All"],
      default: "All"
    },
    questions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question"
      }
    ],
    duration: {
      type: Number,
      required: true,
      min: 1,
      max: 300,
      default: 40
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1,
      default: 50
    },
    marksPerQuestion: {
      type: Number,
      default: 1,
      min: 0.25
    },
    negativeMarking: {
      type: Number,
      default: 0,
      min: 0
    },
    // 0 disables auto-submit on tab switch; >0 auto-submits after N violations
    tabViolationLimit: {
      type: Number,
      default: 3,
      min: 0,
      max: 20
    },
    shuffleQuestions: {
      type: Boolean,
      default: true
    },
    published: {
      type: Boolean,
      default: false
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

mockTestSchema.index({ published: 1, classLevel: 1, language: 1 });

export default mongoose.model("MockTest", mockTestSchema);
