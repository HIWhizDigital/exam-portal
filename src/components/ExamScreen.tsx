import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { ClientQuestion, StudentDetails } from '../types/exam';

interface ExamScreenProps {
  student: StudentDetails;
  questions: ClientQuestion[];
  answers: Record<number, 'A' | 'B' | 'C' | 'D'>;
  onAnswerChange: (questionNumber: number, selectedOption: 'A' | 'B' | 'C' | 'D' | null) => void;
  onRequestSubmit: () => void;
  remainingSeconds: number;
  onBackToFrontPage?: () => void;
}

export const ExamScreen: React.FC<ExamScreenProps> = ({
  student,
  questions,
  answers,
  onAnswerChange,
  onRequestSubmit,
  remainingSeconds,
  onBackToFrontPage,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [markedForReview, setMarkedForReview] = useState<Set<number>>(new Set());

  const totalQuestions = questions.length || 30;
  const currentQuestion = questions[currentIndex];
  const currentQNum = currentIndex + 1;
  const selectedAnswer = answers[currentQNum] || null;

  // Track progress counts
  const answeredCount = Object.keys(answers).length;
  const progressPercentage = Math.round((answeredCount / totalQuestions) * 100);

  const isLowTime = remainingSeconds <= 300; // <= 5 minutes

  // Toggle mark for review
  const toggleMarkForReview = (qNum: number) => {
    setMarkedForReview((prev) => {
      const next = new Set(prev);
      if (next.has(qNum)) {
        next.delete(qNum);
      } else {
        next.add(qNum);
      }
      return next;
    });
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Keyboard navigation (Arrow keys / 1-4 for options)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if an input is focused
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrevious();
      } else if (['1', 'a', 'A'].includes(e.key)) {
        onAnswerChange(currentQNum, 'A');
      } else if (['2', 'b', 'B'].includes(e.key)) {
        onAnswerChange(currentQNum, 'B');
      } else if (['3', 'c', 'C'].includes(e.key)) {
        onAnswerChange(currentQNum, 'C');
      } else if (['4', 'd', 'D'].includes(e.key)) {
        onAnswerChange(currentQNum, 'D');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, currentQNum, totalQuestions]);

  if (!currentQuestion) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#FFD700] border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-zinc-400">Loading exam questions...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* 5-Minute Warning Banner */}
      {isLowTime && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-950/70 border border-amber-400/80 text-amber-200 flex items-center justify-between shadow-lg animate-pulse">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-extrabold text-sm sm:text-base text-amber-300">
                TIME EXPIRING SOON: Less than 5 minutes remain!
              </span>
              <p className="text-xs text-amber-200/90 mt-0.5">
                Review your unanswered questions and prepare for submission. Exam automatically submits at 00:00.
              </p>
            </div>
          </div>
          <button
            onClick={onRequestSubmit}
            className="hidden sm:inline-flex px-4 py-2 rounded-xl bg-[#FFD700] text-black font-extrabold text-xs tracking-wider cursor-pointer hover:bg-yellow-400"
          >
            SUBMIT NOW
          </button>
        </div>
      )}

      {/* Main Exam Grid: Left Question Card + Right 1-30 Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Active Question Container */}
        <div className="lg:col-span-8 space-y-6">
          {/* Top Progress Bar */}
          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 mb-2">
              <div className="flex items-center space-x-3">
                {onBackToFrontPage && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Are you sure you want to go back to the front page? Your progress is saved.')) {
                        onBackToFrontPage();
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-[#FFD700] border border-zinc-800 transition-colors cursor-pointer font-medium"
                  >
                    ← Back to Front Page
                  </button>
                )}
                <span className="font-semibold text-white">
                  Progress: <strong className="text-[#FFD700]">{answeredCount}</strong> of {totalQuestions} Answered
                </span>
              </div>
              <span className="font-mono text-zinc-300 font-bold">{progressPercentage}% Completed</span>
            </div>
            <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/80">
              <div
                className="h-full bg-[#FFD700] transition-all duration-300 ease-out shadow-[0_0_12px_rgba(255,215,0,0.4)]"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-[#121212] border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
            {/* Header: Question Meta & Bookmark */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-6">
              <div className="flex items-center space-x-3">
                <span className="px-3.5 py-1.5 rounded-xl bg-[#FFD700] text-black font-black text-sm tracking-wide shadow-[0_0_15px_rgba(255,215,0,0.3)]">
                  Question {currentQNum.toString().padStart(2, '0')} of {totalQuestions}
                </span>
                {currentQuestion.topic && (
                  <span className="text-xs text-zinc-400 font-medium hidden sm:inline-block">
                    {currentQuestion.topic}
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => toggleMarkForReview(currentQNum)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    markedForReview.has(currentQNum)
                      ? 'bg-amber-950/80 border-amber-400 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                  }`}
                  title="Flag question to review later"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${markedForReview.has(currentQNum) ? 'fill-current text-amber-400' : ''}`} />
                  <span>{markedForReview.has(currentQNum) ? 'Flagged' : 'Flag for Review'}</span>
                </button>

                {selectedAnswer && (
                  <button
                    type="button"
                    onClick={() => onAnswerChange(currentQNum, null)}
                    className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 transition-colors cursor-pointer"
                    title="Clear selected option"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden sm:inline">Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Question Text */}
            <h2 className="text-lg sm:text-2xl font-bold text-white leading-relaxed mb-8">
              {currentQuestion.question}
            </h2>

            {/* 4 Selectable Options (A, B, C, D) */}
            <div className="space-y-3.5 mb-8">
              {currentQuestion.options.map((option) => {
                const isSelected = selectedAnswer === option.key;

                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onAnswerChange(currentQNum, option.key)}
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl border transition-all flex items-start space-x-4 cursor-pointer group ${
                      isSelected
                        ? 'bg-[#FFD700]/10 border-[#FFD700] text-white ring-1 ring-[#FFD700] shadow-[0_0_20px_rgba(255,215,0,0.15)]'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:bg-zinc-900 hover:border-zinc-700 hover:text-white'
                    }`}
                  >
                    {/* Option Radio Letter Pill */}
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#FFD700] text-black shadow'
                          : 'bg-zinc-800 text-zinc-400 group-hover:bg-zinc-700 group-hover:text-white'
                      }`}
                    >
                      {option.key}
                    </span>

                    {/* Option Text */}
                    <span className="pt-1 text-sm sm:text-base leading-snug flex-1">
                      {option.text}
                    </span>

                    {/* Checkmark when chosen */}
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-[#FFD700] shrink-0 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Navigation Controls: Previous / Next / End Exam */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-300 font-semibold text-sm flex items-center space-x-2 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="flex items-center space-x-3">
                {currentIndex < totalQuestions - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-6 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-sm flex items-center space-x-2 transition-all cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onRequestSubmit}
                    className="px-6 py-2.5 rounded-xl bg-[#FFD700] hover:bg-[#F0C800] text-black font-extrabold text-sm flex items-center space-x-2 shadow-[0_4px_16px_rgba(255,215,0,0.3)] transition-all cursor-pointer"
                  >
                    <span>Final Question · Submit</span>
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Question Navigation Panel (1 to 30) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#121212] border border-zinc-800 rounded-3xl p-6 shadow-2xl">
            {/* Panel Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-5">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Question Navigation</span>
              </h3>
              <span className="text-xs text-zinc-400 font-mono">
                {answeredCount} / {totalQuestions} Done
              </span>
            </div>

            {/* 1 to 30 Grid */}
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2.5 mb-6">
              {Array.from({ length: totalQuestions }, (_, i) => {
                const qNum = i + 1;
                const isCurrent = i === currentIndex;
                const isAnswered = Boolean(answers[qNum]);
                const isFlagged = markedForReview.has(qNum);

                let btnClass = 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700';

                if (isCurrent) {
                  // Current question highlighted in bold Yellow
                  btnClass = 'bg-[#FFD700] text-black font-black border-[#FFD700] shadow-[0_0_15px_rgba(255,215,0,0.4)] scale-105 z-10';
                } else if (isAnswered) {
                  // Answered question visually distinguished with yellow accent & check
                  btnClass = 'bg-[#FFD700]/15 border-[#FFD700]/70 text-[#FFD700] font-bold';
                }

                return (
                  <button
                    key={qNum}
                    type="button"
                    onClick={() => setCurrentIndex(i)}
                    className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center relative transition-all cursor-pointer ${btnClass}`}
                  >
                    <span>{qNum}</span>

                    {/* Flagged Bookmark Badge */}
                    {isFlagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-black" />
                    )}

                    {/* Small answered indicator dot if not current */}
                    {isAnswered && !isCurrent && (
                      <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-[#FFD700]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="pt-4 border-t border-zinc-800/80 grid grid-cols-2 gap-2 text-[11px] text-zinc-400 mb-6">
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded bg-[#FFD700] text-black text-[9px] font-bold flex items-center justify-center">●</span>
                <span>Current</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded bg-[#FFD700]/20 border border-[#FFD700]/80"></span>
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded bg-zinc-900 border border-zinc-800"></span>
                <span>Unanswered ({totalQuestions - answeredCount})</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded bg-amber-500/20 border border-amber-400 relative">
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                </span>
                <span>Flagged ({markedForReview.size})</span>
              </div>
            </div>

            {/* Prominent END EXAM & SUBMIT Button */}
            <button
              type="button"
              onClick={onRequestSubmit}
              className="w-full py-4 px-4 rounded-2xl bg-[#FFD700] hover:bg-[#F0C800] active:scale-[0.99] text-black font-black text-sm tracking-wider uppercase transition-all shadow-[0_4px_20px_rgba(255,215,0,0.25)] hover:shadow-[0_6px_25px_rgba(255,215,0,0.4)] flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>END EXAM & SUBMIT</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
