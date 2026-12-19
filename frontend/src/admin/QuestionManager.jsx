import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Info,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
  XCircle
} from "lucide-react";
import api from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import ConfirmDialog from "../components/ConfirmDialog";

const SUBJECTS = ["Mathematics"];

const EMPTY_FORM = {
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  explanation: "",
  language: "English",
  subject: "Mathematics",
  classLevel: "All",
  difficulty: "Medium"
};

export default function QuestionManager({ refreshTrigger }) {
  const [questions, setQuestions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    language: "All",
    subject: "All",
    classLevel: "All",
    verified: "All",
    search: ""
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showAllAnswers, setShowAllAnswers] = useState(true);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.language !== "All") params.language = filters.language;
      if (filters.subject !== "All") params.subject = filters.subject;
      if (filters.classLevel !== "All") params.classLevel = filters.classLevel;
      if (filters.verified === "verified") params.verified = "true";
      if (filters.verified === "unverified") params.verified = "false";
      if (filters.search.trim()) params.search = filters.search.trim();

      const res = await api.get("/questions", { params });
      setQuestions(res.data.questions || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load questions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [filters.language, filters.subject, filters.classLevel, filters.verified, refreshTrigger]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditingId(q._id);
    setForm({
      questionText: q.questionText,
      options: [...q.options],
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || "",
      language: q.language,
      subject: q.subject,
      classLevel: q.classLevel || "All",
      difficulty: q.difficulty
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.questionText.trim() || form.options.some((o) => !o.trim())) {
      setError("Question text and all 4 options are required.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/questions/${editingId}`, form);
      } else {
        await api.post("/questions", form);
      }
      setModalOpen(false);
      fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save question.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/questions/${deleteTarget._id}`);
      setDeleteTarget(null);
      fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete question.");
      setDeleteTarget(null);
    }
  };

  return (
    <div className="portal-card p-6 border border-slate-200/80 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1e3a8a]">
            Question Bank ({total})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Click any option to check if it is right or wrong, or edit answers &
            explanations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {Object.keys(selectedAnswers).length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedAnswers({})}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 hover:bg-slate-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Choices</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAllAnswers((prev) => !prev)}
            className="px-3.5 py-2.5 rounded-lg border border-blue-200 bg-[#eff6ff] text-[#1e3a8a] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 hover:bg-blue-100"
          >
            {showAllAnswers ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Hide Answers (Quiz Mode)</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>Show All Answers</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Question Manually</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#f8fafc] p-4 rounded-xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            onKeyDown={(e) => e.key === "Enter" && fetchQuestions()}
            placeholder="Search text & press Enter..."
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
          <option value="All">All Subjects</option>
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.classLevel}
          onChange={(e) =>
            setFilters((p) => ({ ...p, classLevel: e.target.value }))
          }
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="All">All Classes</option>
          <option value="Class 11">Class 11</option>
          <option value="Class 12">Class 12</option>
        </select>

        <select
          value={filters.verified}
          onChange={(e) =>
            setFilters((p) => ({ ...p, verified: e.target.value }))
          }
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="All">All Verification Status</option>
          <option value="verified">Verified Answers Only</option>
          <option value="unverified">Needs Verification</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading question bank..." />
      ) : questions.length === 0 ? (
        <div className="text-center py-10 bg-[#f8fafc] rounded-xl border border-dashed border-slate-300 text-slate-500 text-sm">
          No questions match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const chosenIdx = selectedAnswers[q._id];
            const hasChosen = chosenIdx !== undefined;
            const isVerified = q.correctAnswer >= 0;
            const isChosenRight = hasChosen && isVerified && chosenIdx === q.correctAnswer;
            const isChosenWrong = hasChosen && isVerified && chosenIdx !== q.correctAnswer;
            const revealAnswer = showAllAnswers || hasChosen;

            return (
              <div
                key={q._id}
                className="question-card p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-[#eff6ff] text-[#1e3a8a] font-bold border border-blue-200">
                      {q.language}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                      {q.subject}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {q.difficulty}
                    </span>
                    {!isVerified ? (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                        Unverified Answer
                      </span>
                    ) : revealAnswer ? (
                      <span className="px-2 py-0.5 rounded bg-green-100 text-[#15803d] font-bold">
                        Ans: {["A", "B", "C", "D"][q.correctAnswer]}
                      </span>
                    ) : null}

                    {isChosenRight && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#16a34a] text-white font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Right Answer
                      </span>
                    )}
                    {isChosenWrong && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#dc2626] text-white font-bold">
                        <XCircle className="w-3.5 h-3.5" />
                        Wrong Answer
                      </span>
                    )}
                  </div>

                  <p className="font-bold text-slate-900 text-sm sm:text-base">
                    {q.questionText}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                    {q.options.map((opt, i) => {
                      const isCorrectOption = isVerified && q.correctAnswer === i;
                      const isSelectedOption = chosenIdx === i;

                      let btnStyle =
                        "bg-white border border-slate-200 text-slate-700 hover:bg-[#eff6ff] hover:border-blue-300";

                      if (hasChosen && isVerified) {
                        if (isCorrectOption) {
                          btnStyle =
                            "bg-[#dcfce7] border-2 border-[#22c55e] text-[#15803d] font-bold";
                        } else if (isSelectedOption) {
                          btnStyle =
                            "bg-[#fee2e2] border-2 border-[#ef4444] text-[#b91c1c] font-bold";
                        }
                      } else if (showAllAnswers && isCorrectOption) {
                        btnStyle =
                          "bg-[#dcfce7] border border-[#22c55e] text-[#15803d] font-bold";
                      } else if (isSelectedOption) {
                        btnStyle =
                          "bg-[#eff6ff] border-2 border-[#2563eb] text-[#1e3a8a] font-semibold";
                      }

                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [q._id]: i
                            }))
                          }
                          className={`text-left px-3 py-2 rounded-lg transition flex items-center justify-between gap-2 ${btnStyle}`}
                        >
                          <span>
                            <strong className="mr-1.5">
                              {["A", "B", "C", "D"][i]}.
                            </strong>
                            {opt}
                          </span>
                          {hasChosen && isVerified && isCorrectOption && (
                            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#22c55e] text-white shrink-0">
                              Right
                            </span>
                          )}
                          {hasChosen &&
                            isVerified &&
                            isSelectedOption &&
                            !isCorrectOption && (
                              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#ef4444] text-white shrink-0">
                                Wrong
                              </span>
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {revealAnswer && q.explanation && (
                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#1e3a8a] flex items-start gap-1.5">
                      <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2563eb]" />
                      <div>
                        <strong>Explanation: </strong>
                        <span>{q.explanation}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex sm:flex-col gap-2 shrink-0">
                  {hasChosen && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedAnswers((prev) => {
                          const next = { ...prev };
                          delete next[q._id];
                          return next;
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1 hover:bg-slate-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1 hover:bg-slate-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(q)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] font-bold text-xs inline-flex items-center gap-1 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Question Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-lg font-bold text-[#1e3a8a]">
                {editingId ? "Edit Question" : "Add New Question"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Question Text
                </label>
                <textarea
                  rows={3}
                  value={form.questionText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, questionText: e.target.value }))
                  }
                  className="w-full p-2.5 border-2 border-[#cbd5e1] rounded-lg text-sm focus:outline-none focus:border-[#3b82f6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {["A", "B", "C", "D"].map((letter, idx) => (
                  <div key={letter}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Option {letter}
                    </label>
                    <input
                      type="text"
                      value={form.options[idx]}
                      onChange={(e) => {
                        const next = [...form.options];
                        next[idx] = e.target.value;
                        setForm((p) => ({ ...p, options: next }));
                      }}
                      className="w-full px-3 py-2 border-2 border-[#cbd5e1] rounded-lg text-sm focus:outline-none focus:border-[#3b82f6]"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Correct Answer
                  </label>
                  <select
                    value={form.correctAnswer}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        correctAnswer: Number(e.target.value)
                      }))
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value={-1}>Unverified</option>
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Language
                  </label>
                  <select
                    value={form.language}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, language: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Bengali">Bengali</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subject
                  </label>
                  <select
                    value={form.subject}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, subject: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Class
                  </label>
                  <select
                    value={form.classLevel || "All"}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, classLevel: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="Class 11">Class 11 Only</option>
                    <option value="Class 12">Class 12 Only</option>
                    <option value="All">Both (Class 11 & 12)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Difficulty
                  </label>
                  <select
                    value={form.difficulty}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, difficulty: e.target.value }))
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Explanation
                </label>
                <textarea
                  rows={2}
                  value={form.explanation}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, explanation: e.target.value }))
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              {error && (
                <div className="p-2.5 rounded bg-red-50 text-[#dc2626] text-xs font-bold">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm"
                >
                  {saving ? "Saving..." : "Save Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Question?"
        description="This will permanently delete the question and remove it from any mock test referencing it."
        confirmLabel="Delete Question"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
