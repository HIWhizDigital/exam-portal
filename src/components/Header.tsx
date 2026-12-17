import React from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { StudentDetails } from '../types/exam';

interface HeaderProps {
  student: StudentDetails | null;
  remainingSeconds: number | null;
  isExamActive: boolean;
  answeredCount?: number;
  totalQuestions?: number;
  onGoToFrontPage?: () => void;
  showBackToFront?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  student,
  remainingSeconds,
  isExamActive,
  answeredCount = 0,
  totalQuestions = 30,
  onGoToFrontPage,
  showBackToFront = false,
}) => {
  // Format seconds into MM:SS
  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 300; // 5 minutes or less
  const isCriticalTime = remainingSeconds !== null && remainingSeconds <= 60; // 1 minute or less

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand / Title - Clean EXAM PORTAL only, no logo, no subtitle, no proctor tag */}
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={onGoToFrontPage}
            className="text-left font-black tracking-tight text-white text-xl sm:text-2xl hover:opacity-90 transition-opacity cursor-pointer"
            title="Go to Front Page"
          >
            EXAM <span className="text-[#FFD700]">PORTAL</span>
          </button>

          {/* Back to Front Page button when in Exam or Result */}
          {showBackToFront && onGoToFrontPage && (
            <button
              type="button"
              onClick={onGoToFrontPage}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <span>← Back to Front Page</span>
            </button>
          )}
        </div>

        {/* Center: Live Timer if Exam is Active */}
        {isExamActive && remainingSeconds !== null && (
          <div className="flex items-center space-x-3 sm:space-x-5">
            {/* Answered Counter Pill */}
            <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs">
              <span className="text-zinc-400">Answered:</span>
              <span className="font-bold text-[#FFD700]">
                {answeredCount} / {totalQuestions}
              </span>
            </div>

            {/* Countdown Display */}
            <div
              className={`flex items-center space-x-2.5 px-4 py-2 rounded-xl transition-all ${
                isCriticalTime
                  ? 'bg-red-950/80 border border-red-500 text-red-400 animate-pulse'
                  : isLowTime
                  ? 'bg-amber-950/60 border border-amber-400 text-amber-300'
                  : 'bg-zinc-900/90 border border-zinc-800 text-white'
              }`}
            >
              {isLowTime ? (
                <AlertTriangle className={`w-5 h-5 ${isCriticalTime ? 'text-red-400' : 'text-amber-400'}`} />
              ) : (
                <Clock className="w-5 h-5 text-[#FFD700]" />
              )}
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium">
                  {isLowTime ? 'Time Warning' : 'Time Remaining'}
                </span>
                <span className="font-mono text-xl sm:text-2xl font-bold tracking-wider leading-none">
                  {formatTimer(remainingSeconds)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Right: Student Metadata */}
        <div className="flex items-center space-x-3">
          {student && (
            <div className="text-right">
              <div className="text-sm font-semibold text-white leading-tight">
                {student.studentName}
              </div>
              <div className="text-xs text-zinc-400">
                {student.studentId} <span className="text-zinc-600">·</span>{' '}
                <span className="text-[#FFD700] font-medium">{student.software}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
