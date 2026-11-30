import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../data/questions';
import { formatDuration, pickRandomQuestions } from './questionPicker';

describe('questionPicker', () => {
  it('picks 10 unique questions from the 30-question pool', () => {
    const picked = pickRandomQuestions(QUESTIONS, 10);
    expect(picked).toHaveLength(10);
    const uniqueIds = new Set(picked.map((q) => q.id));
    expect(uniqueIds.size).toBe(10);
  });

  it('formats durations as mm:ss', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(1200)).toBe('20:00');
    expect(formatDuration(3600)).toBe('60:00');
  });
});
