import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpenCheck, Database, FileText, Globe, LogOut, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isAdmin ? "/admin" : "/dashboard"}
          className="flex items-center gap-2.5 group"
        >
          <div className="w-10 h-10 rounded-lg bg-[#1e3a8a] text-white flex items-center justify-center shadow-sm group-hover:bg-[#2563eb] transition">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#1e3a8a] leading-tight">
              {t.portalTitle}
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">
              {t.portalSubtitle}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          {isAdmin && (
            <nav className="flex items-center gap-1.5 flex-wrap">
              <Link
                to="/admin"
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  location.pathname === "/admin"
                    ? "bg-[#1e3a8a] text-white"
                    : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                }`}
              >
                Admin Panel
              </Link>
              <Link
                to="/dashboard"
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  location.pathname === "/dashboard"
                    ? "bg-[#2563eb] text-white"
                    : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                }`}
              >
                Mock Tests (11 & 12)
              </Link>
              <Link
                to="/practice"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  location.pathname === "/practice"
                    ? "bg-[#2563eb] text-white"
                    : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Practice (11 & 12)</span>
              </Link>
              <Link
                to="/pyqs"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  location.pathname === "/pyqs"
                    ? "bg-[#2563eb] text-white"
                    : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PYQ PDFs (11 & 12)</span>
              </Link>
            </nav>
          )}

          {!isAdmin && (
            <>
              <nav className="flex items-center gap-1.5">
                <Link
                  to="/dashboard"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                    location.pathname === "/dashboard"
                      ? "bg-[#1e3a8a] text-white"
                      : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                  }`}
                >
                  Mock Tests
                </Link>
                <Link
                  to="/practice"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                    location.pathname === "/practice"
                      ? "bg-[#2563eb] text-white"
                      : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>{t.questionBankNav}</span>
                </Link>
                <Link
                  to="/pyqs"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                    location.pathname === "/pyqs"
                      ? "bg-[#2563eb] text-white"
                      : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PYQ PDFs</span>
                </Link>
              </nav>

              {user?.studentClass && (
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-extrabold">
                  {user.studentClass}
                </span>
              )}

              <div className="flex items-center gap-1.5 bg-[#f8fafc] border border-slate-200 rounded-lg px-2.5 py-1.5">
              <Globe className="w-4 h-4 text-[#2563eb]" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label={t.chooseLanguage}
                className="bg-transparent text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="English">English</option>
                <option value="Bengali">বাংলা (Bengali)</option>
              </select>
            </div>
            </>
          )}

          {user && (
            <div className="flex items-center gap-2 bg-[#eff6ff] border border-blue-200 rounded-lg px-3 py-1.5 text-xs sm:text-sm">
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" />
              ) : (
                <User className="w-4 h-4 text-[#2563eb]" />
              )}
              <span className="font-semibold text-[#1e3a8a] max-w-[140px] truncate">
                {user.name}
              </span>
              <span className="hidden md:inline-block text-[11px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#1e3a8a] text-white font-bold">
                {user.role}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-[#dc2626] hover:bg-red-100 font-semibold text-xs sm:text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
