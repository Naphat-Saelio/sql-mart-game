import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../data/questions';
import {
  formatDuration,
  pickPracticeQuestions,
  pickTestQuestionsStratified,
} from './questionPicker';

describe('questionPicker', () => {
  it('picks 10 stratified test questions (5 Phase 1, 4 Phase 2, 1 Phase 3)', () => {
    const picked = pickTestQuestionsStratified(QUESTIONS);
    expect(picked).toHaveLength(10);
    expect(picked.filter((q) => q.phase === 1)).toHaveLength(5);
    expect(picked.filter((q) => q.phase === 2)).toHaveLength(4);
    expect(picked.filter((q) => q.phase === 3)).toHaveLength(1);
    expect(new Set(picked.map((q) => q.id)).size).toBe(10);
  });

  it('filters practice questions by phase when selected', () => {
    expect(pickPracticeQuestions(QUESTIONS, 'ALL')).toHaveLength(10);
    expect(pickPracticeQuestions(QUESTIONS, 1)).toHaveLength(15);
    expect(pickPracticeQuestions(QUESTIONS, 2)).toHaveLength(12);
    expect(pickPracticeQuestions(QUESTIONS, 3)).toHaveLength(3);
  });

  it('formats durations as mm:ss', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3600)).toBe('60:00');
  });
});
