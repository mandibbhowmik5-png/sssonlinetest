import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { BookOpenCheck, Lock, Mail, Phone, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    preferredLanguage: "English",
    password: "",
    confirmPassword: ""
  });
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        preferredLanguage: form.preferredLanguage,
        password: form.password
      });
      navigate("/dashboard", { replace: true });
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

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4 sm:p-6">
      <div className="portal-card w-full max-w-[520px] p-6 sm:p-8 border border-slate-200/80">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1e3a8a] text-white shadow-md mb-3">
            <BookOpenCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1e3a8a]">
            Student Registration
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Education Hub — Central Teacher Eligibility Test
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              <label className="block text-sm font-bold text-[#334155] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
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
                  className="w-full pl-10 pr-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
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
              onChange={(e) => handleChange("preferredLanguage", e.target.value)}
              className="w-full px-3.5 py-2.5 border-2 border-[#cbd5e1] rounded-lg bg-white focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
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
                  className="w-full pl-10 pr-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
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
                  onChange={(e) => handleChange("confirmPassword", e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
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
            className="w-full py-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-base transition disabled:opacity-60"
          >
            {submitting ? "Creating Account..." : "Register & Enter Dashboard"}
          </button>
        </form>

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
