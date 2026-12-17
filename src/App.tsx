import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { RegistrationScreen } from './components/RegistrationScreen';
import { ExamScreen } from './components/ExamScreen';
import { ResultScreen } from './components/ResultScreen';
import { ConfirmSubmitModal } from './components/ConfirmSubmitModal';
import { ClientQuestion, ExamResult, StudentDetails } from './types/exam';

const STORAGE_SESSION_KEY = 'exam_portal_active_session_id';

export default function App() {
  const [screen, setScreen] = useState<'REGISTRATION' | 'EXAM' | 'RESULT'>('REGISTRATION');
  const [student, setStudent] = useState<StudentDetails | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [autoSubmittedToast, setAutoSubmittedToast] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const syncRef = useRef<NodeJS.Timeout | null>(null);

  // Recover active session on page reload
  useEffect(() => {
    const savedSessionId = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!savedSessionId) return;

    const recoverSession = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`/api/exam/session/${savedSessionId}`);
        if (!res.ok) {
          localStorage.removeItem(STORAGE_SESSION_KEY);
          return;
        }

        const data = await res.json();
        if (data.submitted && data.result) {
          setSessionId(savedSessionId);
          setStudent(data.result.student);
          setResult(data.result);
          setScreen('RESULT');
          if (data.autoSubmittedDueToTimeout) {
            setAutoSubmittedToast(true);
          }
        } else if (!data.submitted) {
          setSessionId(savedSessionId);
          setStudent(data.student);
          setQuestions(data.questions || []);
          setAnswers(data.answers || {});
          setRemainingSeconds(data.remainingSeconds || 2400);
          setScreen('EXAM');
        }
      } catch (err) {
        console.error('Session recovery failed:', err);
      } finally {
        setIsLoading(false);
      }
    };

    recoverSession();
  }, []);

  // 1-second countdown timer when in EXAM screen
  useEffect(() => {
    if (screen !== 'EXAM' || remainingSeconds === null) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          // Timer reached 00:00 -> auto submit
          clearInterval(timerRef.current!);
          handleForceAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen, remainingSeconds, sessionId]);

  // Periodic autosave to backend every 15 seconds
  useEffect(() => {
    if (screen !== 'EXAM' || !sessionId) {
      if (syncRef.current) clearInterval(syncRef.current);
      return;
    }

    syncRef.current = setInterval(async () => {
      try {
        const res = await fetch('/api/exam/save-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, answers }),
        });
        const data = await res.json();
        if (data.expired) {
          clearInterval(syncRef.current!);
          if (data.result) {
            setResult(data.result);
            setScreen('RESULT');
            setAutoSubmittedToast(true);
          }
        } else if (data.remainingSeconds !== undefined) {
          // Keep in sync with server clock
          setRemainingSeconds(data.remainingSeconds);
        }
      } catch (e) {
        console.error('Autosave sync err:', e);
      }
    }, 15000);

    return () => {
      if (syncRef.current) clearInterval(syncRef.current);
    };
  }, [screen, sessionId, answers]);

  // Start exam handler
  const handleStartExam = async (details: StudentDetails) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const res = await fetch('/api/exam/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(details),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to start exam session.');
      }

      setStudent(data.student);
      setSessionId(data.sessionId);
      setQuestions(data.questions);
      setRemainingSeconds(data.durationSeconds);
      setAnswers({});
      localStorage.setItem(STORAGE_SESSION_KEY, data.sessionId);
      setScreen('EXAM');
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  // Change answer handler
  const handleAnswerChange = (qNum: number, option: 'A' | 'B' | 'C' | 'D' | null) => {
    setAnswers((prev) => {
      const next = { ...prev };
      if (option === null) {
        delete next[qNum];
      } else {
        next[qNum] = option;
      }

      // Immediately save progress asynchronously
      if (sessionId) {
        fetch('/api/exam/save-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, answers: next }),
        }).catch(console.error);
      }

      return next;
    });
  };

  // Submit exam handler (User confirmed)
  const handleConfirmSubmit = async () => {
    if (!sessionId) return;
    try {
      setIsSubmitting(true);
      const res = await fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, answers }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }

      setResult(data.result);
      setShowConfirmModal(false);
      setScreen('RESULT');
    } catch (err: any) {
      alert(err.message || 'Failed to submit exam. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Force auto-submit when timer hits 00:00
  const handleForceAutoSubmit = async () => {
    if (!sessionId || screen !== 'EXAM') return;
    try {
      setIsSubmitting(true);
      setShowConfirmModal(false);
      const res = await fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, answers }),
      });

      const data = await res.json();
      if (data.result) {
        setResult(data.result);
        setScreen('RESULT');
        setAutoSubmittedToast(true);
      }
    } catch (err) {
      console.error('Auto submit error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start new exam reset
  const handleResetExam = () => {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    setSessionId(null);
    setStudent(null);
    setQuestions([]);
    setAnswers({});
    setRemainingSeconds(null);
    setResult(null);
    setAutoSubmittedToast(false);
    setScreen('REGISTRATION');
  };

  const answeredCount = Object.keys(answers).length;
  const unansweredCount = (questions.length || 30) - answeredCount;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white flex flex-col font-sans selection:bg-[#FFD700] selection:text-black">
      {/* Header */}
      <Header
        student={student}
        remainingSeconds={remainingSeconds}
        isExamActive={screen === 'EXAM'}
        answeredCount={answeredCount}
        totalQuestions={questions.length || 30}
        onGoToFrontPage={handleResetExam}
        showBackToFront={screen !== 'REGISTRATION'}
      />

      {/* Auto-submitted Due to Timeout Toast */}
      {autoSubmittedToast && (
        <div className="max-w-5xl mx-auto px-4 mt-6 w-full no-print">
          <div className="p-4 rounded-2xl bg-amber-950/80 border border-amber-400 text-amber-200 text-sm flex items-center justify-between shadow-xl">
            <span>
              <strong>Notice:</strong> Your exam was automatically submitted because the 40-minute duration elapsed. All answered questions have been evaluated.
            </span>
            <button
              onClick={() => setAutoSubmittedToast(false)}
              className="text-xs font-bold uppercase tracking-wider text-amber-300 hover:text-white ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {screen === 'REGISTRATION' && (
          <RegistrationScreen
            onStartExam={handleStartExam}
            isLoading={isLoading}
            errorMessage={errorMessage}
          />
        )}

        {screen === 'EXAM' && student && (
          <ExamScreen
            student={student}
            questions={questions}
            answers={answers}
            onAnswerChange={handleAnswerChange}
            onRequestSubmit={() => setShowConfirmModal(true)}
            remainingSeconds={remainingSeconds || 0}
            onBackToFrontPage={handleResetExam}
          />
        )}

        {screen === 'RESULT' && result && (
          <ResultScreen
            result={result}
            onResetExam={handleResetExam}
          />
        )}
      </main>

      {/* Confirmation Modal */}
      <ConfirmSubmitModal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleConfirmSubmit}
        isSubmitting={isSubmitting}
        totalQuestions={questions.length || 30}
        answeredCount={answeredCount}
        unansweredCount={unansweredCount}
        remainingSeconds={remainingSeconds}
      />

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-[#0B0B0B] py-6 px-4 text-center text-xs text-zinc-500 no-print">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#FFD700]" />
            <span className="text-zinc-400 font-medium">MCQs Online Examination Portal</span>
            <span>·</span>
            <span>Passing Mark: 40% (12/30)</span>
          </div>
          <div>
            Session Secured with Server-Side Evaluation & Time Synchronization
          </div>
        </div>
      </footer>
    </div>
  );
}
