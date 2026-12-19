import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  XCircle
} from "lucide-react";
import Navbar from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import CircularProgress from "../components/CircularProgress";
import TestLeaderboard from "../components/TestLeaderboard";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function ResultPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { t } = useLanguage();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterMode, setFilterMode] = useState("all");

  useEffect(() => {
    let active = true;
    async function loadResult() {
      setLoading(true);
      try {
        const res = await api.get(`/results/${id}`);
        if (active) setResult(res.data.result);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Failed to load examination result."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResult();
    return () => {
      active = false;
    };
  }, [id]);

  const formatTime = (seconds) => {
    const mins = Math.floor((seconds || 0) / 60);
    const secs = (seconds || 0) % 60;
    return `${mins} min ${String(secs).padStart(2, "0")} sec`;
  };

  if (loading) {
    return <LoadingSpinner fullScreen message="Loading detailed evaluation..." />;
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-[#f0f2f5]">
        <Navbar />
        <div className="max-w-xl mx-auto mt-12 portal-card p-8 text-center space-y-4">
          <p className="text-[#dc2626] font-bold">{error || "Result not found"}</p>
          <Link
            to={isAdmin ? "/admin" : "/dashboard"}
            className="inline-block px-5 py-2.5 rounded-lg bg-[#2563eb] text-white font-bold text-sm"
          >
            {t.backToDashboard}
          </Link>
        </div>
      </div>
    );
  }

  const filteredAnswers = (result.answers || []).filter((entry) => {
    if (filterMode === "correct") return entry.isCorrect;
    if (filterMode === "incorrect")
      return entry.selectedOption !== null && !entry.isCorrect;
    if (filterMode === "unanswered") return entry.selectedOption === null;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-12">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <Link
            to={isAdmin ? "/admin" : "/dashboard"}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToDashboard}</span>
          </Link>

          {result.autoSubmitted && (
            <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold">
              Auto-submitted:{" "}
              {result.submissionReason === "tab_violation"
                ? "Tab Switch Limit Reached"
                : "Time Expired"}
            </span>
          )}
        </div>

        {/* Reference-styled Result Summary Box */}
        <section className="portal-card p-6 sm:p-8 border border-slate-200/80">
          <h1 className="text-2xl font-bold text-[#1e3a8a] text-center mb-5">
            {t.resultTitle}
          </h1>

          <div className="bg-[#eff6ff] border-2 border-[#bfdbfe] rounded-xl p-6 text-center">
            <h2 className="text-lg font-bold text-[#1e3a8a]">
              {result.testId?.title || "MATHEMATICS SEMESTER FOR HS"}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Candidate: <strong>{result.userId?.name}</strong> (
              {result.userId?.email})
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
              <div>
                <div className="text-xs uppercase font-bold text-slate-500">
                  {t.marksObtained}
                </div>
                <div className="text-3xl font-extrabold text-[#1e3a8a]">
                  {result.score} / {result.totalMarks}
                </div>
              </div>
              <div className="h-10 w-px bg-blue-200 hidden sm:block" />
              <div className="flex flex-col items-center">
                <div className="text-xs uppercase font-bold text-slate-500 mb-1.5">
                  {t.percentage}
                </div>
                <CircularProgress
                  percentage={result.percentage}
                  size={84}
                  strokeWidth={7}
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
              <div className="bg-white rounded-lg p-3 border border-blue-100">
                <div className="text-slate-500 text-xs">{t.totalQuestions}</div>
                <div className="font-bold text-slate-900 text-lg">
                  {result.totalQuestions}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-blue-100">
                <div className="text-slate-500 text-xs">{t.attempted}</div>
                <div className="font-bold text-[#2563eb] text-lg">
                  {result.attemptedCount}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-green-200">
                <div className="text-slate-500 text-xs">{t.correct}</div>
                <div className="font-bold text-[#16a34a] text-lg">
                  {result.correctCount}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-red-200">
                <div className="text-slate-500 text-xs">{t.incorrect}</div>
                <div className="font-bold text-[#dc2626] text-lg">
                  {result.incorrectCount}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-slate-200 col-span-2 sm:col-span-1">
                <div className="text-slate-500 text-xs">{t.unanswered}</div>
                <div className="font-bold text-slate-700 text-lg">
                  {result.unansweredCount}
                </div>
              </div>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600">
              <Clock className="w-4 h-4 text-[#2563eb]" />
              <span>
                {t.timeTaken}: {formatTime(result.timeTaken)}
              </span>
            </div>
          </div>

          {/* Review Filter Tabs */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <h3 className="text-lg font-bold text-[#1e3a8a]">
              Detailed Answer Review
            </h3>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "all", label: `All (${result.totalQuestions})` },
                { key: "correct", label: `Correct (${result.correctCount})` },
                {
                  key: "incorrect",
                  label: `Incorrect (${result.incorrectCount})`
                },
                {
                  key: "unanswered",
                  label: `Unanswered (${result.unansweredCount})`
                }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterMode(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    filterMode === tab.key
                      ? "bg-[#2563eb] text-white border-[#2563eb]"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question-by-Question Review List */}
          <div className="mt-5 space-y-5">
            {filteredAnswers.map((entry, idx) => {
              const q = entry.questionId;
              if (!q) return null;
              const originalIndex = result.answers.indexOf(entry);

              return (
                <div key={q._id || idx} className="question-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#1e3a8a]">
                      {t.questionPrefix} {originalIndex + 1} • {q.subject}
                    </span>
                    {entry.selectedOption === null ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-200 px-2.5 py-0.5 rounded">
                        <HelpCircle className="w-3.5 h-3.5" />
                        {t.unanswered}
                      </span>
                    ) : entry.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803d] bg-green-100 px-2.5 py-0.5 rounded">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.correct} (+1)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#b91c1c] bg-red-100 px-2.5 py-0.5 rounded">
                        <XCircle className="w-3.5 h-3.5" />
                        {t.incorrect}
                      </span>
                    )}
                  </div>

                  <h4 className="text-base font-bold text-slate-900 leading-relaxed whitespace-pre-wrap">
                    {q.questionText}
                  </h4>

                  <div className="mt-3 space-y-2">
                    {q.options.map((optText, optIdx) => {
                      const isCorrectOpt = q.correctAnswer === optIdx;
                      const isUserSelected = entry.selectedOption === optIdx;

                      let rowStyle =
                        "bg-white border border-slate-200 text-slate-800";
                      if (isCorrectOpt) {
                        rowStyle =
                          "bg-[#dcfce7] border border-[#22c55e] text-[#15803d] font-bold";
                      } else if (isUserSelected && !isCorrectOpt) {
                        rowStyle =
                          "bg-[#fee2e2] border border-[#ef4444] text-[#b91c1c] font-bold";
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`p-3 rounded-lg flex flex-wrap items-center justify-between gap-2 text-sm ${rowStyle}`}
                        >
                          <div>
                            <strong className="mr-2">
                              {OPTION_LETTERS[optIdx]}.
                            </strong>
                            <span>{optText}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {isCorrectOpt && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#22c55e] text-white">
                                {t.correctBadge}
                              </span>
                            )}
                            {isUserSelected && !isCorrectOpt && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#ef4444] text-white">
                                {t.yourAnswerBadge}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs sm:text-sm text-[#1e3a8a] flex items-start gap-2">
                      <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2563eb]" />
                      <div>
                        <strong>{t.explanationLabel}: </strong>
                        <span>{q.explanation}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Mock Test Leaderboard */}
        <section className="portal-card p-6 border border-slate-200/80">
          <TestLeaderboard
            testId={result.testId?._id || result.testId}
            testTitle={result.testId?.title}
          />
        </section>
      </main>
    </div>
  );
}
