import React, { useRef } from 'react';
import { CheckCircle2, Eye, Lightbulb, Play, RotateCcw, Send, XCircle } from 'lucide-react';
import type { GameMode, QueryResultTable, SqlQueryKind } from '../types/game';
import { Button } from './ui/Button';
import { RecordsTable, type RecordsColumn } from './ui/RecordsTable';

const SQL_QUICK_CHIPS = [
  'SELECT',
  '*',
  'FROM',
  'WHERE',
  'LIKE',
  'AND',
  'OR',
  'BETWEEN',
  'IN',
  'ORDER BY',
  'ASC',
  'DESC',
  'LIMIT',
  'UPDATE',
  'SET',
  'DELETE',
  'COUNT(*)',
  'GROUP BY',
  'INNER JOIN',
  'ON',
  "'",
  '=',
  '<=',
  '%',
  ';',
];

interface SqlWorkspaceProps {
  mode: GameMode;
  sqlCode: string;
  onChangeSql: (value: string) => void;
  onRunPreview: () => void;
  onSubmitAnswer: () => void;
  onNextQuestion?: () => void;
  canGoNextPractice?: boolean;
  isSubmitting: boolean;
  resultTable?: QueryResultTable;
  previewMeta?: { queryKind?: SqlQueryKind; modifiedRows?: number } | null;
  errorMessage?: string;
  feedback?: { isCorrect: boolean; message: string } | null;
  hintText: string;
  showHint: boolean;
  onToggleHint: () => void;
  solutionSql: string;
  explanation: string;
  showSolution: boolean;
  onToggleSolution: () => void;
  isLastQuestion: boolean;
}

