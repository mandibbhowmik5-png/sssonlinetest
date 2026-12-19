import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    purpose: {
      type: String,
      enum: ["register", "reset"],
      default: "register"
    },
    codeHash: {
      type: String,
      required: true
    },
    pendingUser: {
      name: String,
      phone: String,
      passwordHash: String,
      preferredLanguage: String,
      studentClass: String
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  { versionKey: false }
);

otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpSchema.index({ email: 1, purpose: 1 });

export default mongoose.model("Otp", otpSchema);
