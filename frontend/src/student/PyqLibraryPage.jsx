import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Search
} from "lucide-react";
import Navbar from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import { formatFileSize, openPyqPdf } from "../utils/pyqActions";

export default function PyqLibraryPage() {
  const { user, isAdmin } = useAuth();
  const { t } = useLanguage();

  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [langFilter, setLangFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");
  const [openingId, setOpeningId] = useState("");

  const loadPyqs = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (langFilter !== "All") params.language = langFilter;
      if (isAdmin && classFilter !== "All") params.classLevel = classFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/pyqs", { params });
      setPyqs(res.data.pyqs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load PYQ PDFs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPyqs();
  }, [langFilter, classFilter]);

  const handleOpen = async (pyq, download = false) => {
    setError("");
    setOpeningId(pyq._id);
    try {
      await openPyqPdf(pyq, download);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to open PYQ PDF.");
    } finally {
      setOpeningId("");
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-12">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        <section className="portal-card p-6 border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link
                to={isAdmin ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] hover:underline mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isAdmin ? "Back to Admin Panel" : t.backToDashboard}</span>
              </Link>
              <h1 className="text-2xl font-bold text-[#1e3a8a] flex items-center gap-2">
                <FileText className="w-6 h-6 text-[#2563eb]" />
                <span>Previous Year Question Papers (PYQ PDFs)</span>
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {isAdmin
                  ? "Viewing PYQ PDFs for both Class 11 and Class 12."
                  : `Showing MATHEMATICS SEMESTER FOR HS PYQ PDFs for ${user?.studentClass || "your class"}.`}
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 ${
              isAdmin ? "sm:grid-cols-3" : "sm:grid-cols-2"
            } gap-3 bg-[#f8fafc] p-4 rounded-xl border border-slate-200`}
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadPyqs()}
                placeholder="Search title or year & press Enter..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>

            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="All">All Languages</option>
              <option value="English">English</option>
              <option value="Bengali">Bengali</option>
            </select>

            {isAdmin && (
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-2 border border-indigo-300 rounded-lg text-sm bg-indigo-50/50 font-semibold text-indigo-900"
              >
                <option value="All">Both (Class 11 & 12)</option>
                <option value="Class 11">Class 11 Only</option>
                <option value="Class 12">Class 12 Only</option>
              </select>
            )}
          </div>
        </section>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Loading PYQ PDFs..." />
        ) : pyqs.length === 0 ? (
          <div className="portal-card p-10 text-center text-slate-500 border border-slate-200">
            No PYQ PDFs available for your class yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pyqs.map((pyq) => (
              <div
                key={pyq._id}
                className="portal-card p-5 border border-slate-200 border-l-4 border-l-[#2563eb] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#eff6ff] text-[#1e3a8a] border border-blue-200">
                      {pyq.language}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                      {pyq.classLevel === "All" ? "Class 11 & 12" : pyq.classLevel}
                    </span>
                    {pyq.year && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Year: {pyq.year}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-[#1e3a8a]">
                    {pyq.title}
                  </h2>
                  {pyq.description && (
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      {pyq.description}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mt-2">
                    {pyq.hasFile
                      ? `${pyq.fileName} (${formatFileSize(pyq.fileSize)})`
                      : "External PDF Resource"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={openingId === pyq._id}
                    onClick={() => handleOpen(pyq, false)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{openingId === pyq._id ? "Opening..." : "Open PDF"}</span>
                  </button>

                  {pyq.hasFile && (
                    <button
                      type="button"
                      disabled={openingId === pyq._id}
                      onClick={() => handleOpen(pyq, true)}
                      className="py-2 px-3 rounded-lg bg-[#eff6ff] hover:bg-blue-100 text-[#1e3a8a] border border-blue-200 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
