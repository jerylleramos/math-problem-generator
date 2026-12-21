-- Schema for Neon Postgres. Safe to run more than once.

DO $$ BEGIN
    CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE problem_type AS ENUM ('addition', 'subtraction', 'multiplication', 'division');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS math_problem_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    problem_text TEXT NOT NULL,
    correct_answer NUMERIC NOT NULL,
    difficulty difficulty_level NOT NULL DEFAULT 'medium',
    problem_type problem_type NOT NULL,
    solution_steps TEXT, -- Stored when the user requests a solution
    score INTEGER GENERATED ALWAYS AS (
        CASE difficulty
            WHEN 'easy' THEN 10
            WHEN 'medium' THEN 20
            WHEN 'hard' THEN 30
        END
    ) STORED,
    hints_available INTEGER NOT NULL DEFAULT 3
);

CREATE TABLE IF NOT EXISTS math_problem_submissions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES math_problem_sessions(id) ON DELETE CASCADE,
    user_answer NUMERIC NOT NULL,
    is_correct BOOLEAN NOT NULL,
    feedback_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    points_earned INTEGER
);

CREATE TABLE IF NOT EXISTS math_problem_hints (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES math_problem_sessions(id) ON DELETE CASCADE,
    hint_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    hint_order INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_math_problem_submissions_session_id ON math_problem_submissions(session_id);
CREATE INDEX IF NOT EXISTS idx_math_problem_sessions_created_at ON math_problem_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_math_problem_sessions_difficulty_type ON math_problem_sessions(difficulty, problem_type);
CREATE INDEX IF NOT EXISTS idx_math_problem_hints_session_order ON math_problem_hints(session_id, hint_order);
