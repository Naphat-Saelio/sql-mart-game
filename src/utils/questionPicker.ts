import type { Question, QuestionTopic } from '../types/game';

/**
 * Randomly selects `count` distinct questions from the given pool using Fisher-Yates shuffle.
 */
export function pickRandomQuestions(
  pool: Question[],
  count: number = 10,
  topicFilter?: QuestionTopic | 'ALL'
): Question[] {
  const filtered =
    topicFilter && topicFilter !== 'ALL'
      ? pool.filter((q) => q.topic === topicFilter)
      : pool;

  const copy = [...filtered];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
