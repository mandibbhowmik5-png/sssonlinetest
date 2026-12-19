import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  BookOpenCheck,
  CheckCircle2,
  GraduationCap,
  Lock,
  LogOut
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const CLASS_OPTIONS = [
  {
    value: "Class 11",
    title: "Class 11",
    subtitle: "MATHEMATICS SEMESTER FOR HS — Class XI",
    description:
      "Access Class 11 mock tests, practice question bank, and Class 11 leaderboards."
  },
  {
    value: "Class 12",
    title: "Class 12",
    subtitle: "MATHEMATICS SEMESTER FOR HS — Class XII",
    description:
      "Access Class 12 mock tests, practice question bank, and Class 12 leaderboards."
  }
];

export default function SelectClassPage() {
  const { user, isAuthenticated, selectStudentClass, logout } = useAuth();
  const navigate = useNavigate();

  const [selected, setSelected] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  if (user.studentClass) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleConfirmClass = async (classChoice) => {
    setError("");
    setSelected(classChoice);
    setSaving(true);
    try {
      await selectStudentClass(classChoice);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save your class selection. Please try again."
      );
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4 sm:p-6">
      <div className="portal-card w-full max-w-2xl p-6 sm:p-8 border border-slate-200/80">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1e3a8a] text-white shadow-md mb-3">
            <GraduationCap className="w-7 h-7" />
          </div>
          <span className="block text-xs font-bold uppercase tracking-wider text-[#2563eb]">
            Education Hub • MATHEMATICS SEMESTER FOR HS
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1e3a8a] mt-1">
            Select Your Class
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Welcome, <strong>{user.name}</strong>! Press <strong>Class 11</strong> or{" "}
            <strong>Class 12</strong> to enter your portal.
          </p>
        </div>

        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-900">
          <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>Important:</strong> Once you choose Class 11 or Class 12, your
            account is locked to that class so you can only access your own class
            mock tests, practice questions, and leaderboards.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CLASS_OPTIONS.map((opt) => {
            const isPicking = saving && selected === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={saving}
                onClick={() => handleConfirmClass(opt.value)}
                className={`group text-left rounded-2xl border-2 p-5 transition-all flex flex-col justify-between gap-4 ${
                  selected === opt.value
                    ? "border-[#2563eb] bg-[#eff6ff] shadow-md"
                    : "border-slate-200 bg-white hover:border-[#3b82f6] hover:bg-[#eff6ff]/50 hover:shadow-md"
                } disabled:opacity-60`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e3a8a] text-white font-extrabold text-sm">
                      {opt.value === "Class 11" ? "XI" : "XII"}
                    </span>
                    <BookOpenCheck className="w-5 h-5 text-[#2563eb] opacity-70 group-hover:opacity-100" />
                  </div>
                  <h2 className="text-xl font-extrabold text-[#1e3a8a]">
                    {opt.title}
                  </h2>
                  <p className="text-xs font-semibold text-[#2563eb] mt-0.5">
                    {opt.subtitle}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                    {opt.description}
                  </p>
                </div>

                <div className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-[#2563eb] group-hover:bg-[#1d4ed8] text-white font-bold text-sm shadow-sm transition">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isPicking ? "Entering..." : `Enter ${opt.title}`}</span>
                </div>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold text-center"
          >
            {error}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Signed in as {user.email}</span>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
            className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-[#dc2626]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
