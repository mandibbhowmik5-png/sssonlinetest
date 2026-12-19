import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Send,
  ShieldAlert
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useExamSession } from "../hooks/useExamSession";
import LoadingSpinner from "../components/LoadingSpinner";
import ConfirmDialog from "../components/ConfirmDialog";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function ExamPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState("");

  const latestStateRef = useRef({
    answers: {},
    markedForReview: {},
    timeRemaining: 0,
    tabViolations: 0
  });

  useEffect(() => {
    let active = true;
    async function loadTest() {
      setLoading(true);
      try {
        const res = await api.get(`/tests/${id}`);
        if (active) {
          setTest(res.data.test);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load this mock test."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadTest();
    return () => {
      active = false;
    };
  }, [id]);

  const performSubmit = useCallback(
    async (reason = "manual", overrideViolations = null) => {
      if (!test || submitting || isSubmitted) return;
      setSubmitting(true);
      setIsSubmitted(true);
      setConfirmOpen(false);
      if (reason === "tab_violation") {
        setAutoSubmitNotice(
          `Tab-switch limit reached (${overrideViolations || 3} times). Auto-submitting your examination...`
        );
      } else if (reason === "timer_expired") {
        setAutoSubmitNotice("Time expired. Auto-submitting your examination...");
      }

      const snapshot = latestStateRef.current;
      const totalSeconds = (test.duration || 40) * 60;
      const timeTaken = Math.max(0, totalSeconds - (snapshot.timeRemaining || 0));

      const formattedAnswers = (test.questions || []).map((q) => ({
        questionId: q._id,
        selectedOption:
          snapshot.answers[q._id] !== undefined
            ? snapshot.answers[q._id]
            : null,
        markedForReview: Boolean(snapshot.markedForReview[q._id])
      }));

      try {
        const res = await api.post("/results", {
          testId: test._id,
          answers: formattedAnswers,
          timeTaken,
          autoSubmitted: reason !== "manual",
          submissionReason: reason,
          tabSwitchCount:
            overrideViolations !== null
              ? overrideViolations
              : snapshot.tabViolations || 0
        });

        localStorage.removeItem(`ctet_exam_draft_${user?.id}_${test._id}`);
        navigate(`/results/${res.data.resultId}`, { replace: true });
      } catch (err) {
        setIsSubmitted(false);
        setSubmitting(false);
        setAutoSubmitNotice("");
        setError(
          err.response?.data?.message ||
            "Failed to submit test. Please try again."
        );
      }
    },
    [test, submitting, isSubmitted, navigate, user?.id]
  );

  const session = useExamSession({
    test,
    userId: user?.id,
    onAutoSubmit: performSubmit,
    isSubmitted
  });

  useEffect(() => {
    latestStateRef.current = {
      answers: session.answers,
      markedForReview: session.markedForReview,
      timeRemaining: session.timeRemaining,
      tabViolations: session.tabViolations
    };
  }, [
    session.answers,
    session.markedForReview,
    session.timeRemaining,
    session.tabViolations
  ]);

  const questions = test?.questions || [];
  const currentQuestion = questions[session.currentIndex];

  const summary = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let answeredAndMarked = 0;
    let unanswered = 0;

    questions.forEach((q) => {
      const hasAns = session.answers[q._id] !== undefined;
      const isMarked = Boolean(session.markedForReview[q._id]);
      if (hasAns && isMarked) answeredAndMarked += 1;
      else if (hasAns) answered += 1;
      else if (isMarked) marked += 1;
      else unanswered += 1;
    });

    return { answered, marked, answeredAndMarked, unanswered };
  }, [questions, session.answers, session.markedForReview]);

  const formatClock = (totalSecs) => {
    const mins = Math.floor((totalSecs || 0) / 60);
    const secs = (totalSecs || 0) % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const getPaletteClass = (q, idx) => {
    const isCurrent = idx === session.currentIndex;
    const hasAns = session.answers[q._id] !== undefined;
    const isMarked = Boolean(session.markedForReview[q._id]);
    const isVisited = Boolean(session.visitedQuestions[idx]);

    let base = "bg-slate-200 text-slate-700 border-slate-300";
    if (hasAns && isMarked) {
      base = "bg-indigo-600 text-white border-indigo-700";
    } else if (hasAns) {
      base = "bg-[#16a34a] text-white border-[#15803d]";
    } else if (isMarked) {
      base = "bg-purple-600 text-white border-purple-700";
    } else if (isVisited) {
      base = "bg-[#dc2626] text-white border-red-700";
    }

    return `${base} ${
      isCurrent ? "ring-2 ring-offset-2 ring-[#2563eb] scale-105" : ""
    }`;
  };

  if (loading) {
    return <LoadingSpinner fullScreen message="Preparing examination hall..." />;
  }

  if (error && !test) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4">
        <div className="portal-card max-w-md w-full p-6 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-[#dc2626] mx-auto" />
          <h2 className="text-xl font-bold text-[#1e3a8a]">
            Cannot Start Examination
          </h2>
          <p className="text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="w-full py-2.5 rounded-lg bg-[#2563eb] text-white font-bold"
          >
            {t.backToDashboard}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-10">
      {/* Top Sticky Exam Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-xl font-bold text-[#1e3a8a]">
              {test.title}
            </h1>
            <p className="text-xs text-slate-500">
              {questions.length} {t.questionsLabel} • {test.totalMarks}{" "}
              {t.marksLabel} • {t.positiveRule}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {(test.tabViolationLimit === undefined ||
              test.tabViolationLimit === null ||
              test.tabViolationLimit > 0) && (
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  session.tabViolations > 0
                    ? "bg-amber-50 text-amber-800 border-amber-300"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Tab Warnings: {session.tabViolations} /{" "}
                  {test.tabViolationLimit ?? 3}
                </span>
              </div>
            )}

            {/* Reference-inspired sticky red-bordered Countdown Timer */}
            <div
              id="timer"
              className={`px-4 py-2 rounded-lg border-2 font-bold text-base sm:text-lg flex items-center gap-2 shadow-sm ${
                session.timeRemaining <= 300
                  ? "border-[#dc2626] bg-red-50 text-[#dc2626] animate-pulse"
                  : "border-[#dc2626] bg-white text-[#dc2626]"
              }`}
            >
              <Clock className="w-5 h-5" />
              <span>
                {t.timeRemaining}: {formatClock(session.timeRemaining)}
              </span>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4">
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#dc2626] text-sm font-semibold">
            {error}
          </div>
        </div>
      )}

      {/* Main Two-Column Exam Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center Question Area */}
        <section className="lg:col-span-8 portal-card p-5 sm:p-7 border border-slate-200/80">
          {currentQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 mb-5">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-md bg-[#1e3a8a] text-white font-bold text-sm">
                    {t.questionPrefix} {session.currentIndex + 1} /{" "}
                    {questions.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#eff6ff] text-[#1e3a8a] font-semibold text-xs border border-blue-200">
                    {currentQuestion.subject}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  +{test.marksPerQuestion || 1} Mark | Auto-saved
                </span>
              </div>

              {/* Question Block styled faithfully like the reference website */}
              <div className="question-card p-5 mb-6">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed whitespace-pre-wrap">
                  {currentQuestion.questionText}
                </h2>

                <div className="mt-5 space-y-3">
                  {currentQuestion.options.map((optText, optIdx) => {
                    const isSelected =
                      session.answers[currentQuestion._id] === optIdx;
                    const letter = OPTION_LETTERS[optIdx];
                    return (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-3 p-3.5 cursor-pointer ${
                          isSelected ? "option-row-selected" : "option-row"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion._id}`}
                          checked={isSelected}
                          onChange={() =>
                            session.selectOption(currentQuestion._id, optIdx)
                          }
                          className="mt-1 w-4 h-4 accent-[#2563eb] cursor-pointer"
                        />
                        <span className="text-sm sm:text-base text-slate-800 leading-snug">
                          <strong className="text-[#1e3a8a] mr-2">
                            {letter}.
                          </strong>
                          {optText}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Action Controls Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      session.toggleMarkForReview(currentQuestion._id)
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg font-bold text-xs sm:text-sm border transition ${
                      session.markedForReview[currentQuestion._id]
                        ? "bg-purple-600 text-white border-purple-700"
                        : "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>
                      {session.markedForReview[currentQuestion._id]
                        ? t.unmarkReviewBtn
                        : t.markReviewBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => session.clearResponse(currentQuestion._id)}
                    disabled={session.answers[currentQuestion._id] === undefined}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg font-bold text-xs sm:text-sm border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <Eraser className="w-4 h-4" />
                    <span>{t.clearResponseBtn}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    disabled={session.currentIndex === 0}
                    onClick={() =>
                      session.goToQuestion(session.currentIndex - 1)
                    }
                    className="inline-flex items-center gap-1 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{t.previousBtn}</span>
                  </button>

                  {session.currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        session.goToQuestion(session.currentIndex + 1)
                      }
                      className="inline-flex items-center gap-1 px-5 py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm transition shadow-sm"
                    >
                      <span>{t.nextBtn}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(true)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-sm transition shadow-sm"
                    >
                      <Send className="w-4 h-4" />
                      <span>{t.submitTestBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-slate-500">
              No questions found in this test.
            </div>
          )}
        </section>

        {/* Right Sidebar: Question Palette + Submit Button */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="portal-card p-5 border border-slate-200/80">
            <h3 className="text-base font-bold text-[#1e3a8a] mb-3">
              {t.questionPalette}
            </h3>

            {/* Status Legend */}
            <div className="grid grid-cols-2 gap-2 text-xs mb-4 bg-[#f8fafc] p-3 rounded-lg border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded bg-[#16a34a] inline-block shrink-0" />
                <span>
                  {t.answeredLegend} ({summary.answered})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded bg-[#dc2626] inline-block shrink-0" />
                <span>{t.notAnsweredLegend}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded bg-purple-600 inline-block shrink-0" />
                <span>
                  {t.reviewLegend} ({summary.marked})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded bg-indigo-600 inline-block shrink-0" />
                <span>
                  {t.answeredReviewLegend} ({summary.answeredAndMarked})
                </span>
              </div>
              <div className="flex items-center gap-2 col-span-2">
                <span className="w-4 h-4 rounded bg-slate-200 border border-slate-300 inline-block shrink-0" />
                <span>
                  {t.notVisitedLegend} / {t.unanswered} ({summary.unanswered})
                </span>
              </div>
            </div>

            {/* Number Grid */}
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-[340px] overflow-y-auto p-1">
              {questions.map((q, idx) => (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => session.goToQuestion(idx)}
                  className={`h-10 rounded-lg border font-bold text-sm transition ${getPaletteClass(
                    q,
                    idx
                  )}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="mt-5 w-full py-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>{t.submitTestBtn}</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      <ConfirmDialog
        open={confirmOpen}
        title={t.confirmSubmitTitle}
        description={t.confirmSubmitDesc}
        confirmLabel={t.confirmSubmitBtn}
        cancelLabel={t.cancelBtn}
        confirmVariant="success"
        loading={submitting}
        stats={[
          { label: t.totalQuestions, value: questions.length },
          {
            label: t.answeredLegend,
            value: summary.answered + summary.answeredAndMarked,
            color: "text-[#16a34a]"
          },
          {
            label: t.reviewLegend,
            value: summary.marked + summary.answeredAndMarked,
            color: "text-purple-700"
          },
          {
            label: t.unanswered,
            value: summary.unanswered + summary.marked,
            color: "text-[#dc2626]"
          }
        ]}
        onConfirm={() => performSubmit("manual")}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Auto-Submitting Overlay */}
      {autoSubmitNotice && submitting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border-2 border-[#dc2626] text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-[#dc2626] mx-auto animate-pulse" />
            <h3 className="text-lg font-extrabold text-[#1e3a8a]">
              Auto-Submitting Examination
            </h3>
            <p className="text-sm font-semibold text-slate-700">
              {autoSubmitNotice}
            </p>
          </div>
        </div>
      )}

      {/* Tab-Switch Security Warning Modal */}
      {session.warningModalOpen && !autoSubmitNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border-2 border-[#dc2626]">
            <div className="flex items-center gap-3 text-[#dc2626]">
              <ShieldAlert className="w-7 h-7 shrink-0" />
              <h3 className="text-lg font-bold">{t.tabWarningTitle}</h3>
            </div>
            <p className="mt-3 text-sm text-slate-700 leading-relaxed">
              {t.tabWarningBody}
            </p>
            {(test.tabViolationLimit === undefined ||
              test.tabViolationLimit === null ||
              test.tabViolationLimit > 0) && (
              <p className="mt-2 text-sm font-bold text-[#dc2626]">
                Warning {session.tabViolations} of {test.tabViolationLimit ?? 3}.{" "}
                {session.tabViolations + 1 >= (test.tabViolationLimit ?? 3)
                  ? "Final warning: 1 more tab switch (3rd time) will auto-submit your test immediately!"
                  : `Auto-submit will trigger on switch #${test.tabViolationLimit ?? 3}.`}
              </p>
            )}
            <button
              type="button"
              onClick={() => session.setWarningModalOpen(false)}
              className="mt-5 w-full py-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm"
            >
              Return to Examination
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
