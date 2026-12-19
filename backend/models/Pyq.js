import mongoose from "mongoose";

const pyqSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "PYQ title is required"],
      trim: true,
      maxlength: 200
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    year: {
      type: String,
      trim: true,
      default: ""
    },
    classLevel: {
      type: String,
      enum: ["Class 11", "Class 12", "All"],
      default: "All"
    },
    subject: {
      type: String,
      trim: true,
      default: "Mathematics"
    },
    language: {
      type: String,
      enum: ["English", "Bengali", "Multilingual"],
      default: "English"
    },
    fileName: {
      type: String,
      trim: true,
      default: ""
    },
    mimeType: {
      type: String,
      default: "application/pdf"
    },
    fileSize: {
      type: Number,
      default: 0
    },
    // Stored persistently in MongoDB Atlas so Render restarts never lose PDFs
    pdfData: {
      type: Buffer,
      select: false
    },
    externalUrl: {
      type: String,
      trim: true,
      default: ""
    },
    uploadedBy: {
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

pyqSchema.index({ classLevel: 1, year: -1, createdAt: -1 });

export default mongoose.model("Pyq", pyqSchema);
