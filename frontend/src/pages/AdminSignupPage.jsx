import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AdminSignupPage() {
  const { registerAdmin, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    adminSecretKey: ""
  });
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.adminSecretKey.trim()
    ) {
      setError(
        "Full name, email address, password, and Owner Secret Key are required."
      );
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
      await registerAdmin({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        adminSecretKey: form.adminSecretKey.trim()
      });
      navigate("/admin", { replace: true });
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot reach the backend server. Verify VITE_API_URL in Vercel (and redeploy), CLIENT_URL in Render, or wait 30s if Render is waking up."
        );
      } else {
        setError(
          err.response?.data?.message ||
            "Admin registration failed. Verify your Owner Secret Key."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4 sm:p-6">
      <div className="portal-card w-full max-w-[520px] p-6 sm:p-8 border border-slate-200/80">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-13 h-13 p-3 rounded-xl bg-[#1e3a8a] text-white shadow-md mb-3">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#1e3a8a]">
            Administrator Sign Up
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Owner-authorized registration for Education Hub Administrators
          </p>
        </div>

        <div className="mb-5 p-3.5 rounded-lg bg-[#eff6ff] border border-[#bfdbfe] text-xs sm:text-sm text-[#1e3a8a]">
          <strong>Security Notice:</strong> Creating an administrator account
          requires the application owner&apos;s{" "}
          <code className="font-mono font-bold">ADMIN_REGISTRATION_KEY</code>.
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#334155] mb-1">
              Administrator Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                placeholder="Enter administrator name..."
                className="w-full pl-10 pr-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#334155] mb-1">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="admin@example.com"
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

          <div>
            <label className="block text-sm font-bold text-[#334155] mb-1">
              Owner Secret Key
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showKey ? "text" : "password"}
                value={form.adminSecretKey}
                onChange={(e) => handleChange("adminSecretKey", e.target.value)}
                placeholder="Enter application owner secret key..."
                className="w-full pl-10 pr-10 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle secret key visibility"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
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
            className="w-full py-3 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold text-base transition disabled:opacity-60"
          >
            {submitting
              ? "Creating Admin Account..."
              : "Create Administrator Account"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-sm text-slate-600">
          <Link to="/login" className="font-bold text-[#2563eb] hover:underline">
            Back to Login
          </Link>
          <Link
            to="/register"
            className="font-semibold text-slate-600 hover:text-[#1e3a8a]"
          >
            Student Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}
