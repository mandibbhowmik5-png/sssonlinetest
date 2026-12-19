import { useCallback, useEffect, useState } from "react";
import { Award, Clock, Medal, RefreshCw, Trophy, Users } from "lucide-react";
import api from "../services/api";
import CircularProgress from "./CircularProgress";

function formatDurationSeconds(seconds = 0) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}m ${secs}s`;
}

function getRankBadge(rank) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-extrabold text-xs border border-amber-300">
        <Trophy className="h-4 w-4" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 font-extrabold text-xs border border-slate-300">
        <Medal className="h-4 w-4" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 text-orange-700 font-extrabold text-xs border border-orange-300">
        <Award className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-600 font-bold text-xs border border-slate-200">
      #{rank}
    </span>
  );
}

export default function TestLeaderboard({ testId, testTitle, showHeader = true }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const loadLeaderboard = useCallback(async () => {
    if (!testId) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/results/leaderboard/${testId}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, [testId]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  if (!testId) return null;

  const entries = data?.leaderboard || [];
  const currentUserEntry = data?.currentUserEntry;

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 border border-amber-200">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-[#1e3a8a] truncate">
                Mock Test Leaderboard
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {data?.test?.title || testTitle || "Top performers"} •{" "}
                {data?.totalParticipants ?? entries.length} participant
                {(data?.totalParticipants ?? entries.length) === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadLeaderboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-500">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-600 mb-2" />
          <p className="text-sm font-medium">Loading rankings...</p>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 rounded-xl bg-[#f8fafc] border border-dashed border-slate-300 text-center">
          <Users className="h-9 w-9 text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">No attempts yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Be the first student to complete this mock test and claim Rank #1!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {currentUserEntry && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                {getRankBadge(currentUserEntry.rank)}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">
                    Your Best Rank ({data.totalParticipants} participants)
                  </p>
                  <p className="truncate text-sm font-extrabold text-slate-900">
                    {currentUserEntry.score} / {currentUserEntry.totalMarks} marks
                    <span className="ml-2 text-xs font-medium text-slate-600">
                      • {formatDurationSeconds(currentUserEntry.timeTaken)}
                    </span>
                  </p>
                </div>
              </div>
              <CircularProgress
                percentage={currentUserEntry.percentage}
                size={54}
                strokeWidth={5}
              />
            </div>
          )}

          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={`${entry.rank}-${entry.studentName}-${entry.submittedAt}`}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition ${
                  entry.isCurrentUser
                    ? "border-blue-300 bg-blue-50/40"
                    : entry.rank === 1
                      ? "border-amber-200 bg-amber-50/30"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {getRankBadge(entry.rank)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {entry.studentName}
                      </p>
                      {entry.isCurrentUser && (
                        <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                          You
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Score: {entry.score}/{entry.totalMarks}
                      </span>
                      <span>
                        Correct: {entry.correctCount}/{entry.totalQuestions}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDurationSeconds(entry.timeTaken)}
                      </span>
                    </div>
                  </div>
                </div>

                <CircularProgress
                  percentage={entry.percentage}
                  size={52}
                  strokeWidth={5}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
