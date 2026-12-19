import { useEffect, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  FileText,
  Plus,
  RefreshCw,
  Save,
  ScanText,
  Sparkles,
  Trash2,
  Upload
} from "lucide-react";
import api from "../services/api";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const SUBJECTS = ["Mathematics"];

export default function OcrScanner({ onQuestionsSaved, onTestCreated }) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [ocrLanguage, setOcrLanguage] = useState("Multilingual");
  const [defaultSubject, setDefaultSubject] = useState("Mathematics");
  const [defaultClassLevel, setDefaultClassLevel] = useState("All");
  const [useGemini, setUseGemini] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  useEffect(() => {
    api
      .get("/ocr/status")
      .then((res) => {
        if (res.data?.geminiConfigured) {
          setGeminiConfigured(true);
          setUseGemini(true);
        }
      })
      .catch(() => {});
  }, []);

  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [rawText, setRawText] = useState("");
  const [showRawText, setShowRawText] = useState(false);

  const [questions, setQuestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");
  const [savedQuestionIds, setSavedQuestionIds] = useState([]);

  // Quick publish test modal state
  const [quickTestTitle, setQuickTestTitle] = useState("");
  const [quickTestDuration, setQuickTestDuration] = useState(40);
  const [creatingTest, setCreatingTest] = useState(false);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(files);
    setError("");
    setSaveSuccess("");
  };

  /**
   * Render a PDF file's pages onto offscreen canvas elements as compressed JPEGs for fast scanned-PDF OCR fallback.
   */
  const renderPdfPagesToPngFiles = async (pdfFile) => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const imageFiles = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      setStatusMessage(
        `Rendering scanned PDF page ${pageNum} of ${pdf.numPages} to image...`
      );
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: ctx, viewport }).promise;
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85)
      );
      if (blob) {
        imageFiles.push(
          new File([blob], `${pdfFile.name}-page-${pageNum}.jpg`, {
            type: "image/jpeg"
          })
        );
      }
    }
    return imageFiles;
  };

  const handleScan = async () => {
    if (selectedFiles.length === 0) {
      setError("Please select a PDF or image file (JPG, JPEG, PNG).");
      return;
    }

    setProcessing(true);
    setError("");
    setSaveSuccess("");
    setSavedQuestionIds([]);
    setStatusMessage("Uploading document(s)...");

    try {
      const formData = new FormData();
      selectedFiles.forEach((file) => formData.append("files", file));

      const uploadRes = await api.post("/ocr/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const uploadedFiles = uploadRes.data.files || [];
      const filenames = uploadedFiles.map((f) => f.filename);

      setStatusMessage("Extracting text and parsing MCQs...");
      let scanRes = await api.post("/ocr/scan", {
        filenames,
        language: ocrLanguage,
        forceLanguage: ocrLanguage === "Multilingual" ? "" : ocrLanguage,
        subject: defaultSubject,
        useGemini
      });

      // If PDF appears scanned (image-only), render PDF pages in browser via PDF.js and OCR them
      const pdfFiles = selectedFiles.filter(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (
        pdfFiles.length > 0 &&
        (scanRes.data.meta?.needsPageRender ||
          (scanRes.data.questions?.length === 0 &&
            (scanRes.data.meta?.scannedPages?.length || 0) > 0))
      ) {
        const renderedPngs = [];
        for (const pdfFile of pdfFiles) {
          const pages = await renderPdfPagesToPngFiles(pdfFile);
          renderedPngs.push(...pages);
        }

        if (renderedPngs.length > 0) {
          setStatusMessage(
            `Running Tesseract OCR on ${renderedPngs.length} rendered PDF page(s)...`
          );
          const pageForm = new FormData();
          renderedPngs.forEach((png) => pageForm.append("files", png));
          const pageUpload = await api.post("/ocr/upload", pageForm, {
            headers: { "Content-Type": "multipart/form-data" }
          });

          scanRes = await api.post("/ocr/scan", {
            filenames: (pageUpload.data.files || []).map((f) => f.filename),
            language: ocrLanguage,
            forceLanguage: ocrLanguage === "Multilingual" ? "" : ocrLanguage,
            subject: defaultSubject,
            useGemini
          });
        }
      }

      setRawText(scanRes.data.rawText || "");
      setQuestions(scanRes.data.questions || []);
      setShowRawText((scanRes.data.questions || []).length === 0);
      setStatusMessage("");

      if ((scanRes.data.questions || []).length === 0) {
        setError(
          "No structured MCQs were automatically detected. Inspect or edit the extracted raw text below and click 'Re-Parse Text', or add questions manually."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "OCR processing failed. Please check the file format and try again."
      );
      setStatusMessage("");
    } finally {
      setProcessing(false);
    }
  };

  const handleReparseRawText = async () => {
    if (!rawText.trim()) return;
    setProcessing(true);
    setError("");
    try {
      const res = await api.post("/ocr/scan", {
        rawText,
        language: ocrLanguage,
        forceLanguage: ocrLanguage === "Multilingual" ? "" : ocrLanguage,
        subject: defaultSubject,
        useGemini
      });
      setQuestions(res.data.questions || []);
      if ((res.data.questions || []).length === 0) {
        setError("Parser could not detect Q/A format in the text.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to re-parse text.");
    } finally {
      setProcessing(false);
    }
  };

  const updateQuestionField = (idx, field, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        const updated = { ...q, [field]: value };
        if (field === "correctAnswer") {
          updated.isVerified = Number(value) >= 0;
        }
        return updated;
      })
    );
  };

  const updateOption = (qIdx, optIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOptions = [...q.options];
        nextOptions[optIdx] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const removeQuestion = (idx) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const addBlankQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        question: "",
        options: ["", "", "", ""],
        correctAnswer: -1,
        explanation: "",
        language: ocrLanguage === "Multilingual" ? "English" : ocrLanguage,
        subject: defaultSubject,
        difficulty: "Medium",
        isVerified: false
      }
    ]);
  };

  const handleSaveQuestions = async () => {
    setError("");
    setSaveSuccess("");

    if (questions.length === 0) {
      setError("No questions to save.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question?.trim()) {
        setError(`Question #${i + 1} is missing question text.`);
        return;
      }
      if (!Array.isArray(q.options) || q.options.some((opt) => !opt?.trim())) {
        setError(`Question #${i + 1} must have all 4 non-empty options.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = questions.map((q) => ({
        ...q,
        classLevel: q.classLevel || defaultClassLevel
      }));
      const res = await api.post("/questions", { questions: payload });
      const saved = res.data.questions || [];
      setSavedQuestionIds(saved.map((q) => q._id));
      setSaveSuccess(res.data.message);
      if (onQuestionsSaved) onQuestionsSaved();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to save questions to MongoDB."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickCreateTest = async (e) => {
    e.preventDefault();
    if (!quickTestTitle.trim() || savedQuestionIds.length === 0) return;

    setCreatingTest(true);
    setError("");
    try {
      const allVerified = questions.every((q) => Number(q.correctAnswer) >= 0);
      await api.post("/tests", {
        title: quickTestTitle.trim(),
        description: `Created via OCR Scanner (${savedQuestionIds.length} questions)`,
        language: ocrLanguage,
        classLevel: defaultClassLevel,
        questions: savedQuestionIds,
        duration: Number(quickTestDuration) || 40,
        totalMarks: savedQuestionIds.length,
        marksPerQuestion: 1,
        negativeMarking: 0,
        tabViolationLimit: 3,
        published: allVerified
      });
      setSaveSuccess(
        `Mock test "${quickTestTitle.trim()}" created${
          allVerified ? " and published!" : " as Draft (verify all answers before publishing)."
        }`
      );
      setQuickTestTitle("");
      if (onTestCreated) onTestCreated();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create mock test.");
    } finally {
      setCreatingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload & OCR Settings Card */}
      <div className="portal-card p-6 border border-slate-200/80">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-[#1e3a8a] flex items-center gap-2">
              <ScanText className="w-6 h-6 text-[#2563eb]" />
              <span>PDF & Photo to Question Scanner</span>
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Upload multi-page PDFs or question paper photographs (JPG, JPEG,
              PNG). Uses PDF.js + Tesseract.js at ₹0 cost.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              Target Class
            </label>
            <select
              value={defaultClassLevel}
              onChange={(e) => setDefaultClassLevel(e.target.value)}
              className="w-full px-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg bg-white text-sm font-semibold focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="Class 11">Class 11 Only</option>
              <option value="Class 12">Class 12 Only</option>
              <option value="All">Both (Class 11 & 12)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              OCR Language Mode
            </label>
            <select
              value={ocrLanguage}
              onChange={(e) => setOcrLanguage(e.target.value)}
              className="w-full px-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg bg-white text-sm font-semibold focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="Multilingual">
                Auto / Multilingual (English + Bengali)
              </option>
              <option value="English">English</option>
              <option value="Bengali">Bengali (বাংলা)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              Default Subject
            </label>
            <select
              value={defaultSubject}
              onChange={(e) => setDefaultSubject(e.target.value)}
              className="w-full px-3 py-2.5 border-2 border-[#cbd5e1] rounded-lg bg-white text-sm font-semibold focus:outline-none focus:border-[#3b82f6]"
            >
              {SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label
              className={`flex items-center gap-2.5 p-2.5 rounded-lg border w-full cursor-pointer text-xs sm:text-sm font-semibold ${
                geminiConfigured
                  ? "border-blue-300 bg-[#eff6ff] text-[#1e3a8a]"
                  : "border-slate-200 bg-[#f8fafc] text-slate-700"
              }`}
            >
              <input
                type="checkbox"
                checked={useGemini}
                onChange={(e) => setUseGemini(e.target.checked)}
                className="w-4 h-4 accent-[#2563eb]"
              />
              <Sparkles className="w-4 h-4 text-[#2563eb] shrink-0" />
              <span>
                {geminiConfigured
                  ? "Gemini AI OCR & Cleanup (Configured)"
                  : "Optional Gemini Cleanup (if key set)"}
              </span>
            </label>
          </div>
        </div>

        {/* File Dropzone */}
        <label className="block border-2 border-dashed border-blue-300 bg-[#eff6ff]/60 hover:bg-[#eff6ff] rounded-xl p-6 text-center cursor-pointer transition">
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={handleFileChange}
            className="hidden"
          />
          <Upload className="w-9 h-9 text-[#2563eb] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#1e3a8a]">
            Click to select PDF, JPG, JPEG, or PNG files
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Supports multi-question photos and multi-page scanned/text PDFs (max
            15 MB per file)
          </p>
        </label>

        {selectedFiles.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {selectedFiles.map((file, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f8fafc] border border-slate-200 text-xs font-semibold text-slate-700"
              >
                {file.type === "application/pdf" ? (
                  <FileText className="w-3.5 h-3.5 text-[#dc2626]" />
                ) : (
                  <FileImage className="w-3.5 h-3.5 text-[#2563eb]" />
                )}
                {file.name} ({Math.round(file.size / 1024)} KB)
              </span>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={processing || selectedFiles.length === 0}
            onClick={handleScan}
            className="px-6 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-50 transition shadow-sm"
          >
            <ScanText className="w-4 h-4" />
            <span>{processing ? "Scanning..." : "Upload & Extract Questions"}</span>
          </button>

          {rawText && (
            <button
              type="button"
              onClick={() => setShowRawText((p) => !p)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50"
            >
              {showRawText ? "Hide Raw OCR Text" : "Inspect Raw OCR Text"}
            </button>
          )}
        </div>

        {statusMessage && (
          <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-[#1e3a8a] text-sm font-semibold">
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
            {error}
          </div>
        )}

        {saveSuccess && (
          <div className="mt-4 p-3.5 rounded-lg bg-green-50 border border-green-300 text-[#15803d] text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}
      </div>

      {/* Optional Raw Text Editor & Re-parse */}
      {showRawText && (
        <div className="portal-card p-6 border border-slate-200/80">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-[#1e3a8a]">
              Extracted Raw Text (Editable)
            </h3>
            <button
              type="button"
              onClick={handleReparseRawText}
              disabled={processing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-900"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-Parse Text into MCQs</span>
            </button>
          </div>
          <textarea
            rows={10}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full p-3 border-2 border-[#cbd5e1] rounded-lg font-mono text-xs sm:text-sm focus:outline-none focus:border-[#3b82f6]"
          />
        </div>
      )}

      {/* Editable Extracted Questions Preview */}
      {questions.length > 0 && (
        <div className="portal-card p-6 border border-slate-200/80 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-xl font-bold text-[#1e3a8a]">
                Extracted Questions Preview ({questions.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Review OCR accuracy, verify answers, and correct math or text
                before saving to MongoDB.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={addBlankQuestion}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-slate-50"
              >
                <Plus className="w-4 h-4" />
                <span>Add Blank Card</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveQuestions}
                className="px-5 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60 shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>
                  {saving ? "Saving..." : `Save Approved Questions (${questions.length})`}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {questions.map((q, idx) => (
              <div
                key={idx}
                className="question-card p-5 border border-slate-200 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded bg-[#1e3a8a] text-white text-xs font-bold">
                      Question #{idx + 1}
                    </span>
                    {Number(q.correctAnswer) < 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-100 text-amber-800 text-xs font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Answer Unverified
                      </span>
                    )}
                    {q.isDuplicateInDb && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-100 text-[#dc2626] text-xs font-bold">
                        Duplicate in Database (will be skipped)
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeQuestion(idx)}
                    className="text-xs font-bold text-[#dc2626] hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Question Text
                  </label>
                  <textarea
                    rows={2}
                    value={q.question}
                    onChange={(e) =>
                      updateQuestionField(idx, "question", e.target.value)
                    }
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-[#3b82f6]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {["A", "B", "C", "D"].map((letter, optIdx) => (
                    <div key={letter}>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Option {letter}
                      </label>
                      <input
                        type="text"
                        value={q.options?.[optIdx] || ""}
                        onChange={(e) =>
                          updateOption(idx, optIdx, e.target.value)
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-[#3b82f6]"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Correct Answer
                    </label>
                    <select
                      value={q.correctAnswer}
                      onChange={(e) =>
                        updateQuestionField(
                          idx,
                          "correctAnswer",
                          Number(e.target.value)
                        )
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                    >
                      <option value={-1}>Unverified / Unknown</option>
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Language
                    </label>
                    <select
                      value={q.language}
                      onChange={(e) =>
                        updateQuestionField(idx, "language", e.target.value)
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="English">English</option>
                      <option value="Bengali">Bengali</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Subject
                    </label>
                    <select
                      value={q.subject}
                      onChange={(e) =>
                        updateQuestionField(idx, "subject", e.target.value)
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {SUBJECTS.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Difficulty
                    </label>
                    <select
                      value={q.difficulty}
                      onChange={(e) =>
                        updateQuestionField(idx, "difficulty", e.target.value)
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Explanation (Optional)
                  </label>
                  <input
                    type="text"
                    value={q.explanation || ""}
                    onChange={(e) =>
                      updateQuestionField(idx, "explanation", e.target.value)
                    }
                    placeholder="Add concept explanation for students..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Quick Test Creation from Saved Questions */}
          {savedQuestionIds.length > 0 && (
            <form
              onSubmit={handleQuickCreateTest}
              className="p-5 rounded-xl bg-[#eff6ff] border-2 border-[#bfdbfe] space-y-3"
            >
              <h4 className="font-bold text-[#1e3a8a]">
                Create Mock Test from {savedQuestionIds.length} Saved Questions
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={quickTestTitle}
                  onChange={(e) => setQuickTestTitle(e.target.value)}
                  placeholder="Mock Test Title (e.g., CTET Mock Test 2)"
                  required
                  className="sm:col-span-2 px-3.5 py-2 border border-blue-300 rounded-lg bg-white text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={quickTestDuration}
                  onChange={(e) => setQuickTestDuration(e.target.value)}
                  placeholder="Duration (min)"
                  className="px-3.5 py-2 border border-blue-300 rounded-lg bg-white text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={creatingTest}
                className="px-5 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold text-sm"
              >
                {creatingTest ? "Creating Test..." : "Create & Publish Mock Test"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
