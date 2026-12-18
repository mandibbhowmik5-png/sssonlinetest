import { Loader2 } from "lucide-react";

export default function LoadingSpinner({
  fullScreen = false,
  message = "Loading..."
}) {
  if (fullScreen) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-10 h-10 text-[#2563eb] animate-spin mb-3" />
        <p className="text-slate-600 font-medium">{message}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-10 gap-3 text-slate-600">
      <Loader2 className="w-6 h-6 text-[#2563eb] animate-spin" />
      <span className="font-medium">{message}</span>
    </div>
  );
}
