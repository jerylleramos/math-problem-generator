import { sql } from '@/lib/db';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type ProblemType = 'addition' | 'subtraction' | 'multiplication' | 'division';

export interface MathProblemHint {
  id: string;
  session_id: string;
  hint_text: string;
  hint_order: number;
  created_at: string;
}

export interface MathProblemSession {
  id: string;
  problem_text: string;
  correct_answer: number;
  difficulty: DifficultyLevel;
  problem_type: ProblemType;
  solution_steps?: string;
  hints_available: number;
  score: number;
  created_at: string;
}

export interface MathProblemSubmission {
  id: string;
  session_id: string;
  user_answer: number;
  is_correct: boolean;
  feedback_text: string;
  points_earned?: number;
  created_at: string;
}

export interface CreateMathProblemSession {
  problem_text: string;
  correct_answer: number;
  difficulty: DifficultyLevel;
  problem_type: ProblemType;
  solution_steps?: string;
}

export interface CreateMathProblemSubmission {
  session_id: string;
  user_answer: number;
  is_correct: boolean;
  feedback_text: string;
  points_earned?: number;
}

export interface CreateMathProblemHint {
  session_id: string;
  hint_text: string;
  hint_order: number;
}

export interface UserScore {
  total_score: number;
  problems_attempted: number;
  problems_solved: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// NUMERIC and COUNT come back from Postgres as strings; cast to keep the JSON numeric for the UI.
class MathProblemController {
  async createSession(data: CreateMathProblemSession): Promise<MathProblemSession> {
    const rows = await sql`
      INSERT INTO math_problem_sessions (problem_text, correct_answer, difficulty, problem_type, solution_steps)
      VALUES (${data.problem_text}, ${data.correct_answer}, ${data.difficulty}, ${data.problem_type}, ${data.solution_steps ?? null})
      RETURNING id, created_at, problem_text, correct_answer::float8 AS correct_answer, difficulty, problem_type,
                solution_steps, hints_available, score`;
    return rows[0] as MathProblemSession;
  }

  async getSessionById(id: string): Promise<MathProblemSession | null> {
    if (!UUID_RE.test(id)) return null;
    const rows = await sql`
      SELECT id, created_at, problem_text, correct_answer::float8 AS correct_answer, difficulty, problem_type,
             solution_steps, hints_available, score
      FROM math_problem_sessions WHERE id = ${id}`;
    return (rows[0] as MathProblemSession) ?? null;
  }

  async saveSolution(id: string, solution: string): Promise<void> {
    await sql`UPDATE math_problem_sessions SET solution_steps = ${solution} WHERE id = ${id}`;
  }

  async createSubmission(data: CreateMathProblemSubmission): Promise<MathProblemSubmission> {
    // Correct answers earn the session's score value
    if (data.is_correct) {
      const session = await this.getSessionById(data.session_id);
      data.points_earned = session?.score ?? 0;
    } else {
      data.points_earned = 0;
    }

    const rows = await sql`
      INSERT INTO math_problem_submissions (session_id, user_answer, is_correct, feedback_text, points_earned)
      VALUES (${data.session_id}, ${data.user_answer}, ${data.is_correct}, ${data.feedback_text}, ${data.points_earned})
      RETURNING id, session_id, user_answer::float8 AS user_answer, is_correct, feedback_text, points_earned, created_at`;
    return rows[0] as MathProblemSubmission;
  }

  async createHint(data: CreateMathProblemHint): Promise<MathProblemHint> {
    const rows = await sql`
      INSERT INTO math_problem_hints (session_id, hint_text, hint_order)
      VALUES (${data.session_id}, ${data.hint_text}, ${data.hint_order})
      RETURNING *`;
    return rows[0] as MathProblemHint;
  }

  async getSessionHints(sessionId: string): Promise<MathProblemHint[]> {
    if (!UUID_RE.test(sessionId)) return [];
    const rows = await sql`
      SELECT * FROM math_problem_hints WHERE session_id = ${sessionId} ORDER BY hint_order ASC`;
    return rows as MathProblemHint[];
  }

  async getUserHistory(limit: number = 10): Promise<(MathProblemSession & { submission?: MathProblemSubmission })[]> {
    const safeLimit = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 50) : 10;
    const rows = await sql`
      SELECT s.id, s.created_at, s.problem_text, s.correct_answer::float8 AS correct_answer, s.difficulty,
             s.problem_type, s.solution_steps, s.hints_available, s.score,
             (SELECT row_to_json(sub) FROM (
                SELECT id, session_id, user_answer::float8 AS user_answer, is_correct, feedback_text, points_earned, created_at
                FROM math_problem_submissions WHERE session_id = s.id ORDER BY created_at ASC LIMIT 1
              ) sub) AS submission
      FROM math_problem_sessions s
      ORDER BY s.created_at DESC
      LIMIT ${safeLimit}`;
    return rows as (MathProblemSession & { submission?: MathProblemSubmission })[];
  }

  async getUserScore(): Promise<UserScore> {
    // Computed live; the old materialized view was never refreshed, so the score never changed.
    const rows = await sql`
      SELECT COALESCE(SUM(points_earned), 0)::int AS total_score,
             COUNT(DISTINCT session_id)::int AS problems_attempted,
             COUNT(*) FILTER (WHERE is_correct)::int AS problems_solved
      FROM math_problem_submissions
      WHERE points_earned IS NOT NULL`;
    return rows[0] as UserScore;
  }
}

export const mathProblemController = new MathProblemController();
