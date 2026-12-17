import React, { useState } from 'react';
import { Check, X, HelpCircle, Filter, BookOpen } from 'lucide-react';
import { ReviewItem } from '../types/exam';

interface ReviewAnswersSectionProps {
  reviewItems: ReviewItem[];
}

export const ReviewAnswersSection: React.FC<ReviewAnswersSectionProps> = ({
  reviewItems,
}) => {
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');

  const correctCount = reviewItems.filter((i) => i.isCorrect).length;
  const incorrectCount = reviewItems.filter((i) => !i.isCorrect && !i.isUnanswered).length;
  const unansweredCount = reviewItems.filter((i) => i.isUnanswered).length;

  const filteredItems = reviewItems.filter((item) => {
    if (filter === 'correct') return item.isCorrect;
    if (filter === 'incorrect') return !item.isCorrect && !item.isUnanswered;
    if (filter === 'unanswered') return item.isUnanswered;
    return true;
  });

  return (
    <div className="mt-12 bg-[#121212] border border-zinc-800 rounded-2xl p-6 sm:p-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6 mb-6">
        <div>
          <div className="flex items-center space-x-2 text-[#FFD700] text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Submission Review</span>
          </div>
          <h3 className="text-2xl font-extrabold text-white">
            Performance Breakdown by Question
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Review your answered questions and individual outcomes below.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center p-1 bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              filter === 'all'
                ? 'bg-[#FFD700] text-black shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            All (30)
          </button>
          <button
            onClick={() => setFilter('correct')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              filter === 'correct'
                ? 'bg-emerald-500 text-white shadow'
                : 'text-zinc-400 hover:text-emerald-400'
            }`}
          >
            Correct ({correctCount})
          </button>
          <button
            onClick={() => setFilter('incorrect')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              filter === 'incorrect'
                ? 'bg-rose-500 text-white shadow'
                : 'text-zinc-400 hover:text-rose-400'
            }`}
          >
            Incorrect ({incorrectCount})
          </button>
          <button
            onClick={() => setFilter('unanswered')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              filter === 'unanswered'
                ? 'bg-amber-500 text-white shadow'
                : 'text-zinc-400 hover:text-amber-400'
            }`}
          >
            Unanswered ({unansweredCount})
          </button>
        </div>
      </div>

      {/* Review Questions List */}
      <div className="space-y-6">
        {filteredItems.map((item) => {
          let statusBadgeClass = '';
          let statusLabel = '';
          let StatusIcon = HelpCircle;

          if (item.isCorrect) {
            statusBadgeClass = 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40';
            statusLabel = 'CORRECT (+1 Mark)';
            StatusIcon = Check;
          } else if (item.isUnanswered) {
            statusBadgeClass = 'bg-amber-950/80 text-amber-400 border-amber-500/40';
            statusLabel = 'UNANSWERED (0 Marks)';
            StatusIcon = HelpCircle;
          } else {
            statusBadgeClass = 'bg-rose-950/80 text-rose-400 border-rose-500/40';
            statusLabel = 'INCORRECT (0 Marks)';
            StatusIcon = X;
          }

          return (
            <div
              key={item.questionNumber}
              className="p-5 sm:p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 transition-all hover:border-zinc-700"
            >
              {/* Question Meta Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-1 rounded-lg bg-black border border-zinc-700 text-[#FFD700] text-xs font-mono font-bold">
                    Q{item.questionNumber.toString().padStart(2, '0')}
                  </span>
                  {item.topic && (
                    <span className="text-xs text-zinc-400 font-medium">
                      Topic: {item.topic}
                    </span>
                  )}
                </div>

                <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg border text-xs font-bold ${statusBadgeClass}`}>
                  <StatusIcon className="w-3.5 h-3.5" />
                  <span>{statusLabel}</span>
                </div>
              </div>

              {/* Question Text */}
              <h4 className="text-base sm:text-lg font-semibold text-white mb-4 leading-relaxed">
                {item.question}
              </h4>

              {/* Options Breakdown */}
              <div className="grid grid-cols-1 gap-2.5 mb-4">
                {item.options.map((opt) => {
                  const isThisSelectedByStudent = opt.key === item.studentAnswer;

                  let optionStyle = 'bg-black/40 border-zinc-800 text-zinc-300';
                  let statusTag = null;

                  if (isThisSelectedByStudent) {
                    optionStyle = item.isCorrect
                      ? 'bg-emerald-950/30 border-emerald-600/70 text-emerald-200'
                      : 'bg-rose-950/30 border-rose-600/70 text-rose-200';
                    statusTag = (
                      <span className={`text-[11px] font-bold flex items-center space-x-1 shrink-0 ${
                        item.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {item.isCorrect ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                        <span>YOUR SELECTION</span>
                      </span>
                    );
                  }

                  return (
                    <div
                      key={opt.key}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-sm transition-all ${optionStyle}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                            isThisSelectedByStudent
                              ? item.isCorrect
                                ? 'bg-emerald-500 text-black'
                                : 'bg-rose-500 text-white'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="leading-snug">{opt.text}</span>
                      </div>
                      {statusTag}
                    </div>
                  );
                })}
              </div>

              {/* Explanation Note */}
              {item.explanation && (
                <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80 text-xs text-zinc-400 flex items-start space-x-2.5">
                  <span className="font-bold text-[#FFD700] uppercase tracking-wider shrink-0 mt-0.5">
                    Concept Note:
                  </span>
                  <span className="leading-relaxed text-zinc-300">{item.explanation}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
