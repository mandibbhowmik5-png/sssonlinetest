import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Send,
  User
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function RegisterPage() {
  const { register, verifyRegisterOtp, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = Create Account, 2 = Verify OTP
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    preferredLanguage: "English",
    password: "",
    confirmPassword: ""
  });
  const [otp, setOtp] = useState("");
  const [inlineOtpSent, setInlineOtpSent] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpResending, setOtpResending] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get("/health").catch(() => {});
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSendInlineOtp = async () => {
    setError("");
    setOtpMessage("");
    setDemoOtp("");

    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError("Please enter a valid Gmail / email address first.");
      return;
    }

    setOtpResending(true);
    try {
      const res = await api.post("/auth/send-register-otp", {
        email: form.email.trim()
      });
      setInlineOtpSent(true);
      setOtpMessage(res.data.message);
      if (res.data.demoOtp) setDemoOtp(res.data.demoOtp);
      setOtpCooldown(30);
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot reach the backend server. Verify VITE_API_URL in Vercel or wait 30s if Render is waking up."
        );
      } else {
        setError(
          err.response?.data?.message ||
            "Could not send OTP. Check your email address and try again."
        );
      }
    } finally {
      setOtpResending(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Full name, email address, and password are required.");
      return;
    }

    if (form.phone && !/^\d{10}$/.test(form.phone.trim())) {
      setError("Please enter a valid 10-digit mobile number or leave it blank.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        preferredLanguage: form.preferredLanguage,
        password: form.password
      };
      if (otp.trim()) {
        payload.otp = otp.trim();
      }

      const data = await register(payload);

      if (data.requiresVerification) {
        setPendingEmail(data.email || form.email.trim().toLowerCase());
        setOtpMessage(data.message || "A 6-digit OTP has been sent to your email.");
        if (data.demoOtp) setDemoOtp(data.demoOtp);
        setOtpCooldown(30);
        setStep(2);
      } else {
        navigate(data.user?.studentClass ? "/dashboard" : "/select-class", {
          replace: true
        });
      }
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot reach the backend server. Verify VITE_API_URL in Vercel (and redeploy), CLIENT_URL in Render, or wait 30s if Render is waking up."
        );
      } else {
        setError(
          err.response?.data?.message ||
            "Registration failed. Please check your details."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    setSubmitting(true);
    try {
      const verifiedUser = await verifyRegisterOtp({
        email: pendingEmail,
        otp: otp.trim()
      });
      navigate(verifiedUser?.studentClass ? "/dashboard" : "/select-class", {
        replace: true
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid or expired OTP. Please check the code or resend."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setOtpMessage("");
    setOtpResending(true);
    try {
      const res = await api.post("/auth/send-register-otp", {
        email: pendingEmail
      });
      setOtpMessage(res.data.message);
      if (res.data.demoOtp) setDemoOtp(res.data.demoOtp);
      setOtpCooldown(30);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not resend OTP. Please try again."
      );
    } finally {
      setOtpResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4 sm:p-6">
      <div className="portal-card w-full max-w-[520px] p-6 sm:p-8 border border-slate-200/80">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1e3a8a] text-white shadow-md mb-3">
            {step === 1 ? (
              <BookOpenCheck className="w-6 h-6" />
            ) : (
              <KeyRound className="w-6 h-6" />
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#1e3a8a]">
            {step === 1 ? "Student Registration" : "Verify Your Gmail OTP"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Education Hub — MATHEMATICS SEMESTER FOR HS
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleCreateAccount} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="Enter your full name..."
                  className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-bold text-[#334155]">
                    Gmail / Email Address
                  </label>
                  <button
                    type="button"
                    disabled={otpResending || otpCooldown > 0}
                    onClick={handleSendInlineOtp}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2563eb] hover:underline disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>
                      {otpResending
                        ? "Sending..."
                        : otpCooldown > 0
                        ? `Resend (${otpCooldown}s)`
                        : "Send OTP"}
                    </span>
                  </button>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      handleChange("email", e.target.value);
                      if (inlineOtpSent) setInlineOtpSent(false);
                    }}
                    placeholder="you@gmail.com"
                    className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">
                  Mobile Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      handleChange(
                        "phone",
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="10-digit number"
                    className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1">
                Preferred Exam Language
              </label>
              <select
                value={form.preferredLanguage}
                onChange={(e) =>
                  handleChange("preferredLanguage", e.target.value)
                }
                className="w-full px-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg bg-white focus:outline-none focus:border-[#3b82f6]"
              >
                <option value="English">English</option>
                <option value="Bengali">বাংলা (Bengali)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#334155] mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) =>
                      handleChange("confirmPassword", e.target.value)
                    }
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                  />
                </div>
              </div>
            </div>

            {inlineOtpSent && (
              <div className="p-3.5 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] space-y-2">
                {otpMessage && (
                  <p className="text-xs font-bold text-[#15803d] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{otpMessage}</span>
                  </p>
                )}
                {demoOtp && (
                  <p className="text-xs font-bold text-[#1e3a8a]">
                    Local Dev OTP:{" "}
                    <span className="font-mono text-sm">{demoOtp}</span>
                  </p>
                )}
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Enter 6-digit OTP from Gmail..."
                    className="w-full pl-10 pr-3.5 py-2 border-2 border-[#cbd5e1] rounded-lg bg-white text-sm font-bold tracking-widest focus:outline-none focus:border-[#3b82f6]"
                  />
                </div>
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
              className="w-full py-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-base transition disabled:opacity-60"
            >
              {submitting
                ? "Processing..."
                : inlineOtpSent
                ? "Verify OTP & Create Account"
                : "Create Account & Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="p-4 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] text-sm text-[#1e3a8a] space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
                <span>{otpMessage}</span>
              </div>
              <p className="text-xs text-slate-600">
                Email: <strong>{pendingEmail}</strong> (valid for 10 minutes)
              </p>
              {demoOtp && (
                <p className="text-xs font-bold text-[#15803d] pt-1">
                  Local Dev OTP (Gmail SMTP not set):{" "}
                  <span className="font-mono text-sm">{demoOtp}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1.5">
                Enter 6-Digit Verification OTP
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit OTP..."
                  className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg text-base tracking-widest font-bold focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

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
              className="w-full py-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-base transition disabled:opacity-60"
            >
              {submitting ? "Verifying OTP..." : "Verify OTP & Enter Dashboard"}
            </button>

            <div className="flex items-center justify-between pt-2 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp("");
                  setError("");
                }}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#1e3a8a]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Edit Details</span>
              </button>

              <button
                type="button"
                disabled={otpResending || otpCooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1.5 font-bold text-[#2563eb] hover:underline disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {otpResending
                    ? "Sending..."
                    : otpCooldown > 0
                    ? `Resend OTP in ${otpCooldown}s`
                    : "Resend OTP"}
                </span>
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-slate-200 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link to="/login" className="font-bold text-[#2563eb] hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
