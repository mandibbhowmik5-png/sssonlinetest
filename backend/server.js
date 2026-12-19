import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { ensureAdminAndSeedData } from "./config/seed.js";
import authRoutes from "./routes/authRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";
import testRoutes from "./routes/testRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import ocrRoutes from "./routes/ocrRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import pyqRoutes from "./routes/pyqRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import { warmGmailTransporter } from "./services/emailService.js";

const app = express();
app.set("trust proxy", 1);

// Security & CORS middleware
app.use(helmet());

const defaultOrigins = ["http://localhost:5173"];

const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...defaultOrigins, ...configuredOrigins])
);

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, "") : "";
      if (!origin || allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later."
  }
});

const healthPayload = () => ({
  success: true,
  status: "ok",
  service: "Education Hub - MATHEMATICS SEMESTER FOR HS API",
  database: {
    connected: mongoose.connection.readyState === 1,
    name: mongoose.connection.name || null
  },
  timestamp: new Date().toISOString()
});

app.get("/", (_req, res) => {
  res.json(healthPayload());
});

app.get(["/api/health", "/health"], (_req, res) => {
  warmGmailTransporter();
  res.json(healthPayload());
});

app.use(["/api/auth", "/auth"], authLimiter, authRoutes);
app.use(["/api/questions", "/questions"], questionRoutes);
app.use(["/api/tests", "/tests"], testRoutes);
app.use(["/api/results", "/results"], resultRoutes);
app.use(["/api/ocr", "/ocr"], ocrRoutes);
app.use(["/api/admin", "/admin"], adminRoutes);
app.use(["/api/pyqs", "/pyqs"], pyqRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    console.log(
      `[BOOT] NODE_ENV=${process.env.NODE_ENV || "development"}, PORT=${PORT}, JWT_SECRET=${
        process.env.JWT_SECRET ? "set" : "MISSING"
      }, MONGO_URI=${process.env.MONGO_URI ? "set" : "MISSING"}, USE_IN_MEMORY_DB=${
        process.env.USE_IN_MEMORY_DB || "false"
      }`
    );

    if (!process.env.JWT_SECRET) {
      throw new Error(
        "JWT_SECRET is missing. Add JWT_SECRET in Render Environment Variables (or backend/.env locally)."
      );
    }
    await connectDB();
    await ensureAdminAndSeedData();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`CTET Backend API running on http://0.0.0.0:${PORT}`);
      warmGmailTransporter();
    });
  } catch (error) {
    console.log(`STARTUP ERROR: ${error.message}`);
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
