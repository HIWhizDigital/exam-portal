import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { RegistrationScreen } from './components/RegistrationScreen';
import { ExamScreen } from './components/ExamScreen';
import { ResultScreen } from './components/ResultScreen';
import { ConfirmSubmitModal } from './components/ConfirmSubmitModal';
import { ClientQuestion, ExamResult, StudentDetails, SoftwareCategory, ReviewItem, QuestionDefinition } from './types/exam';
import { DEFAULT_QUESTION_BANKS } from './data/questionBanks';

const STORAGE_SESSION_KEY = 'exam_portal_active_session_id';
const STORAGE_CLIENT_SESSIONS_KEY = 'exam_portal_client_sessions';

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

  // Helper to test if backend API is reachable or if we should use client fallback mode
  const fetchApi = async (url: string, options?: RequestInit) => {
    try {
      const res = await fetch(url, options);
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('text/html')) {
        throw new Error('Static hosting fallback triggered');
      }
      return await res.json();
    } catch (err) {
      // Return null to signal fallback needed
      return null;
    }
  };

  // Recover active session on page reload (supports both API and Client Fallback)
  useEffect(() => {
    const savedSessionId = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!savedSessionId) return;

    const recoverSession = async () => {
      try {
        setIsLoading(true);
        // Try backend API first
        const apiData = await fetchApi(`/api/exam/session/${savedSessionId}`);
        if (apiData) {
          if (apiData.submitted && apiData.result) {
            setSessionId(savedSessionId);
            setStudent(apiData.result.student);
            setResult(apiData.result);
            setScreen('RESULT');
            if (apiData.autoSubmittedDueToTimeout) {
              setAutoSubmittedToast(true);
            }
          } else if (!apiData.submitted) {
            setSessionId(savedSessionId);
            setStudent(apiData.student);
            setQuestions(apiData.questions || []);
            setAnswers(apiData.answers || {});
            setRemainingSeconds(apiData.remainingSeconds || 1800);
            setScreen('EXAM');
          }
          return;
        }

        // Fallback to localStorage client sessions
        const clientSessionsStr = localStorage.getItem(STORAGE_CLIENT_SESSIONS_KEY);
        if (clientSessionsStr) {
          const clientSessions = JSON.parse(clientSessionsStr);
          const session = clientSessions[savedSessionId];
          if (session) {
            const now = Date.now();
            if (session.submitted && session.result) {
              setSessionId(savedSessionId);
              setStudent(session.result.student);
              setResult(session.result);
              setScreen('RESULT');
            } else if (now >= session.endTime) {
              // Time expired
              const gradedResult = gradeClientSession(session);
              session.submitted = true;
              session.result = gradedResult;
              clientSessions[savedSessionId] = session;
              localStorage.setItem(STORAGE_CLIENT_SESSIONS_KEY, JSON.stringify(clientSessions));
              setSessionId(savedSessionId);
              setStudent(gradedResult.student);
              setResult(gradedResult);
              setScreen('RESULT');
              setAutoSubmittedToast(true);
            } else {
              const remaining = Math.max(0, Math.round((session.endTime - now) / 1000));
              const softwareQuestions = DEFAULT_QUESTION_BANKS[session.student.software as SoftwareCategory] || [];
              const sanitized: ClientQuestion[] = softwareQuestions.slice(0, 25).map((q: QuestionDefinition, idx: number) => ({
                id: idx + 1,
                question: q.question,
                options: q.options,
                topic: q.topic,
              }));
              setSessionId(savedSessionId);
              setStudent(session.student);
              setQuestions(sanitized);
              setAnswers(session.answers || {});
              setRemainingSeconds(remaining);
              setScreen('EXAM');
            }
          }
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

  // Periodic autosave to backend or localStorage every 15 seconds
  useEffect(() => {
    if (screen !== 'EXAM' || !sessionId) {
      if (syncRef.current) clearInterval(syncRef.current);
      return;
    }

    syncRef.current = setInterval(async () => {
      try {
        const apiData = await fetchApi('/api/exam/save-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, answers }),
        });

        if (apiData) {
          if (apiData.expired) {
            clearInterval(syncRef.current!);
            if (apiData.result) {
              setResult(apiData.result);
              setScreen('RESULT');
              setAutoSubmittedToast(true);
            }
          } else if (apiData.remainingSeconds !== undefined) {
            setRemainingSeconds(apiData.remainingSeconds);
          }
        } else {
          // Client fallback autosave
          const clientSessionsStr = localStorage.getItem(STORAGE_CLIENT_SESSIONS_KEY);
          if (clientSessionsStr) {
            const clientSessions = JSON.parse(clientSessionsStr);
            if (clientSessions[sessionId]) {
              clientSessions[sessionId].answers = answers;
              localStorage.setItem(STORAGE_CLIENT_SESSIONS_KEY, JSON.stringify(clientSessions));
            }
          }
        }
      } catch (e) {
        console.error('Autosave sync err:', e);
      }
    }, 15000);

    return () => {
      if (syncRef.current) clearInterval(syncRef.current);
    };
  }, [screen, sessionId, answers]);

  // Client-side grading helper for static/Netlify hosting fallback
  const gradeClientSession = (session: any): ExamResult => {
    const software = session.student.software as SoftwareCategory;
    const questionsBank = DEFAULT_QUESTION_BANKS[software] || [];
    const totalQuestions = 25;

    let correctAnswers = 0;
    let attemptedQuestions = 0;
    const reviewItems: ReviewItem[] = [];

    questionsBank.slice(0, 25).forEach((q: QuestionDefinition, index: number) => {
      const qNum = index + 1;
      const studentAnswer = session.answers[qNum] || null;
      const isUnanswered = !studentAnswer;
      const isCorrect = studentAnswer === q.correctAnswer;

      if (!isUnanswered) attemptedQuestions++;
      if (isCorrect) correctAnswers++;

      reviewItems.push({
        questionNumber: qNum,
        question: q.question,
        options: q.options,
        studentAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        isUnanswered,
        topic: q.topic,
        explanation: q.explanation,
      });
    });

    const incorrectAnswers = attemptedQuestions - correctAnswers;
    const unansweredQuestions = totalQuestions - attemptedQuestions;
    const obtainedMarks = correctAnswers;
    const percentage = Number(((obtainedMarks / totalQuestions) * 100).toFixed(1));
    const status: 'PASS' | 'FAIL' = obtainedMarks >= 10 ? 'PASS' : 'FAIL';

    const submittedAt = Date.now();
    const timeSpentSec = Math.min(
      session.durationSeconds,
      Math.max(1, Math.round((submittedAt - session.startTime) / 1000))
    );

    const m = Math.floor(timeSpentSec / 60);
    const s = timeSpentSec % 60;
    const timeSpentFormatted = m === 0 ? `${s}s` : `${m}m ${s < 10 ? '0' : ''}${s}s`;

    return {
      sessionId: session.sessionId,
      student: session.student,
      totalQuestions,
      attemptedQuestions,
      correctAnswers,
      incorrectAnswers,
      unansweredQuestions,
      obtainedMarks,
      percentage,
      status,
      examStartTime: new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      examEndTime: new Date(submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      timeSpentFormatted,
      submittedAtTimestamp: submittedAt,
      reviewItems,
    };
  };

  // Start exam handler (tries API first, falls back to client-side session if API is static/missing)
  const handleStartExam = async (details: StudentDetails) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      // Try backend API
      try {
        const res = await fetch('/api/exam/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(details),
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && !contentType.includes('text/html')) {
          const data = await res.json();
          setStudent(data.student);
          setSessionId(data.sessionId);
          setQuestions(data.questions);
          setRemainingSeconds(data.durationSeconds);
          setAnswers({});
          localStorage.setItem(STORAGE_SESSION_KEY, data.sessionId);
          setScreen('EXAM');
          return;
        }
      } catch (apiErr) {
        // Fall through to client fallback
      }

      // Client-side fallback initialization (for Netlify / static hosting)
      const softwareQuestions = DEFAULT_QUESTION_BANKS[details.software] || [];
      const sanitizedQuestions: ClientQuestion[] = softwareQuestions.slice(0, 25).map((q, idx) => ({
        id: idx + 1,
        question: q.question,
        options: q.options,
        topic: q.topic,
      }));

      const now = Date.now();
      const durationSeconds = 30 * 60; // 30 mins
      const newSessionId = `client_exam_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const clientSession = {
        sessionId: newSessionId,
        student: details,
        startTime: now,
        durationSeconds,
        endTime: now + durationSeconds * 1000,
        answers: {},
        submitted: false,
      };

      const clientSessionsStr = localStorage.getItem(STORAGE_CLIENT_SESSIONS_KEY) || '{}';
      const clientSessions = JSON.parse(clientSessionsStr);
      clientSessions[newSessionId] = clientSession;
      localStorage.setItem(STORAGE_CLIENT_SESSIONS_KEY, JSON.stringify(clientSessions));

      setStudent(details);
      setSessionId(newSessionId);
      setQuestions(sanitizedQuestions);
      setRemainingSeconds(durationSeconds);
      setAnswers({});
      localStorage.setItem(STORAGE_SESSION_KEY, newSessionId);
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

      // Save progress asynchronously (API or Client Fallback)
      if (sessionId) {
        fetch('/api/exam/save-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, answers: next }),
        }).then(async (res) => {
          const ct = res.headers.get('content-type') || '';
          if (!res.ok || ct.includes('text/html')) {
            throw new Error('Fallback');
          }
        }).catch(() => {
          // Client fallback save
          const clientSessionsStr = localStorage.getItem(STORAGE_CLIENT_SESSIONS_KEY);
          if (clientSessionsStr) {
            const clientSessions = JSON.parse(clientSessionsStr);
            if (clientSessions[sessionId]) {
              clientSessions[sessionId].answers = next;
              localStorage.setItem(STORAGE_CLIENT_SESSIONS_KEY, JSON.stringify(clientSessions));
            }
          }
        });
      }

      return next;
    });
  };

  // Submit exam handler (User confirmed)
  const handleConfirmSubmit = async () => {
    if (!sessionId) return;
    try {
      setIsSubmitting(true);

      // Try backend API
      try {
        const res = await fetch('/api/exam/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, answers }),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && !ct.includes('text/html')) {
          const data = await res.json();
          setResult(data.result);
          setShowConfirmModal(false);
          setScreen('RESULT');
          return;
        }
      } catch (apiErr) {
        // Fall through to client fallback
      }

      // Client-side fallback submission grading
      const clientSessionsStr = localStorage.getItem(STORAGE_CLIENT_SESSIONS_KEY);
      if (clientSessionsStr) {
        const clientSessions = JSON.parse(clientSessionsStr);
        const session = clientSessions[sessionId];
        if (session) {
          session.answers = { ...session.answers, ...answers };
          session.submitted = true;
          session.submittedAt = Date.now();
          const graded = gradeClientSession(session);
          session.result = graded;
          clientSessions[sessionId] = session;
          localStorage.setItem(STORAGE_CLIENT_SESSIONS_KEY, JSON.stringify(clientSessions));

          setResult(graded);
          setShowConfirmModal(false);
          setScreen('RESULT');
          return;
        }
      }

      throw new Error('Session not found for submission.');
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

      // Try backend API
      try {
        const res = await fetch('/api/exam/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, answers }),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && !ct.includes('text/html')) {
          const data = await res.json();
          if (data.result) {
            setResult(data.result);
            setScreen('RESULT');
            setAutoSubmittedToast(true);
            return;
          }
        }
      } catch (e) {}

      // Client fallback auto-submit
      const clientSessionsStr = localStorage.getItem(STORAGE_CLIENT_SESSIONS_KEY);
      if (clientSessionsStr) {
        const clientSessions = JSON.parse(clientSessionsStr);
        const session = clientSessions[sessionId];
        if (session) {
          session.answers = { ...session.answers, ...answers };
          session.submitted = true;
          session.submittedAt = Date.now();
          const graded = gradeClientSession(session);
          session.result = graded;
          clientSessions[sessionId] = session;
          localStorage.setItem(STORAGE_CLIENT_SESSIONS_KEY, JSON.stringify(clientSessions));

          setResult(graded);
          setScreen('RESULT');
          setAutoSubmittedToast(true);
        }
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
  const unansweredCount = (questions.length || 25) - answeredCount;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white flex flex-col font-sans selection:bg-[#FFD700] selection:text-black">
      {/* Header */}
      <Header
        student={student}
        remainingSeconds={remainingSeconds}
        isExamActive={screen === 'EXAM'}
        answeredCount={answeredCount}
        totalQuestions={questions.length || 25}
        onGoToFrontPage={handleResetExam}
        showBackToFront={screen !== 'REGISTRATION'}
      />

      {/* Auto-submitted Due to Timeout Toast */}
      {autoSubmittedToast && (
        <div className="max-w-5xl mx-auto px-4 mt-6 w-full no-print">
          <div className="p-4 rounded-2xl bg-amber-950/80 border border-amber-400 text-amber-200 text-sm flex items-center justify-between shadow-xl">
            <span>
              <strong>Notice:</strong> Your exam was automatically submitted because the 30-minute duration elapsed. All answered questions have been evaluated.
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
        totalQuestions={questions.length || 25}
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
            <span>Passing Mark: 40% (10/25)</span>
          </div>
          <div>
            Session Secured with Robust Client/Server Evaluation
          </div>
        </div>
      </footer>
    </div>
  );
}
