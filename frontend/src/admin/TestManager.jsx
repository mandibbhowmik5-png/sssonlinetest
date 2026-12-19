import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  PenLine,
  Plus,
  Search,
  Trash2,
  Trophy,
  X
} from "lucide-react";
import api from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import ConfirmDialog from "../components/ConfirmDialog";
import LeaderboardModal from "../components/LeaderboardModal";

const SUBJECTS = ["Mathematics"];

const EMPTY_INLINE_QUESTION = {
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  explanation: "",
  language: "English",
  subject: "Mathematics",
  classLevel: "All",
  difficulty: "Medium"
};

const EMPTY_TEST = {
  title: "",
  description: "",
  language: "English",
  classLevel: "All",
  duration: 40,
  marksPerQuestion: 1,
  negativeMarking: 0,
  tabViolationLimit: 3,
  shuffleQuestions: true,
  published: false,
  questions: []
};

export default function TestManager({ refreshTrigger }) {
  const [tests, setTests] = useState([]);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TEST);
  const [qFilterLang, setQFilterLang] = useState("All");
  const [qSearch, setQSearch] = useState("");
  const [showInlineWriter, setShowInlineWriter] = useState(true);
  const [inlineQuestion, setInlineQuestion] = useState(EMPTY_INLINE_QUESTION);
  const [addingInline, setAddingInline] = useState(false);
  const [inlineSuccess, setInlineSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [leaderboardTarget, setLeaderboardTarget] = useState(null);
  const [classFilter, setClassFilter] = useState("All");

  const loadData = async () => {
    setLoading(true);
    try {
      const [testsRes, qRes] = await Promise.all([
        api.get("/tests"),
        api.get("/questions", { params: { limit: 500 } })
      ]);
      setTests(testsRes.data.tests || []);
      setBankQuestions(qRes.data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_TEST);
    setInlineQuestion({ ...EMPTY_INLINE_QUESTION, language: "English" });
    setInlineSuccess("");
    setShowInlineWriter(true);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (test) => {
    setEditingId(test._id);
    setForm({
      title: test.title,
      description: test.description || "",
      language: test.language,
      classLevel: test.classLevel || "All",
      duration: test.duration,
      marksPerQuestion: test.marksPerQuestion ?? 1,
      negativeMarking: test.negativeMarking ?? 0,
      tabViolationLimit: test.tabViolationLimit ?? 3,
      shuffleQuestions: test.shuffleQuestions !== false,
      published: Boolean(test.published),
      questions: (test.questions || []).map((q) =>
        typeof q === "string" ? q : q._id
      )
    });
    setInlineQuestion({
      ...EMPTY_INLINE_QUESTION,
      language:
        test.language === "Multilingual" ? "English" : test.language || "English"
    });
    setInlineSuccess("");
    setShowInlineWriter(false);
    setError("");
    setModalOpen(true);
  };

  const handleAddInlineQuestion = async () => {
    setError("");
    setInlineSuccess("");

    if (!inlineQuestion.questionText.trim()) {
      setError("Please type your question text before adding it to the test.");
      return;
    }
    if (inlineQuestion.options.some((opt) => !opt.trim())) {
      setError("Please fill in all 4 options (A, B, C, and D).");
      return;
    }

    setAddingInline(true);
    try {
      const res = await api.post("/questions", inlineQuestion);
      const created = res.data.question || res.data.questions?.[0];

      if (!created) {
        setError(
          "A question with the exact same text already exists in this language. Select it from the Question Bank list below."
        );
        return;
      }

      setBankQuestions((prev) => [created, ...prev]);
      setForm((prev) => ({
        ...prev,
        questions: prev.questions.includes(created._id)
          ? prev.questions
          : [...prev.questions, created._id]
      }));

      setInlineQuestion((prev) => ({
        ...EMPTY_INLINE_QUESTION,
        language: prev.language,
        subject: prev.subject,
        classLevel: prev.classLevel,
        difficulty: prev.difficulty
      }));
      setInlineSuccess(
        "Question saved and added to this test! Write another or save the test below."
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to save custom question."
      );
    } finally {
      setAddingInline(false);
    }
  };

  const toggleQuestionId = (qId) => {
    setForm((prev) => {
      const exists = prev.questions.includes(qId);
      return {
        ...prev,
        questions: exists
          ? prev.questions.filter((id) => id !== qId)
          : [...prev.questions, qId]
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Test title is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        totalMarks: Math.max(
          form.questions.length * Number(form.marksPerQuestion || 1),
          1
        )
      };

      if (editingId) {
        await api.put(`/tests/${editingId}`, payload);
      } else {
        await api.post("/tests", payload);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save mock test.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (test) => {
    setError("");
    try {
      await api.put(`/tests/${test._id}`, { published: !test.published });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Cannot update publish status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tests/${deleteTarget._id}`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete mock test.");
      setDeleteTarget(null);
    }
  };

  const visibleBankQuestions = bankQuestions.filter((q) => {
    const langMatch =
      qFilterLang === "All" ? true : q.language === qFilterLang;
    const searchMatch = qSearch.trim()
      ? q.questionText.toLowerCase().includes(qSearch.trim().toLowerCase())
      : true;
    return langMatch && searchMatch;
  });

  return (
    <div className="portal-card p-6 border border-slate-200/80 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1e3a8a]">
            Mock Test Manager ({tests.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Configure duration, marks, tab-switch auto-submit rules, and publish
            tests for students.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create Mock Test</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading mock tests..." />
      ) : tests.length === 0 ? (
        <div className="text-center py-10 bg-[#f8fafc] rounded-xl border border-dashed border-slate-300 text-slate-500 text-sm">
          No mock tests created yet.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: "All", label: "All Classes (11 & 12)" },
              { value: "Class 11", label: "Class 11" },
              { value: "Class 12", label: "Class 12" }
            ].map((cls) => (
              <button
                key={cls.value}
                type="button"
                onClick={() => setClassFilter(cls.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  classFilter === cls.value
                    ? "bg-[#1e3a8a] text-white border-[#1e3a8a]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {cls.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tests
              .filter(
                (t) =>
                  classFilter === "All" ||
                  t.classLevel === classFilter ||
                  t.classLevel === "All"
              )
              .map((test) => (
            <div
              key={test._id}
              className="question-card p-5 border border-slate-200 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#eff6ff] text-[#1e3a8a] border border-blue-200">
                      {test.language}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                      {test.classLevel === "Class 11" || test.classLevel === "Class 12"
                        ? test.classLevel
                        : "Class 11 & 12"}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      test.published
                        ? "bg-green-100 text-[#15803d]"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {test.published ? "Published" : "Draft"}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#1e3a8a]">
                  {test.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {test.description || "No description"}
                </p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-slate-700">
                  <span>Questions: {test.questionCount}</span>
                  <span>Marks: {test.totalMarks}</span>
                  <span>Duration: {test.duration} min</span>
                  <span>
                    Tab Limit:{" "}
                    {test.tabViolationLimit > 0
                      ? `${test.tabViolationLimit} warnings`
                      : "Disabled"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleTogglePublish(test)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 transition ${
                    test.published
                      ? "bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100"
                      : "bg-[#16a34a] text-white hover:bg-[#15803d]"
                  }`}
                >
                  {test.published ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Unpublish</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Publish</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(test)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLeaderboardTarget(test)}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs inline-flex items-center gap-1 hover:bg-amber-100"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                  <span>Leaderboard</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(test)}
                  className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] font-bold text-xs inline-flex items-center gap-1 hover:bg-red-100 ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* Create / Edit Test Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-lg font-bold text-[#1e3a8a]">
                {editingId ? "Edit Mock Test" : "Create New Mock Test"}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mock Test Title
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g., CTET Paper I Mock Test - 2"
                    className="w-full px-3 py-2 border-2 border-[#cbd5e1] rounded-lg text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                  />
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
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Bengali">Bengali</option>
                    <option value="Multilingual">Multilingual</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Class
                  </label>
                  <select
                    value={form.classLevel || "All"}
                    onChange={(e) => {
                      const nextClass = e.target.value;
                      setForm((p) => ({ ...p, classLevel: nextClass }));
                      setInlineQuestion((p) => ({ ...p, classLevel: nextClass }));
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold"
                  >
                    <option value="Class 11">Class 11 Only</option>
                    <option value="Class 12">Class 12 Only</option>
                    <option value="All">Both (Class 11 & 12)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={form.duration}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        duration: Number(e.target.value)
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Marks per Correct Answer
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min={0.25}
                    value={form.marksPerQuestion}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        marksPerQuestion: Number(e.target.value)
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tab-Switch Auto-Submit Limit (0 = Off)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={form.tabViolationLimit}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        tabViolationLimit: Number(e.target.value)
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Write Custom Question Directly While Creating Test */}
              <div className="border-2 border-blue-200 rounded-xl p-4 bg-[#eff6ff]/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1e3a8a]">
                    <PenLine className="w-4 h-4 text-[#2563eb]" />
                    <span>Write Your Own Question for This Test</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInlineWriter((p) => !p)}
                    className="px-3 py-1 rounded-lg bg-white border border-blue-200 text-[#2563eb] text-xs font-bold hover:bg-blue-50"
                  >
                    {showInlineWriter ? "Hide Writer" : "+ Write New Question"}
                  </button>
                </div>

                {showInlineWriter && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Question Text
                      </label>
                      <textarea
                        rows={2}
                        value={inlineQuestion.questionText}
                        onChange={(e) =>
                          setInlineQuestion((p) => ({
                            ...p,
                            questionText: e.target.value
                          }))
                        }
                        placeholder="Type your question here (supports English, বাংলা, and math symbols)..."
                        className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-[#3b82f6]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {["A", "B", "C", "D"].map((letter, idx) => (
                        <div key={letter}>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Option {letter}
                          </label>
                          <input
                            type="text"
                            value={inlineQuestion.options[idx]}
                            onChange={(e) => {
                              const next = [...inlineQuestion.options];
                              next[idx] = e.target.value;
                              setInlineQuestion((p) => ({
                                ...p,
                                options: next
                              }));
                            }}
                            placeholder={`Enter option ${letter}...`}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-[#3b82f6]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Correct Answer
                        </label>
                        <select
                          value={inlineQuestion.correctAnswer}
                          onChange={(e) =>
                            setInlineQuestion((p) => ({
                              ...p,
                              correctAnswer: Number(e.target.value)
                            }))
                          }
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                        >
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
                          value={inlineQuestion.language}
                          onChange={(e) =>
                            setInlineQuestion((p) => ({
                              ...p,
                              language: e.target.value
                            }))
                          }
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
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
                          value={inlineQuestion.subject}
                          onChange={(e) =>
                            setInlineQuestion((p) => ({
                              ...p,
                              subject: e.target.value
                            }))
                          }
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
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
                          Difficulty
                        </label>
                        <select
                          value={inlineQuestion.difficulty}
                          onChange={(e) =>
                            setInlineQuestion((p) => ({
                              ...p,
                              difficulty: e.target.value
                            }))
                          }
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Class
                        </label>
                        <select
                          value={inlineQuestion.classLevel || "All"}
                          onChange={(e) =>
                            setInlineQuestion((p) => ({
                              ...p,
                              classLevel: e.target.value
                            }))
                          }
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          <option value="Class 11">Class 11</option>
                          <option value="Class 12">Class 12</option>
                          <option value="All">Both (11 & 12)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Explanation (Optional)
                      </label>
                      <input
                        type="text"
                        value={inlineQuestion.explanation}
                        onChange={(e) =>
                          setInlineQuestion((p) => ({
                            ...p,
                            explanation: e.target.value
                          }))
                        }
                        placeholder="Optional explanation shown after exam submission..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>

                    {inlineSuccess && (
                      <div className="p-2.5 rounded-lg bg-green-50 border border-green-300 text-[#15803d] text-xs font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{inlineSuccess}</span>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={addingInline}
                        onClick={handleAddInlineQuestion}
                        className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-60 shadow-sm"
                      >
                        <Plus className="w-4 h-4" />
                        <span>
                          {addingInline
                            ? "Adding Question..."
                            : "Save & Add Question to Test"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Question Picker */}
              <div className="border border-slate-200 rounded-xl p-4 bg-[#f8fafc] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#1e3a8a]">
                    Selected Questions ({form.questions.length} selected)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={qSearch}
                        onChange={(e) => setQSearch(e.target.value)}
                        placeholder="Search questions..."
                        className="pl-7 pr-2.5 py-1 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                    <select
                      value={qFilterLang}
                      onChange={(e) => setQFilterLang(e.target.value)}
                      className="px-2.5 py-1 border border-slate-300 rounded text-xs bg-white"
                    >
                      <option value="All">All Languages</option>
                      <option value="English">English</option>
                      <option value="Bengali">Bengali</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          questions: visibleBankQuestions
                            .filter((q) => q.correctAnswer >= 0)
                            .map((q) => q._id)
                        }))
                      }
                      className="px-2.5 py-1 rounded bg-[#eff6ff] text-[#2563eb] text-xs font-bold border border-blue-200"
                    >
                      Select All Verified
                    </button>
                    {form.questions.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, questions: [] }))
                        }
                        className="px-2.5 py-1 rounded bg-white text-slate-600 text-xs font-bold border border-slate-300 hover:bg-slate-50"
                      >
                        Clear Selection
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {visibleBankQuestions.map((q) => {
                    const selected = form.questions.includes(q._id);
                    return (
                      <button
                        key={q._id}
                        type="button"
                        onClick={() => toggleQuestionId(q._id)}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition ${
                          selected
                            ? "bg-[#eff6ff] border-[#2563eb]"
                            : "bg-white border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                            selected
                              ? "bg-[#2563eb] border-[#2563eb] text-white"
                              : "border-slate-300"
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                        <div className="flex-1">
                          <span className="font-bold text-[#1e3a8a] mr-1.5">
                            [{q.language}]
                          </span>
                          <span className="text-slate-800">{q.questionText}</span>
                          {q.correctAnswer < 0 && (
                            <span className="ml-2 text-amber-700 font-bold">
                              (Unverified Answer)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.shuffleQuestions}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        shuffleQuestions: e.target.checked
                      }))
                    }
                    className="w-4 h-4 accent-[#2563eb]"
                  />
                  <span>
                    Shuffle question positions per student (different order for
                    each student)
                  </span>
                </label>

                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, published: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#16a34a]"
                  />
                  <span>Publish immediately to Student Dashboard</span>
                </label>
              </div>

              {error && (
                <div className="p-2.5 rounded bg-red-50 text-[#dc2626] text-xs font-bold">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2.5">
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
                  {saving ? "Saving..." : "Save Mock Test"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Mock Test?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Test"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <LeaderboardModal
        testId={leaderboardTarget?._id}
        testTitle={leaderboardTarget?.title}
        onClose={() => setLeaderboardTarget(null)}
      />
    </div>
  );
}
