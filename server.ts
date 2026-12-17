import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { DEFAULT_QUESTION_BANKS } from './src/data/questionBanks.js';
import {
  ClientQuestion,
  ExamResult,
  ExamSession,
  QuestionDefinition,
  ReviewItem,
  SoftwareCategory,
  StudentDetails,
} from './src/types/exam.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory runtime state for question banks (customizable by faculty/admin)
let activeQuestionBanks: Record<SoftwareCategory, QuestionDefinition[]> = JSON.parse(
  JSON.stringify(DEFAULT_QUESTION_BANKS)
);

// In-memory store for exam sessions
const activeSessions: Map<string, ExamSession> = new Map();

// Helper to format duration
function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s < 10 ? '0' : ''}${s}s`;
}

// Function to evaluate answers securely on server
function gradeSession(session: ExamSession): ExamResult {
  const software = session.student.software;
  const questions = activeQuestionBanks[software] || [];
  const totalQuestions = 25; // 25 questions test
  
  let correctAnswers = 0;
  let attemptedQuestions = 0;
  const reviewItems: ReviewItem[] = [];

  questions.slice(0, 25).forEach((q, index) => {
    const qNum = index + 1;
    const studentAnswer = session.answers[qNum] || null;
    const isUnanswered = !studentAnswer;
    const isCorrect = studentAnswer === q.correctAnswer;

    if (!isUnanswered) {
      attemptedQuestions++;
    }
    if (isCorrect) {
      correctAnswers++;
    }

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
  const obtainedMarks = correctAnswers; // 1 mark each
  const percentage = Number(((obtainedMarks / totalQuestions) * 100).toFixed(1));
  const status: 'PASS' | 'FAIL' = obtainedMarks >= 10 ? 'PASS' : 'FAIL'; // 40% of 25 = 10

  const submittedAt = session.submittedAt || Date.now();
  const timeSpentSec = Math.min(
    session.durationSeconds,
    Math.max(1, Math.round((submittedAt - session.startTime) / 1000))
  );

  const result: ExamResult = {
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
    timeSpentFormatted: formatDuration(timeSpentSec),
    submittedAtTimestamp: submittedAt,
    reviewItems,
  };

  return result;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  // ==========================================
  // API ROUTES
  // ==========================================

  // Health check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', serverTime: Date.now() });
  });

  // Start new exam session
  app.post('/api/exam/start', (req: Request, res: Response) => {
    try {
      const { studentName, studentId, batchCode, facultyName, software } = req.body;

      if (!studentName?.trim() || !studentId?.trim() || !batchCode?.trim() || !facultyName?.trim() || !software?.trim()) {
        res.status(400).json({ error: 'All fields (Student Name, Student ID, Batch Code, Faculty Name, Software) are required.' });
        return;
      }

      const validCategories: SoftwareCategory[] = [
        'Graphic Design Theory',
        'Figma',
      ];

      if (!validCategories.includes(software as SoftwareCategory)) {
        res.status(400).json({ error: `Invalid software category selected: ${software}` });
        return;
      }

      const student: StudentDetails = {
        studentName: studentName.trim(),
        studentId: studentId.trim(),
        batchCode: batchCode.trim(),
        facultyName: facultyName.trim(),
        software: software as SoftwareCategory,
      };

      const now = Date.now();
      const durationSeconds = 30 * 60; // 30 minutes = 1800 seconds
      const sessionId = `exam_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const newSession: ExamSession = {
        sessionId,
        student,
        startTime: now,
        durationSeconds,
        endTime: now + durationSeconds * 1000,
        answers: {},
        submitted: false,
      };

      activeSessions.set(sessionId, newSession);

      // Return sanitized questions without answers or explanations
      const softwareQuestions = activeQuestionBanks[student.software] || [];
      const sanitizedQuestions: ClientQuestion[] = softwareQuestions.slice(0, 25).map((q, idx) => ({
        id: idx + 1,
        question: q.question,
        options: q.options,
        topic: q.topic,
      }));

      res.json({
        sessionId,
        student,
        startTime: now,
        durationSeconds,
        endTime: newSession.endTime,
        serverTime: now,
        totalQuestions: sanitizedQuestions.length,
        questions: sanitizedQuestions,
      });
    } catch (err: any) {
      console.error('Error starting exam:', err);
      res.status(500).json({ error: 'Failed to initialize exam session.' });
    }
  });

  // Get session status / recovery on refresh
  app.get('/api/exam/session/:sessionId', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const session = activeSessions.get(sessionId);

      if (!session) {
        res.status(404).json({ error: 'Exam session not found or expired.' });
        return;
      }

      const now = Date.now();

      // If already submitted, return the final result
      if (session.submitted && session.result) {
        res.json({
          sessionId,
          submitted: true,
          result: session.result,
        });
        return;
      }

      // Check if time expired according to server clock (cannot cheat via client clock)
      if (now >= session.endTime && !session.submitted) {
        session.submitted = true;
        session.submittedAt = session.endTime;
        session.result = gradeSession(session);
        res.json({
          sessionId,
          submitted: true,
          autoSubmittedDueToTimeout: true,
          result: session.result,
        });
        return;
      }

      const remainingSeconds = Math.max(0, Math.round((session.endTime - now) / 1000));
      const softwareQuestions = activeQuestionBanks[session.student.software] || [];
      const sanitizedQuestions: ClientQuestion[] = softwareQuestions.slice(0, 25).map((q, idx) => ({
        id: idx + 1,
        question: q.question,
        options: q.options,
        topic: q.topic,
      }));

      res.json({
        sessionId,
        student: session.student,
        submitted: false,
        startTime: session.startTime,
        endTime: session.endTime,
        serverTime: now,
        remainingSeconds,
        durationSeconds: session.durationSeconds,
        answers: session.answers,
        questions: sanitizedQuestions,
      });
    } catch (err: any) {
      console.error('Error fetching session:', err);
      res.status(500).json({ error: 'Failed to retrieve exam session.' });
    }
  });

  // Save intermediate student answers (autosave / persist answers)
  app.post('/api/exam/save-progress', (req: Request, res: Response) => {
    try {
      const { sessionId, answers } = req.body;
      const session = activeSessions.get(sessionId);

      if (!session) {
        res.status(404).json({ error: 'Session not found.' });
        return;
      }

      if (session.submitted) {
        res.status(400).json({ error: 'Cannot save answers on an already submitted exam.' });
        return;
      }

      const now = Date.now();
      if (now >= session.endTime) {
        // Auto submit if expired
        session.submitted = true;
        session.submittedAt = session.endTime;
        session.result = gradeSession(session);
        res.json({
          success: false,
          expired: true,
          message: 'Exam time has expired.',
          result: session.result,
        });
        return;
      }

      if (answers && typeof answers === 'object') {
        session.answers = { ...session.answers, ...answers };
      }

      const remainingSeconds = Math.max(0, Math.round((session.endTime - now) / 1000));
      res.json({
        success: true,
        remainingSeconds,
        serverTime: now,
      });
    } catch (err: any) {
      console.error('Error saving progress:', err);
      res.status(500).json({ error: 'Failed to save progress.' });
    }
  });

  // Submit exam and get evaluated results with review
  app.post('/api/exam/submit', (req: Request, res: Response) => {
    try {
      const { sessionId, answers } = req.body;
      const session = activeSessions.get(sessionId);

      if (!session) {
        res.status(404).json({ error: 'Session not found.' });
        return;
      }

      // If already submitted, prevent duplicate submissions and return existing result
      if (session.submitted && session.result) {
        res.json({
          alreadySubmitted: true,
          result: session.result,
        });
        return;
      }

      // Update final answers if provided
      if (answers && typeof answers === 'object') {
        session.answers = { ...session.answers, ...answers };
      }

      session.submitted = true;
      session.submittedAt = Date.now();
      session.result = gradeSession(session);

      res.json({
        success: true,
        result: session.result,
      });
    } catch (err: any) {
      console.error('Error submitting exam:', err);
      res.status(500).json({ error: 'Failed to process exam submission.' });
    }
  });

  // Get result for a completed session
  app.get('/api/exam/result/:sessionId', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const session = activeSessions.get(sessionId);

      if (!session || !session.submitted || !session.result) {
        res.status(404).json({ error: 'Result not found or exam not yet submitted.' });
        return;
      }

      res.json(session.result);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to load result.' });
    }
  });

  // ADMIN / FACULTY APIs for reviewing and customizing question banks
  app.get('/api/admin/questions', (req: Request, res: Response) => {
    res.json({
      categories: Object.keys(activeQuestionBanks),
      questionBanks: activeQuestionBanks,
    });
  });

  app.post('/api/admin/questions/update', (req: Request, res: Response) => {
    try {
      const { software, questions } = req.body;
      if (!software || !Array.isArray(questions)) {
        res.status(400).json({ error: 'Invalid software category or questions format.' });
        return;
      }

      if (questions.length !== 25) {
        res.status(400).json({ error: `Question bank must contain exactly 25 questions (received ${questions.length}).` });
        return;
      }

      // Validate questions structure
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q.question || !Array.isArray(q.options) || q.options.length !== 4 || !['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
          res.status(400).json({ error: `Question #${i + 1} has invalid options or missing correct answer (must be A, B, C, or D).` });
          return;
        }
      }

      activeQuestionBanks[software as SoftwareCategory] = questions;
      res.json({ success: true, message: `Successfully updated 25 questions for ${software}.` });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to update questions.' });
    }
  });

  app.post('/api/admin/questions/reset', (req: Request, res: Response) => {
    activeQuestionBanks = JSON.parse(JSON.stringify(DEFAULT_QUESTION_BANKS));
    res.json({ success: true, message: 'Question banks reset to default 25 Graphic Design Theory questions.' });
  });

  // ==========================================
  // VITE OR STATIC ASSETS
  // ==========================================
  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (isProduction && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Exam Portal] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Exam Portal] Server failed to start:', err);
  process.exit(1);
});
