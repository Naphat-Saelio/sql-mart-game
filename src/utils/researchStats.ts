import { PHASE_LABELS, QUESTIONS, TOPIC_LABELS } from '../data/questions';
import type { GameSubmissionRecord, QuestionPhase, QuestionTopic } from '../types/game';

export interface ResearchSummaryStats {
  totalSubmissions: number;
  meanScore: number;
  sdScore: number;
  minScore: number;
  maxScore: number;
  avgTimeSec: number;
  avgCheatCount: number;
  flaggedCount: number;
}

export interface ItemAnalysisRow {
  questionId: number;
  phase: QuestionPhase;
  phaseLabel: string;
  topic: QuestionTopic;
  topicLabel: string;
  prompt: string;
  attemptCount: number;
  correctCount: number;
  accuracyPercent: number;
}

export interface PhaseAnalysisRow {
  phase: QuestionPhase;
  phaseLabel: string;
  attemptCount: number;
  correctCount: number;
  accuracyPercent: number;
}

export function computeResearchStats(records: GameSubmissionRecord[]): ResearchSummaryStats {
  if (records.length === 0) {
    return {
      totalSubmissions: 0,
      meanScore: 0,
      sdScore: 0,
      minScore: 0,
      maxScore: 0,
      avgTimeSec: 0,
      avgCheatCount: 0,
      flaggedCount: 0,
    };
  }

  const scores = records.map((r) => r.score);
  const sum = scores.reduce((acc, s) => acc + s, 0);
  const meanScore = sum / records.length;

  const variance =
    records.length > 1
      ? scores.reduce((acc, s) => acc + (s - meanScore) ** 2, 0) / (records.length - 1)
      : 0;

  const totalTime = records.reduce((acc, r) => acc + r.timeSpentSec, 0);
  const totalCheats = records.reduce((acc, r) => acc + r.cheatSummary.totalCheatCount, 0);
  const flaggedCount = records.filter((r) => r.cheatSummary.totalCheatCount > 0).length;

  return {
    totalSubmissions: records.length,
    meanScore: Number(meanScore.toFixed(2)),
    sdScore: Number(Math.sqrt(variance).toFixed(2)),
    minScore: Math.min(...scores),
    maxScore: Math.max(...scores),
    avgTimeSec: Math.round(totalTime / records.length),
    avgCheatCount: Number((totalCheats / records.length).toFixed(2)),
    flaggedCount,
  };
}

export function computeItemAnalysis(records: GameSubmissionRecord[]): ItemAnalysisRow[] {
  const statsMap = new Map<number, { attempts: number; correct: number }>();

  for (const record of records) {
    for (const item of record.questionResults) {
      const current = statsMap.get(item.questionId) ?? { attempts: 0, correct: 0 };
      current.attempts += 1;
      if (item.isCorrect) {
        current.correct += 1;
      }
      statsMap.set(item.questionId, current);
    }
  }

  return QUESTIONS.map((q) => {
    const stat = statsMap.get(q.id) ?? { attempts: 0, correct: 0 };
    const accuracyPercent =
      stat.attempts > 0 ? Number(((stat.correct / stat.attempts) * 100).toFixed(1)) : 0;
    return {
      questionId: q.id,
      phase: q.phase,
      phaseLabel: PHASE_LABELS[q.phase],
      topic: q.topic,
      topicLabel: TOPIC_LABELS[q.topic],
      prompt: q.prompt,
      attemptCount: stat.attempts,
      correctCount: stat.correct,
      accuracyPercent,
    };
  });
}

export function computePhaseAnalysis(records: GameSubmissionRecord[]): PhaseAnalysisRow[] {
  const questionPhaseMap = new Map<number, QuestionPhase>(QUESTIONS.map((q) => [q.id, q.phase]));
  const phaseStats = new Map<QuestionPhase, { attempts: number; correct: number }>([
    [1, { attempts: 0, correct: 0 }],
    [2, { attempts: 0, correct: 0 }],
    [3, { attempts: 0, correct: 0 }],
  ]);

  for (const record of records) {
    for (const item of record.questionResults) {
      const phase = item.phase ?? questionPhaseMap.get(item.questionId);
      if (!phase) continue;
      const cur = phaseStats.get(phase)!;
      cur.attempts += 1;
      if (item.isCorrect) cur.correct += 1;
    }
  }

  return ([1, 2, 3] as QuestionPhase[]).map((phase) => {
    const s = phaseStats.get(phase)!;
    return {
      phase,
      phaseLabel: PHASE_LABELS[phase],
      attemptCount: s.attempts,
      correctCount: s.correct,
      accuracyPercent: s.attempts > 0 ? Number(((s.correct / s.attempts) * 100).toFixed(1)) : 0,
    };
  });
}
