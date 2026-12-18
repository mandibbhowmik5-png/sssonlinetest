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
  const autoSubmitTriggeredRef = useRef(false);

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
        setTabViolations(parsed.tabViolations || 0);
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
            onAutoSubmit("timer_expired");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [test, isSubmitted, timeRemaining, onAutoSubmit]);

  // Tab-switch and window visibility detection
  useEffect(() => {
    if (!test || isSubmitted) return;

    const recordViolation = () => {
      const now = Date.now();
      if (now - lastViolationAtRef.current < 1200) return;
      lastViolationAtRef.current = now;

      setTabViolations((prev) => {
        const nextCount = prev + 1;
        const limit = Number(test.tabViolationLimit) || 0;
        if (limit > 0 && nextCount >= limit && !autoSubmitTriggeredRef.current) {
          autoSubmitTriggeredRef.current = true;
          onAutoSubmit("tab_violation", nextCount);
        } else {
          setWarningModalOpen(true);
        }
        return nextCount;
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation();
      }
    };

    const handleWindowBlur = () => {
      recordViolation();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [test, isSubmitted, onAutoSubmit]);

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
