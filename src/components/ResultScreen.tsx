import React, { useRef } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Printer,
  RotateCcw,
  BookOpen,
  Calendar,
  Clock,
  User,
  GraduationCap,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { ExamResult } from '../types/exam';
import { ReviewAnswersSection } from './ReviewAnswersSection';

interface ResultScreenProps {
  result: ExamResult;
  onResetExam: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  result,
  onResetExam,
}) => {
  const reviewRef = useRef<HTMLDivElement>(null);
  const isPass = result.status === 'PASS';

  const scrollToReview = () => {
    reviewRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      {/* Top Header Badge */}
      <div className="text-center mb-8 no-print">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-semibold text-[#FFD700] mb-3">
          <Award className="w-4 h-4" />
          <span>Official Proctored Assessment Result</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Examination Score Report
        </h1>
        <p className="text-zinc-400 text-sm mt-1">
          Submission successfully verified and evaluated by server-side proctoring engine.
        </p>
      </div>

      {/* Main Result Card */}
      <div className="bg-[#121212] border border-zinc-800 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden print-card">
        {/* Glow Accent */}
        <div
          className={`absolute top-0 right-0 w-80 h-80 rounded-full blur-3xl pointer-events-none ${
            isPass ? 'bg-[#FFD700]/10' : 'bg-red-500/10'
          }`}
        />

        {/* Top Candidate & Status Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-zinc-800/80">
          <div>
            <div className="text-xs uppercase tracking-wider font-bold text-zinc-400 mb-1">
              Software Assessment
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              {result.student.software}
            </h2>
            <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-zinc-400 mt-2">
              <span className="flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Time Taken: <strong className="text-zinc-200">{result.timeSpentFormatted}</strong></span>
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Completed: <strong className="text-zinc-200">{result.examEndTime}</strong></span>
              </span>
            </div>
          </div>

          {/* PASS / FAIL Hero Box */}
          <div
            className={`px-6 py-4 rounded-2xl border flex items-center space-x-4 shadow-xl ${
              isPass
                ? 'bg-[#FFD700]/10 border-[#FFD700] text-[#FFD700]'
                : 'bg-red-950/40 border-red-500 text-red-400'
            }`}
          >
            {isPass ? (
              <CheckCircle2 className="w-12 h-12 stroke-[2.2] text-[#FFD700]" />
            ) : (
              <XCircle className="w-12 h-12 stroke-[2.2] text-red-400" />
            )}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Evaluation Outcome
              </div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight leading-none mt-0.5">
                {result.status}
              </div>
              <div className="text-xs font-semibold mt-1">
                {isPass ? 'Congratulations! Benchmark Met' : 'Minimum 40% Required'}
              </div>
            </div>
          </div>
        </div>

        {/* Student Identification Details Grid */}
        <div className="my-8 bg-zinc-900/60 rounded-2xl p-5 border border-zinc-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium flex items-center space-x-1">
              <User className="w-3 h-3 text-[#FFD700]" />
              <span>Student Name</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white mt-1 truncate">
              {result.student.studentName}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">
              Student ID
            </div>
            <div className="text-sm sm:text-base font-bold text-white mt-1 font-mono">
              {result.student.studentId}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium flex items-center space-x-1">
              <Layers className="w-3 h-3 text-[#FFD700]" />
              <span>Batch Code</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white mt-1">
              {result.student.batchCode}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium flex items-center space-x-1">
              <GraduationCap className="w-3 h-3 text-[#FFD700]" />
              <span>Faculty Name</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white mt-1 truncate">
              {result.student.facultyName}
            </div>
          </div>
        </div>

        {/* Core Score Statistics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Marks */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
            <div className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Obtained Marks
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mt-1">
              <span className="text-[#FFD700]">{result.obtainedMarks}</span>
              <span className="text-zinc-500 text-xl font-normal"> / 30</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">1 Mark per Question</div>
          </div>

          {/* Percentage */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
            <div className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Percentage
            </div>
            <div className={`text-3xl sm:text-4xl font-black mt-1 ${isPass ? 'text-[#FFD700]' : 'text-red-400'}`}>
              {result.percentage}%
            </div>
            <div className="text-xs text-zinc-400 mt-1">Passing standard: 40%</div>
          </div>

          {/* Correct Answers */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
            <div className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Correct Answers
            </div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-400 mt-1">
              {result.correctAnswers}
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              Incorrect: <strong className="text-rose-400">{result.incorrectAnswers}</strong>
            </div>
          </div>

          {/* Attempted vs Unanswered */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 text-center">
            <div className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Attempted Questions
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white mt-1">
              {result.attemptedQuestions}
              <span className="text-zinc-500 text-xl font-normal"> / 30</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              Unanswered: <strong className="text-amber-400">{result.unansweredQuestions}</strong>
            </div>
          </div>
        </div>

        {/* Motivational Feedback Banner */}
        <div
          className={`p-5 rounded-2xl border text-sm mb-8 ${
            isPass
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/30 border-red-500/40 text-rose-200'
          }`}
        >
          <div className="font-bold text-base mb-1 flex items-center space-x-2">
            <span>{isPass ? 'Outstanding Effort!' : 'Keep Going, Never Give Up!'}</span>
          </div>
          <p className="leading-relaxed">
            {isPass
              ? `You achieved ${result.obtainedMarks} out of 30 marks (${result.percentage}%), successfully surpassing the 40% passing benchmark. You have demonstrated solid practical proficiency in ${result.student.software}.`
              : `You scored ${result.obtainedMarks} out of 30 marks (${result.percentage}%). To obtain a PASS certificate, you need at least 12 marks (40%). Please review the detailed question explanations below and consult your instructor.`}
          </p>
        </div>

        {/* Action Buttons (Hidden on Print) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-zinc-800/80 no-print">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={scrollToReview}
              className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-sm transition-all flex items-center space-x-2 cursor-pointer shadow"
            >
              <BookOpen className="w-4 h-4 text-[#FFD700]" />
              <span>Review Answers</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            <button
              onClick={handlePrint}
              className="px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white font-medium text-sm transition-all flex items-center space-x-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#FFD700]" />
              <span>Print Result Card</span>
            </button>
          </div>

          <button
            onClick={onResetExam}
            className="px-6 py-2.5 rounded-xl bg-[#FFD700] hover:bg-[#F0C800] text-black font-extrabold text-sm transition-all shadow-[0_4px_16px_rgba(255,215,0,0.3)] flex items-center space-x-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Back to Front Page</span>
          </button>
        </div>
      </div>

      {/* Review Section */}
      <div ref={reviewRef}>
        <ReviewAnswersSection reviewItems={result.reviewItems} />
      </div>
    </div>
  );
};
