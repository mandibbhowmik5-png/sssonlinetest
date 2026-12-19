import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  RotateCcw,
  Search,
  XCircle
} from "lucide-react";
import Navbar from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

const SUBJECTS = ["Mathematics"];

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function PracticeQuestionBank() {
  const { isAdmin } = useAuth();
  const { t } = useLanguage();

  const [questions, setQuestions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    language: "All",
    subject: "Mathematics",
    classLevel: "All",
    difficulty: "All",
    search: ""
  });

  // Map: { [questionId]: { selectedOption, isCorrect, correctAnswer, explanation, checking } }
  const [checkedMap, setCheckedMap] = useState({});

  const fetchPracticeQuestions = async (targetPage = page) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: targetPage, limit: 20 };
      if (filters.language !== "All") params.language = filters.language;
      if (filters.subject !== "All") params.subject = filters.subject;
      if (isAdmin && filters.classLevel !== "All") {
        params.classLevel = filters.classLevel;
      }
      if (filters.difficulty !== "All") params.difficulty = filters.difficulty;
      if (filters.search.trim()) params.search = filters.search.trim();

      const res = await api.get("/questions/practice", { params });
      setQuestions(res.data.questions || []);
      setTotal(res.data.total || 0);
      setPage(res.data.page || 1);
      setPages(res.data.pages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load practice questions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchPracticeQuestions(1);
  }, [filters.language, filters.subject, filters.classLevel, filters.difficulty]);

  const handleChooseOption = async (questionId, optionIdx) => {
    // Prevent duplicate request if already checked
    if (checkedMap[questionId] && !checkedMap[questionId].checking) return;

    setCheckedMap((prev) => ({
      ...prev,
      [questionId]: { selectedOption: optionIdx, checking: true }
    }));

    try {
      const res = await api.post(`/questions/practice/${questionId}/check`, {
        selectedOption: optionIdx
      });

      setCheckedMap((prev) => ({
        ...prev,
        [questionId]: {
          selectedOption: res.data.selectedOption,
          isCorrect: res.data.isCorrect,
          correctAnswer: res.data.correctAnswer,
          explanation: res.data.explanation || "",
          checking: false
        }
      }));
    } catch (err) {
      setCheckedMap((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
      setError(err.response?.data?.message || "Could not verify answer.");
    }
  };

  const resetOne = (questionId) => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const sessionStats = useMemo(() => {
    const entries = Object.values(checkedMap).filter((e) => !e.checking);
    const attempted = entries.length;
    const right = entries.filter((e) => e.isCorrect).length;
    const wrong = attempted - right;
    const accuracy = attempted > 0 ? Math.round((right / attempted) * 100) : 0;
    return { attempted, right, wrong, accuracy };
  }, [checkedMap]);

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-12">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* Header & Session Summary */}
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
              <h1 className="text-2xl font-bold text-[#1e3a8a]">
                {t.practiceTitle} ({total})
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {t.practiceSubtitle}
              </p>
            </div>

            {sessionStats.attempted > 0 && (
              <button
                type="button"
                onClick={() => setCheckedMap({})}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Practice</span>
              </button>
            )}
          </div>

          {/* Live Score Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-[#f8fafc] border border-slate-200 rounded-lg p-3">
              <div className="text-xs font-semibold text-slate-500">
                {t.attempted}
              </div>
              <div className="text-xl font-bold text-[#1e3a8a]">
                {sessionStats.attempted}
              </div>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="text-xs font-semibold text-[#15803d]">
                {t.rightLabel}
              </div>
              <div className="text-xl font-bold text-[#16a34a]">
                {sessionStats.right}
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="text-xs font-semibold text-[#b91c1c]">
                {t.wrongLabel}
              </div>
              <div className="text-xl font-bold text-[#dc2626]">
                {sessionStats.wrong}
              </div>
            </div>
            <div className="bg-[#eff6ff] border border-blue-200 rounded-lg p-3">
              <div className="text-xs font-semibold text-[#1e3a8a]">
                Accuracy
              </div>
              <div className="text-xl font-bold text-[#2563eb]">
                {sessionStats.accuracy}%
              </div>
            </div>
          </div>

          {/* Filters */}
          <div
            className={`grid grid-cols-1 ${
              isAdmin ? "sm:grid-cols-5" : "sm:grid-cols-4"
            } gap-3 bg-[#f8fafc] p-4 rounded-xl border border-slate-200`}
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, search: e.target.value }))
                }
                onKeyDown={(e) =>
                  e.key === "Enter" && fetchPracticeQuestions(1)
                }
                placeholder="Search & press Enter..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>

            <select
              value={filters.language}
              onChange={(e) =>
                setFilters((p) => ({ ...p, language: e.target.value }))
              }
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="All">All Languages</option>
              <option value="English">English</option>
              <option value="Bengali">Bengali</option>
            </select>

            <select
              value={filters.subject}
              onChange={(e) =>
                setFilters((p) => ({ ...p, subject: e.target.value }))
              }
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={filters.difficulty}
              onChange={(e) =>
                setFilters((p) => ({ ...p, difficulty: e.target.value }))
              }
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="All">All Difficulty</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            {isAdmin && (
              <select
                value={filters.classLevel}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, classLevel: e.target.value }))
                }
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

        {/* Questions List */}
        {loading ? (
          <LoadingSpinner message="Loading question bank..." />
        ) : questions.length === 0 ? (
          <div className="portal-card p-10 text-center text-slate-500 border border-slate-200">
            No questions match the selected filters.
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q, idx) => {
              const checked = checkedMap[q._id];
              const isResolved = checked && !checked.checking;
              const qNumber = (page - 1) * 20 + idx + 1;

              return (
                <div
                  key={q._id}
                  className="portal-card p-5 border border-slate-200/80"
                >
                  <div className="question-card p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded bg-[#1e3a8a] text-white font-bold">
                          {t.questionPrefix} {qNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#eff6ff] text-[#1e3a8a] font-bold border border-blue-200">
                          {q.language}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                          {q.subject}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {q.difficulty}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {isResolved && checked.isCorrect && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16a34a] text-white text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.rightLabel}</span>
                          </span>
                        )}
                        {isResolved && !checked.isCorrect && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#dc2626] text-white text-xs font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t.wrongLabel}</span>
                          </span>
                        )}
                        {isResolved && (
                          <button
                            type="button"
                            onClick={() => resetOne(q._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-50"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed whitespace-pre-wrap">
                      {q.questionText}
                    </h2>

                    <div className="space-y-2.5">
                      {q.options.map((optText, optIdx) => {
                        const isSelected = checked?.selectedOption === optIdx;
                        const isCorrectOpt =
                          isResolved && checked.correctAnswer === optIdx;

                        let rowClass =
                          "bg-white border border-slate-200 text-slate-800 hover:bg-[#eff6ff] hover:border-blue-300 cursor-pointer";

                        if (isResolved) {
                          if (isCorrectOpt) {
                            rowClass =
                              "bg-[#dcfce7] border-2 border-[#22c55e] text-[#15803d] font-bold cursor-default";
                          } else if (isSelected && !isCorrectOpt) {
                            rowClass =
                              "bg-[#fee2e2] border-2 border-[#ef4444] text-[#b91c1c] font-bold cursor-default";
                          } else {
                            rowClass =
                              "bg-white border border-slate-200 text-slate-500 cursor-default";
                          }
                        } else if (isSelected && checked?.checking) {
                          rowClass =
                            "bg-[#eff6ff] border-2 border-[#2563eb] text-[#1e3a8a]";
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isResolved}
                            onClick={() => handleChooseOption(q._id, optIdx)}
                            className={`w-full text-left p-3.5 rounded-lg transition flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base ${rowClass}`}
                          >
                            <div>
                              <strong className="mr-2 text-[#1e3a8a]">
                                {OPTION_LETTERS[optIdx]}.
                              </strong>
                              <span>{optText}</span>
                            </div>

                            {isResolved && isCorrectOpt && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#22c55e] text-white">
                                {t.correctBadge}
                              </span>
                            )}
                            {isResolved && isSelected && !isCorrectOpt && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#ef4444] text-white">
                                {t.yourAnswerBadge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isResolved && checked.explanation && (
                      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs sm:text-sm text-[#1e3a8a] flex items-start gap-2">
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2563eb]" />
                        <div>
                          <strong>{t.explanationLabel}: </strong>
                          <span>{checked.explanation}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => fetchPracticeQuestions(page - 1)}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-sm inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{t.previousBtn}</span>
                </button>
                <span className="text-sm font-bold text-[#1e3a8a]">
                  Page {page} of {pages}
                </span>
                <button
                  type="button"
                  disabled={page >= pages}
                  onClick={() => fetchPracticeQuestions(page + 1)}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-sm inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
