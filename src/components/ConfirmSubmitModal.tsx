import React from 'react';
import { AlertTriangle, CheckCircle, X, ShieldAlert } from 'lucide-react';

interface ConfirmSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  remainingSeconds: number | null;
}

export const ConfirmSubmitModal: React.FC<ConfirmSubmitModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  totalQuestions,
  answeredCount,
  unansweredCount,
  remainingSeconds,
}) => {
  if (!isOpen) return null;

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#121212] border border-zinc-700 max-w-lg w-full rounded-2xl shadow-2xl p-6 sm:p-7 relative overflow-hidden">
        {/* Subtle Accent Glow */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-[#FFD700]/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              unansweredCount > 0 ? 'bg-amber-950/80 text-amber-400 border border-amber-500/40' : 'bg-[#FFD700]/20 text-[#FFD700] border border-[#FFD700]/40'
            }`}>
              {unansweredCount > 0 ? (
                <AlertTriangle className="w-6 h-6 stroke-[2.2]" />
              ) : (
                <ShieldAlert className="w-6 h-6 stroke-[2.2]" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">
                Submit & Finalize Exam?
              </h3>
              <p className="text-xs text-zinc-400">
                Action is permanent and locks your answers.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unanswered Warning Notice */}
        {unansweredCount > 0 ? (
          <div className="mb-5 p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs sm:text-sm">
            <div className="flex items-center space-x-2 font-bold text-amber-400 mb-1">
              <AlertTriangle className="w-4 h-4" />
              <span>Warning: Incomplete Exam</span>
            </div>
            <p>
              You still have <strong className="text-white underline">{unansweredCount} unanswered questions</strong> out of {totalQuestions}. 
              Any unanswered questions will receive 0 marks.
            </p>
          </div>
        ) : (
          <div className="mb-5 p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm">
            <div className="flex items-center space-x-2 font-bold text-emerald-400 mb-1">
              <CheckCircle className="w-4 h-4" />
              <span>All 30 Questions Answered!</span>
            </div>
            <p>Great job! You have answered all 30 multiple-choice questions.</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 mb-6 bg-zinc-900/80 p-4 rounded-xl border border-zinc-800 text-center">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">Answered</div>
            <div className="text-xl font-extrabold text-[#FFD700] mt-0.5">{answeredCount}</div>
          </div>
          <div className="border-x border-zinc-800">
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">Unanswered</div>
            <div className={`text-xl font-extrabold mt-0.5 ${unansweredCount > 0 ? 'text-amber-400' : 'text-zinc-400'}`}>
              {unansweredCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">Time Left</div>
            <div className="text-xl font-extrabold text-white mt-0.5 font-mono">
              {remainingSeconds !== null ? formatTimer(remainingSeconds) : '--:--'}
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
          Once confirmed, your submission is encrypted and securely evaluated on the server. You cannot return or edit your answers afterwards.
        </p>

        {/* Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-sm transition-colors cursor-pointer"
          >
            Return to Questions
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#FFD700] hover:bg-[#F0C800] text-black font-extrabold text-sm transition-all shadow-[0_4px_16px_rgba(255,215,0,0.3)] flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>Evaluating...</span>
              </>
            ) : (
              <span>Yes, Finalize & Submit</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
