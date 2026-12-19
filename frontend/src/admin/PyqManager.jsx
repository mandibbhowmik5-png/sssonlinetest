import { useEffect, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload
} from "lucide-react";
import api from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import ConfirmDialog from "../components/ConfirmDialog";
import { formatFileSize, openPyqPdf } from "../utils/pyqActions";

const EMPTY_FORM = {
  title: "",
  year: "",
  classLevel: "Class 11",
  language: "English",
  description: "",
  externalUrl: ""
};

export default function PyqManager() {
  const [pyqs, setPyqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [pdfFile, setPdfFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [openingId, setOpeningId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadPyqs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (classFilter !== "All") params.classLevel = classFilter;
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
  }, [classFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Please enter a PYQ title (e.g., HS Math 2024 Question Paper).");
      return;
    }

    if (!pdfFile && !form.externalUrl.trim()) {
      setError("Please select a PDF file to upload or enter a PDF URL.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("year", form.year.trim());
      fd.append("classLevel", form.classLevel);
      fd.append("language", form.language);
      fd.append("description", form.description.trim());
      if (form.externalUrl.trim()) {
        fd.append("externalUrl", form.externalUrl.trim());
      }
      if (pdfFile) {
        fd.append("pdf", pdfFile);
      }

      const res = await api.post("/pyqs", fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setSuccess(res.data.message || "PYQ PDF posted!");
      setForm((prev) => ({
        ...EMPTY_FORM,
        classLevel: prev.classLevel,
        language: prev.language
      }));
      setPdfFile(null);
      const fileInput = document.getElementById("pyq-pdf-upload-input");
      if (fileInput) fileInput.value = "";
      loadPyqs();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload PYQ PDF.");
    } finally {
      setUploading(false);
    }
  };

  const handleChangeClass = async (pyqId, nextClass) => {
    setError("");
    try {
      await api.put(`/pyqs/${pyqId}`, { classLevel: nextClass });
      loadPyqs();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update PYQ class.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/pyqs/${deleteTarget._id}`);
      setDeleteTarget(null);
      loadPyqs();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete PYQ.");
      setDeleteTarget(null);
    }
  };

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
    <div className="space-y-6">
      {/* Upload New PYQ PDF Form */}
      <section className="portal-card p-6 border border-slate-200/80 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#1e3a8a] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#2563eb]" />
            <span>Post PYQ PDF (Class 11 & Class 12)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Upload Previous Year Question Paper PDFs (up to 12 MB). Stored
            permanently in MongoDB so students in the selected class can view or
            download them anytime.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                PYQ Paper Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g., HS Class 12 Mathematics PYQ 2024"
                className="w-full px-3 py-2 border-2 border-[#cbd5e1] rounded-lg text-sm focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Target Class *
              </label>
              <select
                value={form.classLevel}
                onChange={(e) =>
                  setForm((p) => ({ ...p, classLevel: e.target.value }))
                }
                className="w-full px-3 py-2 border-2 border-[#cbd5e1] rounded-lg text-sm font-bold text-[#1e3a8a] bg-white"
              >
                <option value="Class 11">Class 11 Only</option>
                <option value="Class 12">Class 12 Only</option>
                <option value="All">Both (Class 11 & 12)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Exam Year
              </label>
              <input
                type="text"
                value={form.year}
                onChange={(e) =>
                  setForm((p) => ({ ...p, year: e.target.value }))
                }
                placeholder="e.g., 2024 or 2023"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Language
              </label>
              <select
                value={form.language}
                onChange={(e) =>
                  setForm((p) => ({ ...p, language: e.target.value }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali</option>
                <option value="Multilingual">Multilingual</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Short Note / Chapter Coverage (Optional)
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="e.g., Full Board Paper with Marking Scheme"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Upload PDF File (.pdf, max 12 MB)
              </label>
              <label className="flex items-center justify-between gap-2 px-3 py-2.5 border-2 border-dashed border-blue-300 bg-[#eff6ff]/60 hover:bg-[#eff6ff] rounded-lg cursor-pointer text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-[#1e3a8a] truncate">
                  <Upload className="w-4 h-4 text-[#2563eb] shrink-0" />
                  <span className="truncate">
                    {pdfFile
                      ? `${pdfFile.name} (${formatFileSize(pdfFile.size)})`
                      : "Choose PDF file from device..."}
                  </span>
                </span>
                <input
                  id="pyq-pdf-upload-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Or External PDF Link (Optional if uploading file)
              </label>
              <input
                type="url"
                value={form.externalUrl}
                onChange={(e) =>
                  setForm((p) => ({ ...p, externalUrl: e.target.value }))
                }
                placeholder="https://drive.google.com/..."
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-xs sm:text-sm font-semibold">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-[#15803d] text-xs sm:text-sm font-semibold">
              {success}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{uploading ? "Uploading PDF..." : "Post PYQ PDF"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Posted PYQ List */}
      <section className="portal-card p-6 border border-slate-200/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[#1e3a8a]">
            Posted PYQ PDFs ({pyqs.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadPyqs()}
                placeholder="Search title/year & Enter..."
                className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs sm:text-sm bg-white"
              />
            </div>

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
        </div>

        {loading ? (
          <LoadingSpinner message="Loading PYQ PDFs..." />
        ) : pyqs.length === 0 ? (
          <div className="text-center py-10 bg-[#f8fafc] rounded-xl border border-dashed border-slate-300 text-slate-500 text-sm">
            No PYQ PDFs posted for this filter yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pyqs.map((pyq) => (
              <div
                key={pyq._id}
                className="question-card p-4 border border-slate-200 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#eff6ff] text-[#1e3a8a] border border-blue-200">
                        {pyq.language}
                      </span>
                      {pyq.year && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {pyq.year}
                        </span>
                      )}
                    </div>

                    <select
                      value={pyq.classLevel || "All"}
                      onChange={(e) => handleChangeClass(pyq._id, e.target.value)}
                      className="px-2 py-1 rounded border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-bold"
                    >
                      <option value="Class 11">Class 11</option>
                      <option value="Class 12">Class 12</option>
                      <option value="All">Both (11 & 12)</option>
                    </select>
                  </div>

                  <h4 className="text-base font-bold text-[#1e3a8a]">
                    {pyq.title}
                  </h4>
                  {pyq.description && (
                    <p className="text-xs text-slate-600 mt-1">
                      {pyq.description}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500 mt-2">
                    {pyq.hasFile
                      ? `${pyq.fileName} • ${formatFileSize(pyq.fileSize)}`
                      : "External PDF Link"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    disabled={openingId === pyq._id}
                    onClick={() => handleOpen(pyq, false)}
                    className="px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{openingId === pyq._id ? "Opening..." : "View PDF"}</span>
                  </button>

                  {pyq.hasFile && (
                    <button
                      type="button"
                      disabled={openingId === pyq._id}
                      onClick={() => handleOpen(pyq, true)}
                      className="px-3 py-1.5 rounded-lg bg-[#eff6ff] hover:bg-blue-100 text-[#1e3a8a] border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(pyq)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-xs font-bold inline-flex items-center gap-1 hover:bg-red-100 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete PYQ PDF?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete PYQ"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
