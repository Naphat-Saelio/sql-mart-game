import { describe, expect, it } from 'vitest';
import type { GameSubmissionRecord } from '../types/game';
import { buildCsvContent, buildStudentExportRows } from './exportUtils';
import { computeItemAnalysis, computePhaseAnalysis, computeResearchStats } from './researchStats';

const SAMPLE_RECORDS: GameSubmissionRecord[] = [
  {
    attemptId: 'att-1',
    submittedAt: '2026-11-30T09:00:00.000Z',
    mode: 'test',
    student: {
      fullName: 'นายสมชาย ใจดี',
      studentId: '6701001',
      className: 'ปวช.1/1',
      studentNumber: '1',
    },
    score: 8,
    totalQuestions: 10,
    timeSpentSec: 540,
    cheatSummary: {
      tabSwitchCount: 1,
      copyPasteCount: 0,
      rightClickDevtoolsCount: 0,
      fullscreenExitCount: 0,
      totalCheatCount: 1,
      logs: [],
    },
    questionResults: [
      {
        questionId: 1,
        phase: 1,
        topic: 'SELECT_WHERE',
        submittedSql: 'SELECT * FROM categories;',
        isCorrect: true,
      },
      {
        questionId: 22,
        phase: 2,
        topic: 'UPDATE_DELETE',
        submittedSql: 'UPDATE menus SET stock = 20;',
        isCorrect: false,
      },
    ],
  },
  {
    attemptId: 'att-2',
    submittedAt: '2026-11-30T09:05:00.000Z',
    mode: 'test',
    student: {
      fullName: 'นางสาวนิดา รักไทย',
      studentId: '6701002',
      className: 'ปวช.1/1',
      studentNumber: '2',
    },
    score: 10,
    totalQuestions: 10,
    timeSpentSec: 420,
    cheatSummary: {
      tabSwitchCount: 0,
      copyPasteCount: 0,
      rightClickDevtoolsCount: 0,
      fullscreenExitCount: 0,
      totalCheatCount: 0,
      logs: [],
    },
    questionResults: [
      {
        questionId: 1,
        phase: 1,
        topic: 'SELECT_WHERE',
        submittedSql: 'SELECT * FROM categories;',
        isCorrect: true,
      },
    ],
  },
];

describe('researchStats & exportUtils', () => {
  it('computes mean, SD, min, max, and flagged counts accurately', () => {
    const stats = computeResearchStats(SAMPLE_RECORDS);
    expect(stats.totalSubmissions).toBe(2);
    expect(stats.meanScore).toBe(9);
    expect(stats.sdScore).toBe(1.41);
    expect(stats.minScore).toBe(8);
    expect(stats.maxScore).toBe(10);
    expect(stats.avgTimeSec).toBe(480);
    expect(stats.flaggedCount).toBe(1);
  });

  it('computes item and phase analysis across all 30 questions', () => {
    const items = computeItemAnalysis(SAMPLE_RECORDS);
    expect(items).toHaveLength(30);
    const q1 = items.find((i) => i.questionId === 1)!;
    expect(q1.attemptCount).toBe(2);
    expect(q1.correctCount).toBe(2);
    expect(q1.accuracyPercent).toBe(100);

    const phases = computePhaseAnalysis(SAMPLE_RECORDS);
    expect(phases).toHaveLength(3);
    expect(phases[0].accuracyPercent).toBe(100);
    expect(phases[1].accuracyPercent).toBe(0);
  });

  it('builds export rows and UTF-8 BOM CSV containing Thai fields', () => {
    const rows = buildStudentExportRows(SAMPLE_RECORDS);
    expect(rows[0]['ชื่อ - นามสกุล']).toBe('นายสมชาย ใจดี');
    expect(rows[0]['เปลี่ยนจอ_สลับแท็บ']).toBe(1);
    const csv = buildCsvContent(SAMPLE_RECORDS);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('นายสมชาย ใจดี');
    expect(csv).toContain('6701001');
  });
});
