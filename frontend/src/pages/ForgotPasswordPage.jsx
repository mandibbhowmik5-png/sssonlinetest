import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import api from "../services/api";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", {
        email: email.trim()
      });
      setMessage(res.data.message);
      if (res.data.demoResetCode) {
        setDemoCode(res.data.demoResetCode);
      }
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!code.trim() || newPassword.length < 6) {
      setError("Enter the 6-digit code and a new password (min 6 characters).");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", {
        email: email.trim(),
        code: code.trim(),
        newPassword
      });
      setMessage(res.data.message);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || "Password reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4">
      <div className="portal-card w-full max-w-[460px] p-6 sm:p-8 border border-slate-200/80">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1e3a8a] text-white mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1e3a8a]">Reset Password</h1>
          <p className="text-sm text-slate-500 mt-1">
            Recover access to your CTET Mock Test account
          </p>
        </div>

        {step === 1 && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1.5">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold transition disabled:opacity-60"
            >
              {loading ? "Generating Code..." : "Send Reset Code"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {message && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-[#1e3a8a] text-sm">
                {message}
                {demoCode && (
                  <p className="mt-1 font-bold">
                    Local Dev Reset Code: <span className="font-mono">{demoCode}</span>
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1">
                6-Digit Reset Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter 6-digit code"
                className="w-full px-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold transition disabled:opacity-60"
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="text-center space-y-4">
            <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-[#15803d] font-semibold">
              {message}
            </div>
            <Link
              to="/login"
              className="inline-block w-full py-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold transition"
            >
              Go to Login
            </Link>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-200 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#1e3a8a]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
