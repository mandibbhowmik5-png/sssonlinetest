import { AlertTriangle, X } from "lucide-react";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  stats = null,
  onConfirm,
  onCancel,
  loading = false
}) {
  if (!open) return null;

  const confirmClass =
    confirmVariant === "danger"
      ? "bg-[#dc2626] hover:bg-red-700 text-white"
      : confirmVariant === "success"
      ? "bg-[#16a34a] hover:bg-[#15803d] text-white"
      : "bg-[#2563eb] hover:bg-[#1d4ed8] text-white";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-blue-50 text-[#1e3a8a]">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#1e3a8a]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="text-slate-400 hover:text-slate-600"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          {description}
        </p>

        {stats && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 bg-[#f8fafc] p-3.5 rounded-lg border border-slate-200 text-sm">
            {stats.map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-slate-600">{item.label}:</span>
                <span className={`font-bold ${item.color || "text-slate-900"}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-60 ${confirmClass}`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
