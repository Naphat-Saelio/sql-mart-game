export type GameMode = 'practice' | 'test';

export type QuestionPhase = 1 | 2 | 3;

export type PracticePhaseFilter = 'ALL' | QuestionPhase;

export type SqlQueryKind = 'SELECT' | 'UPDATE' | 'DELETE';

export type QuestionTopic =
  | 'SELECT_WHERE'
  | 'ORDER_LIMIT'
  | 'LOGIC_OP'
  | 'UPDATE_DELETE'
  | 'AGGREGATE_JOIN';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export type NpcAvatarType = 'customer_girl' | 'customer_boy' | 'cashier' | 'supplier' | 'accountant';

export interface Question {
  id: number;
  phase: QuestionPhase;
  queryKind: SqlQueryKind;
  topic: QuestionTopic;
  difficulty: QuestionDifficulty;
  npcName: string;
  npcRole: string;
  npcAvatarType: NpcAvatarType;
  storyDialogue: string;
  prompt: string;
  hint: string;
  expectedSql: string;
  explanation: string;
  orderMatters: boolean;
  requiredKeywords?: string[];
}

export interface StudentProfile {
  fullName: string;
  studentId: string;
  className: string;
  studentNumber: string;
}

export type CheatEventType =
  | 'TAB_SWITCH'
  | 'COPY_PASTE'
  | 'RIGHT_CLICK_DEVTOOLS'
  | 'FULLSCREEN_EXIT';

export interface CheatLogEntry {
  type: CheatEventType;
  detail: string;
  timestamp: string;
}

export interface CheatSummary {
  tabSwitchCount: number;
  copyPasteCount: number;
  rightClickDevtoolsCount: number;
  fullscreenExitCount: number;
  totalCheatCount: number;
  logs: CheatLogEntry[];
}

export interface QuestionAttemptResult {
  questionId: number;
  phase?: QuestionPhase;
  topic: QuestionTopic;
  submittedSql: string;
  isCorrect: boolean;
}

export interface GameSubmissionRecord {
  attemptId: string;
  submittedAt: string;
  mode: GameMode;
  student: StudentProfile;
  score: number;
  totalQuestions: number;
  timeSpentSec: number;
  cheatSummary: CheatSummary;
  questionResults: QuestionAttemptResult[];
  syncedToSheet?: boolean;
}

export interface QueryResultTable {
  columns: string[];
  rows: (string | number | null)[][];
}

export interface SqlExecutionResponse {
  ok: boolean;
  queryKind?: SqlQueryKind;
  modifiedRows?: number;
  result?: QueryResultTable;
  errorMessage?: string;
}

export interface GradeQueryResponse {
  ok: boolean;
  isCorrect: boolean;
  queryKind?: SqlQueryKind;
  modifiedRows?: number;
  studentResult?: QueryResultTable;
  expectedResult?: QueryResultTable;
  feedback: string;
  errorMessage?: string;
}
