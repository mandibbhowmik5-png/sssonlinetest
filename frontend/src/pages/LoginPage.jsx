import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  BookOpenCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

export default function LoginPage() {
  const { login, verifyRegisterOtp, isAuthenticated, user } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const [portal, setPortal] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifyPendingEmail, setVerifyPendingEmail] = useState("");
  const [verifyOtp, setVerifyOtp] = useState("");
  const [verifyDemoOtp, setVerifyDemoOtp] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);

  // Pre-warm Render backend while the user types their credentials
  useEffect(() => {
    let active = true;
    const slowTimer = setTimeout(() => {
      if (active) setWakingServer(true);
    }, 1500);

    api
      .get("/health")
      .catch(() => {})
      .finally(() => {
        clearTimeout(slowTimer);
        if (active) setWakingServer(false);
      });

    return () => {
      active = false;
      clearTimeout(slowTimer);
    };
  }, []);

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
        portal
      });
      if (loggedInUser.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot reach the backend server. Verify VITE_API_URL in Vercel (and redeploy), CLIENT_URL in Render, or wait 30s if Render is waking up."
        );
      } else if (err.response?.data?.requiresVerification) {
        setVerifyPendingEmail(err.response.data.email || email.trim());
        setVerifyDemoOtp(err.response.data.demoOtp || "");
        setError(err.response.data.message);
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to sign in. Please verify your credentials."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPendingOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(verifyOtp.trim())) {
      setError("Please enter the 6-digit verification OTP.");
      return;
    }
    setSubmitting(true);
    try {
      const verifiedUser = await verifyRegisterOtp({
        email: verifyPendingEmail,
        otp: verifyOtp.trim()
      });
      navigate(verifiedUser.role === "admin" ? "/admin" : "/dashboard", {
        replace: true
      });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="portal-card w-full max-w-[490px] p-6 sm:p-8 border border-slate-200/80">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#1e3a8a] text-white shadow-md mb-3">
            <BookOpenCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#1e3a8a] tracking-tight">
            EDUCATION HUB
          </h1>
          <p className="text-sm font-semibold text-slate-600 mt-1">
            MATHEMATICS SEMESTER FOR HS
          </p>
        </div>

        {/* Language Quick Selector */}
        <div className="flex items-center justify-center gap-2 mb-5">
          {[
            { code: "English", label: "English" },
            { code: "Bengali", label: "বাংলা" }
          ].map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                language === lang.code
                  ? "bg-[#eff6ff] border-[#2563eb] text-[#1e3a8a]"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>

        {/* Role Portal Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#f8fafc] border border-slate-200 rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setPortal("student");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-bold transition ${
              portal === "student"
                ? "bg-[#2563eb] text-white shadow-sm"
                : "text-slate-600 hover:text-[#1e3a8a]"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Student Login</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPortal("admin");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-bold transition ${
              portal === "admin"
                ? "bg-[#1e3a8a] text-white shadow-sm"
                : "text-slate-600 hover:text-[#1e3a8a]"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Login</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-bold text-[#334155] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  portal === "admin"
                    ? "admin@ctetportal.in"
                    : "Enter your registered email..."
                }
                autoComplete="email"
                className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg text-base focus:outline-none focus:border-[#3b82f6] transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-bold text-[#334155]"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#2563eb] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password..."
                autoComplete="current-password"
                className="w-full pl-10 pr-10 py-2.5 border-2 border-[#cbd5e1] rounded-lg text-base focus:outline-none focus:border-[#3b82f6] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {wakingServer && (
            <div className="p-2.5 rounded-lg bg-[#eff6ff] border border-blue-200 text-[#1e3a8a] text-xs font-semibold text-center">
              Connecting to server (Render cold start may take ~30s)...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold text-center"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-base transition disabled:opacity-60 shadow-sm"
          >
            {submitting
              ? "Signing in..."
              : portal === "admin"
              ? "Sign In to Admin Panel"
              : "Sign In & Continue"}
          </button>
        </form>

        {verifyPendingEmail && (
          <form
            onSubmit={handleVerifyPendingOtp}
            className="mt-4 p-4 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] space-y-3"
          >
            <p className="text-xs font-bold text-[#1e3a8a]">
              Verify your email ({verifyPendingEmail}) with the 6-digit OTP:
            </p>
            {verifyDemoOtp && (
              <p className="text-xs font-bold text-[#15803d]">
                Local Dev OTP: <span className="font-mono">{verifyDemoOtp}</span>
              </p>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verifyOtp}
                onChange={(e) =>
                  setVerifyOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="6-digit OTP"
                className="flex-1 px-3 py-2 border border-blue-300 rounded-lg bg-white text-sm font-bold tracking-widest"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-xs sm:text-sm"
              >
                Verify
              </button>
            </div>
          </form>
        )}

        {portal === "student" ? (
          <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
            New aspirant?{" "}
            <Link
              to="/register"
              className="font-bold text-[#2563eb] hover:underline"
            >
              Create Student Account
            </Link>
          </div>
        ) : (
          <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
            Authorized administrator?{" "}
            <Link
              to="/admin/signup"
              className="font-bold text-[#1e3a8a] hover:underline"
            >
              Admin Sign Up (Owner Key)
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
