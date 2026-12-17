export type SoftwareCategory = 'Graphic Design Theory' | 'Figma';

export const SOFTWARE_OPTIONS: SoftwareCategory[] = [
  'Graphic Design Theory',
  'Figma',
];

export interface MCQOption {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface QuestionDefinition {
  id: number; // 1 to 25
  question: string;
  options: MCQOption[];
  correctAnswer: 'A' | 'B' | 'C' | 'D'; // Evaluated server-side
  explanation?: string;
  topic?: string;
}

// Client-facing sanitized question during exam (no answer key)
export interface ClientQuestion {
  id: number;
  question: string;
  options: MCQOption[];
  topic?: string;
}

export interface StudentDetails {
  studentName: string;
  studentId: string;
  batchCode: string;
  facultyName: string;
  software: SoftwareCategory;
}

export interface ExamSession {
  sessionId: string;
  student: StudentDetails;
  startTime: number; // epoch ms
  durationSeconds: number; // 30 minutes = 1800 seconds
  endTime: number; // startTime + durationSeconds * 1000
  answers: Record<number, 'A' | 'B' | 'C' | 'D'>;
  submitted: boolean;
  submittedAt?: number;
  result?: ExamResult;
}

export interface ReviewItem {
  questionNumber: number;
  question: string;
  options: MCQOption[];
  studentAnswer: 'A' | 'B' | 'C' | 'D' | null;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  isCorrect: boolean;
  isUnanswered: boolean;
  topic?: string;
  explanation?: string;
}

export interface ExamResult {
  sessionId: string;
  student: StudentDetails;
  totalQuestions: number; // 25
  attemptedQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unansweredQuestions: number;
  obtainedMarks: number; // out of 25
  percentage: number; // e.g. 80.0
  status: 'PASS' | 'FAIL';
  examStartTime: string;
  examEndTime: string;
  timeSpentFormatted: string;
  submittedAtTimestamp: number;
  reviewItems: ReviewItem[];
}
