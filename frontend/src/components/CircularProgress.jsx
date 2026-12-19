export default function CircularProgress({
  percentage = 0,
  size = 56,
  strokeWidth = 5,
  labelClassName = ""
}) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 60 ? "#16a34a" : clamped >= 40 ? "#2563eb" : "#dc2626";
  const textColor =
    clamped >= 60
      ? "text-emerald-700"
      : clamped >= 40
        ? "text-blue-700"
        : "text-red-700";

  const displayPercent = Number.isInteger(clamped)
    ? `${clamped}%`
    : `${clamped.toFixed(1)}%`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Score percentage ${displayPercent}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.4s ease" }}
        />
      </svg>
      <span
        className={`absolute font-extrabold tracking-tight ${textColor} ${
          labelClassName || (size >= 72 ? "text-sm" : size >= 52 ? "text-[11px]" : "text-[10px]")
        }`}
      >
        {displayPercent}
      </span>
    </div>
  );
}
