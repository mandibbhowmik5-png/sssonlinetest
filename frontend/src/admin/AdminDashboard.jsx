import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Database,
  FileCheck2,
  FileText,
  ScanText,
  Users
} from "lucide-react";
import Navbar from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import OcrScanner from "./OcrScanner";
import QuestionManager from "./QuestionManager";
import TestManager from "./TestManager";
import StudentResultsManager from "./StudentResultsManager";
import PyqManager from "./PyqManager";
import api from "../services/api";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "scanner", label: "PDF / Photo OCR Scanner", icon: ScanText },
  { id: "questions", label: "Question Bank", icon: Database },
  { id: "tests", label: "Mock Tests", icon: ClipboardList },
  { id: "pyqs", label: "PYQ PDFs", icon: FileText },
  { id: "students", label: "Students & Results", icon: Users }
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [recentResults, setRecentResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const loadStats = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/stats");
      setStats(res.data.stats);
      setRecentResults(res.data.recentResults || []);
    } catch {
      // Handled smoothly
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [refreshCounter]);

  const triggerRefresh = () => setRefreshCounter((c) => c + 1);

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-12">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* Admin Navigation Bar */}
        <div className="portal-card p-3 border border-slate-200/80 flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition ${
                  active
                    ? "bg-[#1e3a8a] text-white shadow-sm"
                    : "text-slate-600 hover:bg-[#eff6ff] hover:text-[#1e3a8a]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === "overview" && (
          <div className="space-y-6">
            {loading || !stats ? (
              <LoadingSpinner message="Loading administrator statistics..." />
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="portal-card p-5 border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                      <span>Total Students</span>
                      <Users className="w-4 h-4 text-[#2563eb]" />
                    </div>
                    <p className="text-3xl font-bold text-[#1e3a8a] mt-2">
                      {stats.totalStudents}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Class 11: {stats.class11Students || 0} • Class 12:{" "}
                      {stats.class12Students || 0}
                    </p>
                  </div>

                  <div className="portal-card p-5 border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                      <span>Question Bank</span>
                      <Database className="w-4 h-4 text-[#2563eb]" />
                    </div>
                    <p className="text-3xl font-bold text-[#1e3a8a] mt-2">
                      {stats.totalQuestions}
                    </p>
                    {stats.unverifiedQuestions > 0 && (
                      <p className="text-xs text-amber-700 font-semibold mt-1">
                        {stats.unverifiedQuestions} unverified
                      </p>
                    )}
                  </div>

                  <div className="portal-card p-5 border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                      <span>Published Tests</span>
                      <BookOpen className="w-4 h-4 text-[#16a34a]" />
                    </div>
                    <p className="text-3xl font-bold text-[#1e3a8a] mt-2">
                      {stats.publishedTests} / {stats.totalTests}
                    </p>
                  </div>

                  <div className="portal-card p-5 border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
                      <span>Total Attempts</span>
                      <FileCheck2 className="w-4 h-4 text-[#16a34a]" />
                    </div>
                    <p className="text-3xl font-bold text-[#1e3a8a] mt-2">
                      {stats.totalAttempts}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Avg Score: {stats.averagePercentage}%
                    </p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="portal-card p-6 border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#1e3a8a]">
                      Quick Actions
                    </h2>
                    <p className="text-sm text-slate-600">
                      Scan a CTET paper PDF/photo or create a new mock test.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab("scanner")}
                      className="px-4 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center gap-2"
                    >
                      <ScanText className="w-4 h-4" />
                      <span>Open OCR Scanner</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("tests")}
                      className="px-4 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm inline-flex items-center gap-2"
                    >
                      <ClipboardList className="w-4 h-4" />
                      <span>Manage Mock Tests</span>
                    </button>
                  </div>
                </div>

                {/* Recent Submissions */}
                <div className="portal-card p-6 border border-slate-200/80">
                  <h3 className="text-lg font-bold text-[#1e3a8a] mb-3">
                    Recent Student Submissions
                  </h3>
                  {recentResults.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No submissions yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-[#f8fafc] border-y border-slate-200 text-[#1e3a8a]">
                            <th className="py-2.5 px-4 font-bold">Student</th>
                            <th className="py-2.5 px-3 font-bold">Test</th>
                            <th className="py-2.5 px-3 font-bold">Score</th>
                            <th className="py-2.5 px-3 font-bold">%</th>
                            <th className="py-2.5 px-3 font-bold">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {recentResults.map((r) => (
                            <tr key={r._id}>
                              <td className="py-2.5 px-4 font-semibold">
                                <span>{r.userId?.name || "Student"}</span>
                                {r.userId?.studentClass && (
                                  <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                                    {r.userId.studentClass}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">
                                {r.testId?.title || "Mock Test"}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-[#1e3a8a]">
                                {r.score} / {r.totalMarks}
                              </td>
                              <td className="py-2.5 px-3 font-bold">
                                {r.percentage}%
                              </td>
                              <td className="py-2.5 px-3 text-xs text-slate-500">
                                {new Date(r.submittedAt).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "scanner" && (
          <OcrScanner
            onQuestionsSaved={triggerRefresh}
            onTestCreated={() => {
              triggerRefresh();
              setActiveTab("tests");
            }}
          />
        )}

        {activeTab === "questions" && (
          <QuestionManager refreshTrigger={refreshCounter} />
        )}

        {activeTab === "tests" && <TestManager refreshTrigger={refreshCounter} />}

        {activeTab === "pyqs" && <PyqManager />}

        {activeTab === "students" && <StudentResultsManager />}
      </main>
    </div>
  );
}
