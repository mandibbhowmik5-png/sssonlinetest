import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AdminSignupPage from "./pages/AdminSignupPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import SelectClassPage from "./pages/SelectClassPage";
import StudentDashboard from "./student/StudentDashboard";
import PracticeQuestionBank from "./student/PracticeQuestionBank";
import PyqLibraryPage from "./student/PyqLibraryPage";
import ExamPage from "./student/ExamPage";
import ResultPage from "./student/ResultPage";
import AdminDashboard from "./admin/AdminDashboard";

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/admin/signup" element={<AdminSignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
              <Route path="/select-class" element={<SelectClassPage />} />
            </Route>

            <Route
              element={<ProtectedRoute allowedRoles={["student", "admin"]} />}
            >
              <Route path="/dashboard" element={<StudentDashboard />} />
              <Route path="/practice" element={<PracticeQuestionBank />} />
              <Route path="/pyqs" element={<PyqLibraryPage />} />
              <Route path="/exam/:id" element={<ExamPage />} />
              <Route path="/results/:id" element={<ResultPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route path="/admin" element={<AdminDashboard />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
