import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Globe,
  PlayCircle,
  ShieldAlert,
  Trophy,
  UserCheck
} from "lucide-react";
import Navbar from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import CircularProgress from "../components/CircularProgress";
import LeaderboardModal from "../components/LeaderboardModal";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

export default function StudentDashboard() {
  const { user, isAdmin, updateUserLocal } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [testLangFilter, setTestLangFilter] = useState("All");
  const [testClassFilter, setTestClassFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [leaderboardTest, setLeaderboardTest] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const [testsRes, resultsRes] = await Promise.all([
          api.get("/tests"),
          api.get("/results")
        ]);
        if (!active) return;
        setTests(testsRes.data.tests || []);
        setResults(resultsRes.data.results || []);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Failed to load dashboard data."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const handleLanguageChange = async (newLang) => {
    setLanguage(newLang);
    setProfileSaving(true);
    try {
      const res = await api.put("/auth/me", { preferredLanguage: newLang });
      if (res.data?.user) {
        updateUserLocal(res.data.user);
      }
    } catch {
      // Keep UI language changed even if network update fails silently
    } finally {
      setProfileSaving(false);
    }
  };

  const stats = useMemo(() => {
    const totalAttempted = results.length;
    if (totalAttempted === 0) {
      return {
        totalAttempted: 0,
        avgPercentage: 0,
        bestPercentage: 0,
        totalCorrect: 0
      };
    }
    const sumPct = results.reduce((acc, r) => acc + (r.percentage || 0), 0);
    const bestPct = Math.max(...results.map((r) => r.percentage || 0));
    const totalCorrect = results.reduce(
      (acc, r) => acc + (r.correctCount || 0),
      0
    );
    return {
      totalAttempted,
      avgPercentage: Number((sumPct / totalAttempted).toFixed(1)),
      bestPercentage: Number(bestPct.toFixed(1)),
      totalCorrect
    };
  }, [results]);

  const filteredTests = useMemo(() => {
    let visible = tests.filter((item) => item.language !== "Hindi");
    if (isAdmin && testClassFilter !== "All") {
      visible = visible.filter(
        (item) => item.classLevel === testClassFilter || item.classLevel === "All"
      );
    }
    if (testLangFilter === "All") return visible;
    return visible.filter(
      (item) =>
        item.language === testLangFilter || item.language === "Multilingual"
    );
  }, [tests, testLangFilter, testClassFilter, isAdmin]);

  const formatDuration = (seconds) => {
    const mins = Math.floor((seconds || 0) / 60);
    const secs = (seconds || 0) % 60;
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Welcome & Profile Banner */}
        <section className="portal-card p-6 border border-slate-200/80">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563eb] bg-[#eff6ff] px-3 py-1 rounded-full border border-blue-200">
                  <UserCheck className="w-3.5 h-3.5" />
                  Education Hub • MATHEMATICS SEMESTER FOR HS
                </span>
                {user?.studentClass && (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-[#15803d] bg-green-50 px-3 py-1 rounded-full border border-green-200">
                    {user.studentClass} Portal
                  </span>
                )}
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-indigo-800 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                    Admin Access (Class 11 & 12)
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1e3a8a] mt-2">
                {t.welcomeBack}, {user?.name}!
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {user?.email}
                {user?.phone ? ` • +91 ${user.phone}` : ""}
              </p>
            </div>

            {/* Language Chooser Card */}
            <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1e3a8a]">
                <Globe className="w-4 h-4 text-[#2563eb]" />
                <span>{t.chooseLanguage}:</span>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { code: "English", label: "English" },
                  { code: "Bengali", label: "বাংলা" }
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    disabled={profileSaving}
                    onClick={() => handleLanguageChange(opt.code)}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-bold border transition ${
                      language === opt.code
                        ? "bg-[#2563eb] text-white border-[#2563eb] shadow-sm"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-[#eff6ff]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Performance Statistics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                <span>{t.totalAttempted}</span>
                <BookOpen className="w-4 h-4 text-[#2563eb]" />
              </div>
              <p className="text-2xl font-bold text-[#1e3a8a] mt-2">
                {stats.totalAttempted}
              </p>
            </div>

            <div className="bg-[#eff6ff] border border-blue-200 rounded-xl p-4 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-slate-600 text-xs font-semibold uppercase">
                  <BarChart3 className="w-4 h-4 text-[#2563eb]" />
                  <span>{t.averageScore}</span>
                </div>
                <p className="text-xl font-bold text-[#1e3a8a] mt-2">
                  {stats.avgPercentage}%
                </p>
              </div>
              <CircularProgress
                percentage={stats.avgPercentage}
                size={52}
                strokeWidth={5}
              />
            </div>

            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-green-800 text-xs font-semibold uppercase">
                  <Award className="w-4 h-4 text-[#16a34a]" />
                  <span>{t.bestScore}</span>
                </div>
                <p className="text-xl font-bold text-[#15803d] mt-2">
                  {stats.bestPercentage}%
                </p>
              </div>
              <CircularProgress
                percentage={stats.bestPercentage}
                size={52}
                strokeWidth={5}
              />
            </div>

            <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                <span>Total {t.correct}</span>
                <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
              </div>
              <p className="text-2xl font-bold text-[#1e3a8a] mt-2">
                {stats.totalCorrect}
              </p>
            </div>
          </div>

          {/* Student Question Bank Practice & PYQ PDF Quick Banners */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#eff6ff] border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#1e3a8a]">
                  {t.practiceTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  {t.practiceSubtitle}
                </p>
              </div>
              <Link
                to="/practice"
                className="px-4 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm text-center whitespace-nowrap shadow-sm transition"
              >
                {t.openPracticeBtn}
              </Link>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#1e3a8a]">
                  Previous Year Question Papers (PYQ PDFs)
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  View and download {user?.studentClass || "Class 11 & 12"} PYQ PDFs.
                </p>
              </div>
              <Link
                to="/pyqs"
                className="px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-[#1d4ed8] text-white font-bold text-sm text-center whitespace-nowrap shadow-sm transition"
              >
                Open PYQ PDFs
              </Link>
            </div>
          </div>
        </section>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-[#dc2626] font-semibold text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Loading available mock tests & results..." />
        ) : (
          <>
            {/* Available Mock Tests */}
            <section className="portal-card p-6 border border-slate-200/80">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-xl font-bold text-[#1e3a8a]">
                    {t.availableTests}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {t.positiveRule}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isAdmin && (
                    <div className="flex items-center gap-1.5 mr-2">
                      {[
                        { value: "All", label: "All Classes" },
                        { value: "Class 11", label: "Class 11" },
                        { value: "Class 12", label: "Class 12" }
                      ].map((cls) => (
                        <button
                          key={cls.value}
                          type="button"
                          onClick={() => setTestClassFilter(cls.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                            testClassFilter === cls.value
                              ? "bg-indigo-700 text-white border-indigo-700"
                              : "bg-indigo-50/50 text-indigo-800 border-indigo-200 hover:bg-indigo-100"
                          }`}
                        >
                          {cls.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {["All", "English", "Bengali"].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setTestLangFilter(lang)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                        testLangFilter === lang
                          ? "bg-[#1e3a8a] text-white border-[#1e3a8a]"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTests.length === 0 ? (
                <div className="text-center py-10 bg-[#f8fafc] rounded-xl border border-dashed border-slate-300 text-slate-500">
                  {t.noTestsAvailable}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTests.map((test) => (
                    <div
                      key={test._id}
                      className="bg-[#f8fafc] border border-slate-200 border-l-4 border-l-[#3b82f6] rounded-xl p-5 flex flex-col justify-between hover:shadow-md transition"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#eff6ff] text-[#1e3a8a] border border-blue-200">
                              {test.language}
                            </span>
                            {test.classLevel && (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                                {test.classLevel === "All"
                                  ? "Class 11 & 12"
                                  : test.classLevel}
                              </span>
                            )}
                          </div>
                          {test.tabViolationLimit > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              <ShieldAlert className="w-3 h-3" />
                              Proctored
                            </span>
                          )}
                        </div>

                        <h4 className="text-lg font-bold text-[#1e3a8a] leading-snug">
                          {test.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-600 mt-2 line-clamp-3">
                          {test.description ||
                            "MATHEMATICS SEMESTER FOR HS online examination practice paper."}
                        </p>

                        <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-white rounded-lg p-2.5 border border-slate-200 text-xs">
                          <div>
                            <div className="font-bold text-[#1e3a8a] text-sm">
                              {test.questionCount}
                            </div>
                            <div className="text-slate-500">{t.questionsLabel}</div>
                          </div>
                          <div>
                            <div className="font-bold text-[#1e3a8a] text-sm">
                              {test.totalMarks}
                            </div>
                            <div className="text-slate-500">{t.marksLabel}</div>
                          </div>
                          <div>
                            <div className="font-bold text-[#dc2626] text-sm flex items-center justify-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {test.duration}m
                            </div>
                            <div className="text-slate-500">{t.minutesLabel}</div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/exam/${test._id}`)}
                          className="flex-1 py-2.5 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-sm"
                        >
                          <PlayCircle className="w-4 h-4" />
                          <span>{t.startTest}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeaderboardTest(test)}
                          className="py-2.5 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
                          title="View Mock Test Leaderboard"
                        >
                          <Trophy className="w-4 h-4 text-amber-600" />
                          <span>Leaderboard</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Previous Examination Results */}
            <section className="portal-card p-6 border border-slate-200/80">
              <h3 className="text-xl font-bold text-[#1e3a8a] mb-4">
                {t.previousResults}
              </h3>

              {results.length === 0 ? (
                <div className="text-center py-10 bg-[#f8fafc] rounded-xl border border-dashed border-slate-300 text-slate-500 text-sm">
                  {t.noResultsYet}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#f8fafc] border-y border-slate-200 text-[#1e3a8a]">
                        <th className="py-3 px-4 font-bold">Mock Test</th>
                        <th className="py-3 px-3 font-bold">Language</th>
                        <th className="py-3 px-3 font-bold">{t.marksObtained}</th>
                        <th className="py-3 px-3 font-bold">{t.percentage}</th>
                        <th className="py-3 px-3 font-bold">{t.timeTaken}</th>
                        <th className="py-3 px-3 font-bold">Date</th>
                        <th className="py-3 px-4 font-bold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {results.map((res) => (
                        <tr key={res._id} className="hover:bg-[#eff6ff]/50">
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {res.testId?.title || "Mock Test"}
                          </td>
                          <td className="py-3 px-3 text-slate-600">
                            {res.testId?.language || "-"}
                          </td>
                          <td className="py-3 px-3 font-bold text-[#1e3a8a]">
                            {res.score} / {res.totalMarks}
                          </td>
                          <td className="py-2.5 px-3">
                            <CircularProgress
                              percentage={res.percentage}
                              size={46}
                              strokeWidth={4.5}
                            />
                          </td>
                          <td className="py-3 px-3 text-slate-600">
                            {formatDuration(res.timeTaken)}
                          </td>
                          <td className="py-3 px-3 text-slate-500 text-xs">
                            {new Date(res.submittedAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Link
                              to={`/results/${res._id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#eff6ff] hover:bg-blue-100 text-[#2563eb] font-bold text-xs border border-blue-200 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{t.viewReview}</span>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <LeaderboardModal
        testId={leaderboardTest?._id}
        testTitle={leaderboardTest?.title}
        onClose={() => setLeaderboardTest(null)}
      />
    </div>
  );
}
