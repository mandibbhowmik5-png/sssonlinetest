# CTET Online Mock Test Platform (MERN Stack)

Live Frontend: https://sssonlinetest-czt5.vercel.app/

A complete, responsive **CTET Online Mock Test Platform** built with MongoDB, Express.js, React (Vite + Tailwind CSS), Node.js, PDF.js, and Tesseract.js at **₹0 API cost**.

## Features

- **Role-Based Authentication (JWT + bcryptjs)**:
  - Student login, student registration, forgot/reset password, and protected routes.
  - Admin accounts are seeded securely from environment variables (never through public registration).
- **Trilingual Student Experience (English, हिन्दी, বাংলা)**:
  - Student dashboard with welcome banner, profile, language switcher, performance metrics, available mock tests, and past examination results.
- **Realistic CTET Online Examination Interface**:
  - 50-question / 50-mark / 40-minute default configuration (admin-configurable per test).
  - Question palette with status indicators (Answered, Not Answered, Marked for Review, Answered & Marked, Not Visited).
  - Auto-saved answers in `localStorage`, sticky countdown timer, submit confirmation dialog, and automatic submission when time expires.
  - Exam security: tab-switch and window-visibility monitoring with configurable violation warnings and auto-submit.
- **PDF & Photo to Question Scanner (₹0 Cost)**:
  - Upload multi-page PDFs or question paper photographs (JPG, JPEG, PNG).
  - Extracts selectable PDF text via `pdfjs-dist`, renders scanned PDF pages to images for OCR, and runs `tesseract.js` OCR for English, Hindi, and Bengali.
  - Parses structured MCQ JSON, flags unverified answers (`-1`) and database duplicates without inventing missing content, and lets admins edit every question before saving to MongoDB.
- **Server-Side Grading & Security**:
  - Correct answers and explanations are stripped from `GET /api/tests/:id` for students before submission.
  - Scores, accuracy, and counts are computed strictly on the backend in `POST /api/results`.
  - Students can only view their own examination results.

## Folder Structure

```text
CTET-Website/
  frontend/
    src/
      admin/       # AdminDashboard, OcrScanner, QuestionManager, TestManager, StudentResultsManager
      components/  # Navbar, ProtectedRoute, ConfirmDialog, LoadingSpinner
      context/     # AuthContext, LanguageContext (EN/HI/BN)
      hooks/       # useExamSession (timer, auto-save, tab-switch security)
      pages/       # LoginPage, RegisterPage, ForgotPasswordPage
      services/    # Axios API client
      student/     # StudentDashboard, ExamPage, ResultPage
      App.jsx
      main.jsx
  backend/
    config/        # db.js, seed.js
    controllers/   # authController, questionController, testController, resultController, ocrController, adminController
    middleware/    # authMiddleware, uploadMiddleware, errorMiddleware
    models/        # User, Question, MockTest, Result
    routes/        # authRoutes, questionRoutes, testRoutes, resultRoutes, ocrRoutes, adminRoutes
    services/      # ocrService, mcqParserService
    uploads/
    server.js
    .env
  README.md
```

## Local Setup & Installation

### 1. Backend Setup

```bash
cd CTET-Website/backend
npm install
```

Configure `CTET-Website/backend/.env`:
- For **MongoDB Atlas**, set `MONGO_URI` to your Atlas connection string and `USE_IN_MEMORY_DB=false`.
- For **instant local testing without MongoDB Atlas**, keep `USE_IN_MEMORY_DB=true` (uses `mongodb-memory-server` in development only).

Start the backend server:

```bash
npm run dev
```

The API runs on `http://localhost:5000` and automatically seeds the admin account (`admin@ctetportal.in` / `Admin@12345`), a demo student (`student@ctetportal.in` / `Student@123`), 60 multilingual CTET questions, and 3 published mock tests when `SEED_DEMO_DATA=true`.

### 2. Frontend Setup

```bash
cd CTET-Website/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Free-Tier Deployment Guide

1. **Database (MongoDB Atlas Free M0)**:
   - Create a free cluster on MongoDB Atlas, allow network access (`0.0.0.0/0` or Render IPs), and copy your `mongodb+srv://...` connection string.
2. **Backend (Render Free Web Service)**:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment Variables: `NODE_ENV=production`, `USE_IN_MEMORY_DB=false`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO_DATA=false` (or `true` once on first boot).
3. **Frontend (Vercel Free Tier)**:
   - Root Directory: `frontend`
   - Framework Preset: `Vite`
   - Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
