import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock, LogOut, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { TOPIC_LABELS, PHASE_LABELS } from '../data/questions';
import { executeSelectQuery, gradeStudentQuery } from '../db/sqlEngine';
import { useAntiCheat } from '../hooks/useAntiCheat';
import { postSubmissionToAppsScript } from '../services/storageService';
import type {
  GameMode,
  GameSubmissionRecord,
  QueryResultTable,
  Question,
  QuestionAttemptResult,
  SqlQueryKind,
  StudentProfile,
} from '../types/game';
import { formatDuration } from '../utils/questionPicker';
import { soundManager } from '../utils/sound';
import { SchemaExplorerPanel } from './SchemaExplorerPanel';
import { ShopCanvas2D, type ShopReaction } from './ShopCanvas2D';
import { SqlWorkspace } from './SqlWorkspace';
import { Button } from './ui/Button';

const TEST_DURATION_SECONDS = 60 * 60;

interface GamePlayViewProps {
  student: StudentProfile;
  mode: GameMode;
  questions: Question[];
  onFinishGame: (
    record: GameSubmissionRecord,
    syncStatus: { synced: boolean; message?: string }
  ) => void;
  onAbortToHome: () => void;
}

export const GamePlayView: React.FC<GamePlayViewProps> = ({
  student,
  mode,
  questions,
  onFinishGame,
  onAbortToHome,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sqlCode, setSqlCode] = useState('');
  const [resultTable, setResultTable] = useState<QueryResultTable | undefined>(undefined);
  const [previewMeta, setPreviewMeta] = useState<{
    queryKind?: SqlQueryKind;
    modifiedRows?: number;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const [reaction, setReaction] = useState<ShopReaction>('idle');
  const [coins, setCoins] = useState(0);
  const [streak, setStreak] = useState(0);
  const [muted, setMuted] = useState(soundManager.muted);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [practiceAnsweredCurrent, setPracticeAnsweredCurrent] = useState(false);
  const [mobilePanelTab, setMobilePanelTab] = useState<'editor' | 'schema'>('editor');

  const resultsRef = useRef<QuestionAttemptResult[]>([]);
  const finishedRef = useRef(false);
  const elapsedRef = useRef(0);
  const sqlCodeRef = useRef('');

  useEffect(() => {
    sqlCodeRef.current = sqlCode;
  }, [sqlCode]);

  const { cheatSummary, getLatestCheatSummary, activeWarning, dismissWarning } = useAntiCheat({
    enabled: mode === 'test' && !isFinished,
  });

  const currentQuestion = questions[currentIndex];
  const remainingSec = Math.max(0, TEST_DURATION_SECONDS - elapsedSec);

  const finalizeSession = useCallback(
    async (finalResults: QuestionAttemptResult[]) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setIsFinished(true);

      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore fullscreen exit errors
        }
      }

      soundManager.playComplete();

      const score = finalResults.filter((r) => r.isCorrect).length;
      const attemptId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const record: GameSubmissionRecord = {
        attemptId,
        submittedAt: new Date().toISOString(),
        mode,
        student,
        score,
        totalQuestions: questions.length,
        timeSpentSec: elapsedRef.current,
        cheatSummary: getLatestCheatSummary(),
        questionResults: finalResults,
      };

      const syncRes = await postSubmissionToAppsScript(record);
      onFinishGame(record, {
        synced: syncRes.synced,
        message: syncRes.synced ? 'ส่งข้อมูลเข้า Google Sheets สำเร็จ' : syncRes.error,
      });
    },
    [getLatestCheatSummary, mode, onFinishGame, questions.length, student]
  );

  useEffect(() => {
    if (isFinished) return;
    const interval = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSec(elapsedRef.current);

      if (mode === 'test' && elapsedRef.current >= TEST_DURATION_SECONDS && !finishedRef.current) {
        void (async () => {
          const updatedResults = [...resultsRef.current];
          const curQ = questions[updatedResults.length];
          if (curQ) {
            const grade = await gradeStudentQuery(sqlCodeRef.current, curQ);
            updatedResults.push({
              questionId: curQ.id,
              phase: curQ.phase,
              topic: curQ.topic,
              submittedSql: sqlCodeRef.current,
              isCorrect: grade.isCorrect,
            });
          }
          for (let i = updatedResults.length; i < questions.length; i++) {
            updatedResults.push({
              questionId: questions[i].id,
              phase: questions[i].phase,
              topic: questions[i].topic,
              submittedSql: '',
              isCorrect: false,
            });
          }
          await finalizeSession(updatedResults);
        })();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [finalizeSession, isFinished, mode, questions]);

  const resetQuestionUiState = () => {
    setSqlCode('');
    setResultTable(undefined);
    setPreviewMeta(null);
    setErrorMessage(undefined);
    setFeedback(null);
    setShowHint(false);
    setShowSolution(false);
    setReaction('idle');
    setPracticeAnsweredCurrent(false);
  };

  const handleRunPreview = async () => {
    setErrorMessage(undefined);
    setFeedback(null);
    const res = await executeSelectQuery(sqlCode);
    if (!res.ok) {
      setResultTable(undefined);
      setPreviewMeta(null);
      setErrorMessage(res.errorMessage);
      return;
    }
    setPreviewMeta({ queryKind: res.queryKind, modifiedRows: res.modifiedRows });
    setResultTable(res.result);
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || isSubmitting || finishedRef.current) return;
    setIsSubmitting(true);
    setErrorMessage(undefined);

    try {
      const grade = await gradeStudentQuery(sqlCode, currentQuestion);

      if (mode === 'practice') {
        if (grade.studentResult) {
          setResultTable(grade.studentResult);
        }
        setPreviewMeta({ queryKind: grade.queryKind, modifiedRows: grade.modifiedRows });
        setFeedback({ isCorrect: grade.isCorrect, message: grade.feedback });
        setPracticeAnsweredCurrent(true);

        if (grade.isCorrect) {
          soundManager.playSuccess();
          setReaction('happy');
          const existingIdx = resultsRef.current.findIndex(
            (r) => r.questionId === currentQuestion.id
          );
          if (existingIdx === -1) {
            setCoins((c) => c + 100);
            setStreak((s) => s + 1);
            resultsRef.current.push({
              questionId: currentQuestion.id,
              phase: currentQuestion.phase,
              topic: currentQuestion.topic,
              submittedSql: sqlCode,
              isCorrect: true,
            });
          } else {
            resultsRef.current[existingIdx] = {
              questionId: currentQuestion.id,
              phase: currentQuestion.phase,
              topic: currentQuestion.topic,
              submittedSql: sqlCode,
              isCorrect: true,
            };
          }
        } else {
          soundManager.playError();
          setReaction('confused');
          setStreak(0);
          const existingIdx = resultsRef.current.findIndex(
            (r) => r.questionId === currentQuestion.id
          );
          if (existingIdx === -1) {
            resultsRef.current.push({
              questionId: currentQuestion.id,
              phase: currentQuestion.phase,
              topic: currentQuestion.topic,
              submittedSql: sqlCode,
              isCorrect: false,
            });
          }
        }
      } else {
        const entry: QuestionAttemptResult = {
          questionId: currentQuestion.id,
          phase: currentQuestion.phase,
          topic: currentQuestion.topic,
          submittedSql: sqlCode,
          isCorrect: grade.isCorrect,
        };
        const updatedResults = [...resultsRef.current, entry];
        resultsRef.current = updatedResults;

        if (currentIndex + 1 >= questions.length) {
          await finalizeSession(updatedResults);
        } else {
          setCurrentIndex((i) => i + 1);
          resetQuestionUiState();
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePracticeNext = async () => {
    if (!currentQuestion) return;
    if (!resultsRef.current.some((r) => r.questionId === currentQuestion.id)) {
      resultsRef.current.push({
        questionId: currentQuestion.id,
        phase: currentQuestion.phase,
        topic: currentQuestion.topic,
        submittedSql: sqlCode,
        isCorrect: false,
      });
    }

    if (currentIndex + 1 >= questions.length) {
      await finalizeSession(resultsRef.current);
    } else {
      setCurrentIndex((i) => i + 1);
      resetQuestionUiState();
    }
  };

  const handleToggleMute = () => {
    soundManager.muted = !muted;
    setMuted(!muted);
  };

  const handleInsertFromSchema = (text: string) => {
    setSqlCode((prev) => {
      if (!prev) return text;
      const needsSpace = !/\s$/.test(prev);
      return `${prev}${needsSpace ? ' ' : ''}${text}`;
    });
    setMobilePanelTab('editor');
  };

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className={`min-h-screen pb-10 ${mode === 'test' ? 'select-none' : ''}`}>
      {/* Quiet Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur px-4 py-2.5">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                mode === 'test' ? 'bg-orange-tint text-ink' : 'bg-green-tint text-green'
              }`}
            >
              {mode === 'test' ? 'แบบทดสอบ' : 'แบบฝึก'}
            </span>
            <span className="font-semibold text-ink">{student.fullName}</span>
            <span className="text-ink-2 text-[12px]">
              {student.studentId} · {student.className} เลขที่ {student.studentNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-inset border border-line px-2.5 py-1 font-mono text-[12px] tabular-nums text-ink">
              ข้อ {currentIndex + 1}/{questions.length}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[12px] tabular-nums ${
                mode === 'test' && remainingSec <= 180
                  ? 'border-red/30 bg-red-tint text-red animate-pulse'
                  : 'border-line bg-inset text-ink'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-ink-2" />
              {mode === 'test' ? formatDuration(remainingSec) : formatDuration(elapsedSec)}
            </span>

            {mode === 'test' && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] tabular-nums ${
                  cheatSummary.totalCheatCount > 0
                    ? 'border-red/30 bg-red-tint text-red font-medium'
                    : 'border-line bg-inset text-ink-2'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>แจ้งเตือน {cheatSummary.totalCheatCount}</span>
              </span>
            )}

            <Button
              variant="quiet"
              size="xs"
              onClick={handleToggleMute}
              title={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </Button>

            {mode === 'practice' && (
              <Button variant="secondary" size="xs" onClick={onAbortToHome}>
                <LogOut className="h-3.5 w-3.5" />
                <span>ออก</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5 space-y-5">
        {/* Hairline Progress Steps */}
        <div className="flex gap-1">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isDone = idx < currentIndex;
            return (
              <div
                key={q.id}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  isCurrent ? 'bg-accent' : isDone ? 'bg-green' : 'bg-line'
                }`}
              />
            );
          })}
        </div>

        {/* 2D Shop Scene */}
        <ShopCanvas2D
          questionId={currentQuestion.id}
          npcName={currentQuestion.npcName}
          npcRole={currentQuestion.npcRole}
          npcAvatarType={currentQuestion.npcAvatarType}
          storyDialogue={currentQuestion.storyDialogue}
          reaction={reaction}
          coins={coins}
          streak={streak}
        />

        {/* Quest Prompt */}
        <div className="rounded-[12px] bg-surface shadow-card px-5 py-4 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-2">
            <span className="font-semibold text-ink">
              ภารกิจที่ {currentIndex + 1} จาก {questions.length}
            </span>
            <span className="text-ink-3">·</span>
            <span>{PHASE_LABELS[currentQuestion.phase]}</span>
            <span className="text-ink-3">·</span>
            <span>{TOPIC_LABELS[currentQuestion.topic]}</span>
            <span className="text-ink-3">·</span>
            <span
              className={
                currentQuestion.difficulty === 'hard'
                  ? 'text-red font-medium'
                  : currentQuestion.difficulty === 'medium'
                  ? 'text-orange font-medium'
                  : 'text-green font-medium'
              }
            >
              {currentQuestion.difficulty === 'easy'
                ? 'ง่าย'
                : currentQuestion.difficulty === 'medium'
                ? 'ปานกลาง'
                : 'ท้าทาย'}
            </span>
          </div>
          <h2 className="text-[16px] font-semibold text-ink">{currentQuestion.prompt}</h2>
        </div>

        {/* Mobile / iPad Portrait Panel Switcher */}
        <div className="lg:hidden flex rounded-full bg-surface shadow-card border border-line p-1 gap-1">
          <button
            type="button"
            onClick={() => setMobilePanelTab('editor')}
            className={`flex-1 rounded-full py-2 text-[13px] font-medium transition ${
              mobilePanelTab === 'editor'
                ? 'bg-ink text-surface shadow-xs'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            เขียนโค้ด SQL
          </button>
          <button
            type="button"
            onClick={() => setMobilePanelTab('schema')}
            className={`flex-1 rounded-full py-2 text-[13px] font-medium transition ${
              mobilePanelTab === 'schema'
                ? 'bg-ink text-surface shadow-xs'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            ดูตาราง Schema
          </button>
        </div>

        {/* Workspace + Schema Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`lg:col-span-7 ${mobilePanelTab === 'editor' ? 'block' : 'hidden lg:block'}`}>
            <SqlWorkspace
              mode={mode}
              sqlCode={sqlCode}
              onChangeSql={setSqlCode}
              onRunPreview={() => void handleRunPreview()}
              onSubmitAnswer={() => void handleSubmitAnswer()}
              onNextQuestion={() => void handlePracticeNext()}
              canGoNextPractice={practiceAnsweredCurrent}
              isSubmitting={isSubmitting}
              resultTable={resultTable}
              previewMeta={previewMeta}
              errorMessage={errorMessage}
              feedback={feedback}
              hintText={currentQuestion.hint}
              showHint={showHint}
              onToggleHint={() => setShowHint((v) => !v)}
              solutionSql={currentQuestion.expectedSql}
              explanation={currentQuestion.explanation}
              showSolution={showSolution}
              onToggleSolution={() => setShowSolution((v) => !v)}
              isLastQuestion={currentIndex + 1 >= questions.length}
            />
          </div>

          <div className={`lg:col-span-5 ${mobilePanelTab === 'schema' ? 'block' : 'hidden lg:block'}`}>
            <SchemaExplorerPanel onInsertText={handleInsertFromSchema} />
          </div>
        </div>
      </main>

      {/* Anti-Cheat Warning Overlay */}
      {activeWarning && mode === 'test' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[14px] bg-surface shadow-overlay p-6 space-y-4 text-center">
            <div className="mx-auto h-11 w-11 rounded-full bg-red-tint text-red flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-[16px] font-semibold text-ink">แจ้งเตือนพฤติกรรมต้องสงสัย</h3>
              <p className="text-[13px] text-ink-2">{activeWarning}</p>
            </div>
            <div className="rounded-[8px] bg-inset border border-line px-3.5 py-2 text-[12px] text-ink-2">
              ระบบบันทึกเหตุการณ์นี้ไว้ในรายงานผลสอบแล้ว (รวม{' '}
              <strong className="text-red font-mono">{cheatSummary.totalCheatCount}</strong> ครั้ง)
            </div>
            <Button variant="danger" size="md" className="w-full" onClick={dismissWarning}>
              รับทราบและทำข้อสอบต่อ
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
