import React, { useState } from 'react';
import {
  User,
  Hash,
  Layers,
  GraduationCap,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { SOFTWARE_OPTIONS, SoftwareCategory, StudentDetails } from '../types/exam';

interface RegistrationScreenProps {
  onStartExam: (details: StudentDetails) => Promise<void>;
  isLoading: boolean;
  errorMessage: string | null;
}

export const RegistrationScreen: React.FC<RegistrationScreenProps> = ({
  onStartExam,
  isLoading,
  errorMessage,
}) => {
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [facultyName, setFacultyName] = useState('');
  const [software, setSoftware] = useState<SoftwareCategory>('Graphic Design Theory');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!studentName.trim()) {
      newErrors.studentName = 'Student Name is required';
    } else if (studentName.trim().length < 2) {
      newErrors.studentName = 'Name must be at least 2 characters';
    }

    if (!studentId.trim()) {
      newErrors.studentId = 'Student ID / Roll Number is required';
    }

    if (!batchCode.trim()) {
      newErrors.batchCode = 'Batch Code is required (e.g., GFX-2026-A)';
    }

    if (!facultyName.trim()) {
      newErrors.facultyName = 'Faculty Name is required';
    }

    if (!software) {
      newErrors.software = 'Please select an exam category';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onStartExam({
      studentName: studentName.trim(),
      studentId: studentId.trim(),
      batchCode: batchCode.trim(),
      facultyName: facultyName.trim(),
      software,
    });
  };

  const handleQuickPreset = (selectedSoftware: SoftwareCategory) => {
    setStudentName('Alex Morgan');
    setStudentId('STU-8842');
    setBatchCode('BATCH-GDT-2026');
    setFacultyName('Prof. David Miller');
    setSoftware(selectedSoftware);
    setErrors({});
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      {/* Top Hero Banner */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-semibold text-[#FFD700] mb-4 shadow-inner">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Professional Assessment & Certification Portal</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          Online Examination Portal
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto">
          Please register your verified student credentials below to unlock your proctored 25-MCQ examination session.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Registration Form Card */}
        <div className="lg:col-span-7 bg-[#121212] border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Subtle Yellow Ambient Accent */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#FFD700]/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                <span>Student Candidate Registration</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                All fields are mandatory. Details will be bound to your certificate and score report.
              </p>
            </div>
            <div className="px-2.5 py-1 rounded bg-[#FFD700]/10 border border-[#FFD700]/30 text-[#FFD700] text-xs font-bold uppercase tracking-wider">
              Step 1 of 3
            </div>
          </div>

          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-500/50 text-red-300 text-sm flex items-start space-x-3">
              <span className="font-bold">Error:</span>
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Field 1: Student Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                1. Student Full Name <span className="text-[#FFD700]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <User className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    if (errors.studentName) setErrors({ ...errors, studentName: '' });
                  }}
                  placeholder="e.g. Sarah Jenkins"
                  className={`w-full pl-11 pr-4 py-3 bg-zinc-900 border rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-transparent transition-all ${
                    errors.studentName ? 'border-red-500 ring-1 ring-red-500' : 'border-zinc-800'
                  }`}
                />
              </div>
              {errors.studentName && (
                <p className="text-xs text-red-400 mt-1.5">{errors.studentName}</p>
              )}
            </div>

            {/* Field 2: Student ID */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                2. Student ID / Roll Number <span className="text-[#FFD700]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Hash className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(e.target.value);
                    if (errors.studentId) setErrors({ ...errors, studentId: '' });
                  }}
                  placeholder="e.g. STU-2026-904"
                  className={`w-full pl-11 pr-4 py-3 bg-zinc-900 border rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-transparent transition-all ${
                    errors.studentId ? 'border-red-500 ring-1 ring-red-500' : 'border-zinc-800'
                  }`}
                />
              </div>
              {errors.studentId && (
                <p className="text-xs text-red-400 mt-1.5">{errors.studentId}</p>
              )}
            </div>

            {/* Field 3: Batch Code */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                3. Batch Code <span className="text-[#FFD700]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Layers className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={batchCode}
                  onChange={(e) => {
                    setBatchCode(e.target.value);
                    if (errors.batchCode) setErrors({ ...errors, batchCode: '' });
                  }}
                  placeholder="e.g. BATCH-GDT-04"
                  className={`w-full pl-11 pr-4 py-3 bg-zinc-900 border rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-transparent transition-all ${
                    errors.batchCode ? 'border-red-500 ring-1 ring-red-500' : 'border-zinc-800'
                  }`}
                />
              </div>
              {errors.batchCode && (
                <p className="text-xs text-red-400 mt-1.5">{errors.batchCode}</p>
              )}
            </div>

            {/* Field 4: Faculty Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                4. Faculty Name / Instructor <span className="text-[#FFD700]">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={facultyName}
                  onChange={(e) => {
                    setFacultyName(e.target.value);
                    if (errors.facultyName) setErrors({ ...errors, facultyName: '' });
                  }}
                  placeholder="e.g. Prof. Alan Turing"
                  className={`w-full pl-11 pr-4 py-3 bg-zinc-900 border rounded-xl text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-transparent transition-all ${
                    errors.facultyName ? 'border-red-500 ring-1 ring-red-500' : 'border-zinc-800'
                  }`}
                />
              </div>
              {errors.facultyName && (
                <p className="text-xs text-red-400 mt-1.5">{errors.facultyName}</p>
              )}
            </div>

            {/* Field 5: Select Software / Exam */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                5. Select Exam Category <span className="text-[#FFD700]">*</span>
              </label>
              <div className="relative">
                <select
                  value={software}
                  onChange={(e) => setSoftware(e.target.value as SoftwareCategory)}
                  className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-transparent transition-all appearance-none cursor-pointer font-medium"
                >
                  {SOFTWARE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-zinc-900 text-white py-2">
                      {opt} (25 Questions · 30 Minutes)
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-zinc-400">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1.5">
                Loads strictly the 25 questions for this assessment category.
              </p>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 px-6 rounded-xl bg-[#FFD700] hover:bg-[#F0C800] active:scale-[0.99] text-black font-extrabold text-base tracking-wide transition-all shadow-[0_4px_20px_rgba(255,215,0,0.3)] hover:shadow-[0_6px_25px_rgba(255,215,0,0.45)] flex items-center justify-center space-x-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>INITIALIZING SECURE EXAM SESSION...</span>
                  </>
                ) : (
                  <>
                    <span>SUBMIT DETAILS & START EXAM</span>
                    <ArrowRight className="w-5 h-5 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Demo Pre-fill Pills */}
          <div className="mt-6 pt-5 border-t border-zinc-800/80">
            <span className="text-xs text-zinc-400 font-medium mr-2">Quick Pre-fill:</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {SOFTWARE_OPTIONS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleQuickPreset(cat)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-[#FFD700] border border-zinc-800 transition-colors cursor-pointer"
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Information & Instructions Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Rules Card */}
          <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white flex items-center space-x-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-[#FFD700]" />
              <span>Examination Rules & Criteria</span>
            </h3>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-start space-x-3">
                <Clock className="w-5 h-5 text-[#FFD700] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">30 Minutes Duration:</span>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    Strict timer starts the second you submit details. Automatic submission occurs at 00:00.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <FileText className="w-5 h-5 text-[#FFD700] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">25 Multiple-Choice Questions:</span>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    1 mark each (Total: 25 marks). No negative marking for wrong answers.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <CheckCircle2 className="w-5 h-5 text-[#FFD700] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Passing Benchmark: 40% (10/25 Marks):</span>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    Scoring 10 or more awards a PASS status. Below 10 results in a FAIL.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <HelpCircle className="w-5 h-5 text-[#FFD700] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Secure Server-Side Grading:</span>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    Answers and explanations are held securely on the server and revealed only during post-submission review.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Software Syllabus Summary */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 text-xs text-zinc-400 space-y-2">
            <div className="font-semibold text-zinc-200 uppercase tracking-wider text-[11px]">
              Course Syllabus:
            </div>
            <ul className="space-y-1.5 list-disc list-inside">
              <li><strong className="text-zinc-200">Graphic Design Theory:</strong> Visual communication, elements, C.R.A.P., typography, color theory, grids, visual hierarchy, branding, print resolution, and Gestalt principles.</li>
              <li><strong className="text-zinc-200">Figma:</strong> UI/UX basics, frames, text tool, components, auto layout, prototyping, layers, grids, wireframing, color styles, responsive design, variants, UX research, and design systems.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
