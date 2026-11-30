import type { PracticePhaseFilter, Question } from '../types/game';

function shuffleCopy<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Randomly selects `count` distinct questions from the given pool.
 */
export function pickRandomQuestions(pool: Question[], count: number = 10): Question[] {
  return shuffleCopy(pool).slice(0, Math.min(count, pool.length));
}

/**
 * Stratified sampling for Test Mode:
 * Phase 1 = 5 questions, Phase 2 = 4 questions, Phase 3 = 1 question (10 total, ordered Phase 1 -> 2 -> 3).
 */
export function pickTestQuestionsStratified(pool: Question[]): Question[] {
  const phase1 = shuffleCopy(pool.filter((q) => q.phase === 1)).slice(0, 5);
  const phase2 = shuffleCopy(pool.filter((q) => q.phase === 2)).slice(0, 4);
  const phase3 = shuffleCopy(pool.filter((q) => q.phase === 3)).slice(0, 1);
  return [...phase1, ...phase2, ...phase3];
}

/**
 * Picks questions for Practice Mode: either 10 random across all phases or all questions in a chosen phase.
 */
export function pickPracticeQuestions(
  pool: Question[],
  phaseFilter: PracticePhaseFilter = 'ALL'
): Question[] {
  if (phaseFilter === 'ALL') {
    return pickRandomQuestions(pool, 10);
  }
  return shuffleCopy(pool.filter((q) => q.phase === phaseFilter));
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