export const SqlWorkspace: React.FC<SqlWorkspaceProps> = ({
  mode,
  sqlCode,
  onChangeSql,
  onRunPreview,
  onSubmitAnswer,
  onNextQuestion,
  canGoNextPractice,
  isSubmitting,
  resultTable,
  previewMeta,
  errorMessage,
  feedback,
  hintText,
  showHint,
  onToggleHint,
  solutionSql,
  explanation,
  showSolution,
  onToggleSolution,
  isLastQuestion,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChangeSql(sqlCode ? `${sqlCode} ${snippet}` : snippet);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const prefix = start > 0 && !/\s$/.test(sqlCode.slice(0, start)) ? ' ' : '';
    const suffix = ' ';
    const updated = sqlCode.slice(0, start) + prefix + snippet + suffix + sqlCode.slice(end);
    onChangeSql(updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + prefix.length + snippet.length + suffix.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (mode === 'practice') {
        onSubmitAnswer();
      } else {
        onRunPreview();
      }
    }
  };

  const resultColumns: RecordsColumn<(string | number | null)[]>[] = resultTable
    ? resultTable.columns.map((col, cIdx) => ({
        key: `${col}-${cIdx}`,
        header: col,
        mono: true,
        render: (row) => {
          const cell = row[cIdx];
          return cell === null ? <span className="text-ink-3 italic">NULL</span> : String(cell);
        },
      }))
    : [];

  return (
    <div className="space-y-4">
      <div className="rounded-[12px] bg-surface shadow-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-inset border-b border-line">
          <span className="text-[13px] font-semibold text-ink">คำสั่ง SQL</span>
          <span className="font-mono text-[11px] text-ink-3">
            Ctrl+Enter เพื่อ{mode === 'practice' ? 'ตรวจคำตอบ' : 'รันทดสอบ'}
          </span>
        </div>

        {/* Quick Insert Chips */}
        <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-line-soft bg-surface">
          {SQL_QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => insertSnippet(chip)}
              className="rounded-[6px] bg-inset px-2 py-1 font-mono text-[11.5px] font-medium text-ink-2 border border-line-soft hover:border-line-strong hover:text-ink hover:bg-hover transition"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="p-3 bg-surface">
          <textarea
            ref={textareaRef}
            value={sqlCode}
            onChange={(e) => onChangeSql(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={5}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            autoComplete="off"
            placeholder="SELECT * FROM menus;"
            className="sql-editor w-full resize-y rounded-[8px] border border-line bg-field p-3 text-[16px] sm:text-[13px] leading-relaxed text-ink placeholder:text-ink-3 shadow-inset-field focus:border-accent focus:bg-surface"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-inset border-t border-line">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={onRunPreview} disabled={isSubmitting}>
              <Play className="h-3.5 w-3.5" />
              <span>รันดูผล</span>
            </Button>

            <Button variant="quiet" size="sm" onClick={() => onChangeSql('')}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ล้าง</span>
            </Button>

            {mode === 'practice' && (
              <>
                <Button variant="quiet" size="sm" onClick={onToggleHint}>
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{showHint ? 'ซ่อนคำใบ้' : 'คำใบ้'}</span>
                </Button>
                <Button variant="quiet" size="sm" onClick={onToggleSolution}>
                  <Eye className="h-3.5 w-3.5" />
                  <span>{showSolution ? 'ซ่อนเฉลย' : 'ดูเฉลย'}</span>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={onSubmitAnswer} disabled={isSubmitting}>
              <Send className="h-3.5 w-3.5" />
              <span>
                {mode === 'practice'
                  ? 'ตรวจคำตอบ'
                  : isLastQuestion
                  ? 'ส่งและจบการสอบ'
                  : 'ส่ง & ข้อถัดไป'}
              </span>
            </Button>

            {mode === 'practice' && canGoNextPractice && onNextQuestion && (
              <Button variant="accent" size="sm" onClick={onNextQuestion}>
                <span>{isLastQuestion ? 'สรุปผล' : 'ข้อถัดไป →'}</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {mode === 'practice' && showHint && (
        <div className="rounded-[10px] bg-orange-tint border border-line px-4 py-3 text-[13px] text-ink">
          <p className="font-semibold mb-0.5">คำใบ้</p>
          <p className="text-ink-2">{hintText}</p>
        </div>
      )}

      {mode === 'practice' && showSolution && (
        <div className="rounded-[10px] bg-surface shadow-card p-4 space-y-2.5 text-[13px]">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-ink">เฉลยมาตรฐาน</p>
            <Button variant="secondary" size="xs" onClick={() => onChangeSql(solutionSql)}>
              ใช้โค้ดนี้
            </Button>
          </div>
          <pre className="rounded-[8px] bg-inset border border-line p-2.5 text-[12px] text-accent-ink overflow-x-auto">
            {solutionSql}
          </pre>
          <p className="text-[12px] text-ink-2">{explanation}</p>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-[10px] border px-4 py-3 text-[13px] font-medium ${
            feedback.isCorrect
              ? 'border-green/25 bg-green-tint text-ink'
              : 'border-red/25 bg-red-tint text-ink'
          }`}
        >
          {feedback.isCorrect ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-green shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-4.5 w-4.5 text-red shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {errorMessage && !feedback && (
        <div className="flex items-start gap-2.5 rounded-[10px] border border-red/25 bg-red-tint px-4 py-3 text-[13px] text-ink">
          <XCircle className="h-4.5 w-4.5 text-red shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {resultTable && (
        <div className="rounded-[12px] bg-surface shadow-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-inset border-b border-line">
            <span className="text-[12.5px] font-semibold text-ink">
              {previewMeta?.queryKind === 'UPDATE'
                ? `ตาราง menus หลังอัปเดต (แก้ไข ${previewMeta.modifiedRows ?? 0} แถว)`
                : previewMeta?.queryKind === 'DELETE'
                ? `ตาราง menus หลังลบข้อมูล (ลบออก ${previewMeta.modifiedRows ?? 0} แถว)`
                : 'ผลลัพธ์จากฐานข้อมูล'}
            </span>
            <span className="font-mono text-[11.5px] tabular-nums text-ink-2">
              {resultTable.rows.length} แถว
            </span>
          </div>
          <RecordsTable
            columns={resultColumns}
            rows={resultTable.rows}
            rowKey={(_, idx) => String(idx)}
            emptyMessage="รันคำสั่งสำเร็จ แต่ไม่พบข้อมูลที่ตรงตามเงื่อนไข (0 แถว)"
            maxHeightClass="max-h-64"
          />
        </div>
      )}
    </div>
  );
};
