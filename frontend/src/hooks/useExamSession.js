import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Manages countdown timer, local auto-save draft, navigation prevention, and tab-switch proctoring.
 */
export function useExamSession({
  test,
  userId,
  onAutoSubmit,
  isSubmitted
}) {
  const storageKey = test && userId ? `ctet_exam_draft_${userId}_${test._id}` : null;

  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});
  const [visitedQuestions, setVisitedQuestions] = useState({ 0: true });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [tabViolations, setTabViolations] = useState(0);
  const [warningModalOpen, setWarningModalOpen] = useState(false);

  const initializedRef = useRef(false);
  const lastViolationAtRef = useRef(0);
  const isAwayRef = useRef(false);
  const tabViolationsRef = useRef(0);
  const autoSubmitTriggeredRef = useRef(false);
  const onAutoSubmitRef = useRef(onAutoSubmit);

  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit;
  }, [onAutoSubmit]);

  // Restore saved draft or initialize fresh exam state
  useEffect(() => {
    if (!test || !storageKey || initializedRef.current) return;
    initializedRef.current = true;

    const fullSeconds = (test.duration || 40) * 60;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setAnswers(parsed.answers || {});
        setMarkedForReview(parsed.markedForReview || {});
        setVisitedQuestions(parsed.visitedQuestions || { 0: true });
        setCurrentIndex(
          typeof parsed.currentIndex === "number" ? parsed.currentIndex : 0
        );
        const restoredViolations = parsed.tabViolations || 0;
        tabViolationsRef.current = restoredViolations;
        setTabViolations(restoredViolations);
        setTimeRemaining(
          typeof parsed.timeRemaining === "number" && parsed.timeRemaining > 0
            ? Math.min(parsed.timeRemaining, fullSeconds)
            : fullSeconds
        );
        return;
      }
    } catch {
      // Ignore corrupt draft
    }

    setTimeRemaining(fullSeconds);
  }, [test, storageKey]);

  // Auto-save answers and progress to localStorage whenever state updates
  useEffect(() => {
    if (!storageKey || !initializedRef.current || isSubmitted) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          answers,
          markedForReview,
          visitedQuestions,
          currentIndex,
          timeRemaining,
          tabViolations,
          savedAt: Date.now()
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    storageKey,
    answers,
    markedForReview,
    visitedQuestions,
    currentIndex,
    timeRemaining,
    tabViolations,
    isSubmitted
  ]);

  const clearDraft = useCallback(() => {
    if (storageKey) {
      localStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  // Countdown timer
  useEffect(() => {
    if (!test || isSubmitted || !initializedRef.current) return;
    if (timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!autoSubmitTriggeredRef.current) {
            autoSubmitTriggeredRef.current = true;
            onAutoSubmitRef.current("timer_expired");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [test, isSubmitted, timeRemaining, onAutoSubmit]);

  // Tab-switch and window visibility detection (auto-submits on reaching limit, default 3rd switch)
  useEffect(() => {
    if (!test || isSubmitted) return;

    const recordViolation = () => {
      if (isAwayRef.current || autoSubmitTriggeredRef.current) return;
      const now = Date.now();
      if (now - lastViolationAtRef.current < 250) return;
      lastViolationAtRef.current = now;
      isAwayRef.current = true;

      const nextCount = tabViolationsRef.current + 1;
      tabViolationsRef.current = nextCount;
      setTabViolations(nextCount);

      const rawLimit = test.tabViolationLimit;
      const limit =
        rawLimit === undefined || rawLimit === null ? 3 : Number(rawLimit);

      if (limit > 0 && nextCount >= limit) {
        autoSubmitTriggeredRef.current = true;
        setWarningModalOpen(false);
        onAutoSubmitRef.current("tab_violation", nextCount);
      } else {
        setWarningModalOpen(true);
      }
    };

    const handleReturnToExam = () => {
      if (!document.hidden) {
        isAwayRef.current = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation();
      } else {
        handleReturnToExam();
      }
    };

    const handleWindowBlur = () => {
      recordViolation();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleReturnToExam);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleReturnToExam);
    };
  }, [test, isSubmitted]);

  // Prevent accidental page reload or browser Back navigation during active exam
  useEffect(() => {
    if (!test || isSubmitted) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue =
        "Your CTET examination is in progress. Are you sure you want to leave?";
      return e.returnValue;
    };

    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
      setWarningModalOpen(true);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [test, isSubmitted]);

  const goToQuestion = useCallback((idx) => {
    setCurrentIndex(idx);
    setVisitedQuestions((prev) => ({ ...prev, [idx]: true }));
  }, []);

  const selectOption = useCallback((questionId, optionIdx) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  }, []);

  const clearResponse = useCallback((questionId) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }, []);

  const toggleMarkForReview = useCallback((questionId) => {
    setMarkedForReview((prev) => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  }, []);

  return {
    answers,
    markedForReview,
    visitedQuestions,
    currentIndex,
    timeRemaining,
    tabViolations,
    warningModalOpen,
    setWarningModalOpen,
    goToQuestion,
    selectOption,
    clearResponse,
    toggleMarkForReview,
    clearDraft
  };
}
