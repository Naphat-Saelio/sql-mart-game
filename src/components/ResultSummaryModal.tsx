import React, { useState } from 'react';
import { CheckCircle2, Cloud, CloudOff, RefreshCw, RotateCcw, XCircle } from 'lucide-react';
import type { GameSubmissionRecord, Question } from '../types/game';
import { formatDuration } from '../utils/questionPicker';
import { postSubmissionToAppsScript } from '../services/storageService';
import { Button } from './ui/Button';

interface ResultSummaryModalProps {
  record: GameSubmissionRecord;
  questions: Question[];
  syncStatus: { synced: boolean; message?: string };
  onUpdateSyncStatus: (synced: boolean, message?: string) => void;
  onPlayAgain: () => void;
  onBackToHome: () => void;
}

export const ResultSummaryModal: React.FC<ResultSummaryModalProps> = ({
  record,
  questions,
  syncStatus,
  onUpdateSyncStatus,
  onPlayAgain,
  onBackToHome,
}) => {
  const [isRetrying, setIsRetrying] = useState(false);

  const percent =
    record.totalQuestions > 0 ? Math.round((record.score / record.totalQuestions) * 100) : 0;

  const handleRetrySync = async () => {
    setIsRetrying(true);
    const res = await postSubmissionToAppsScript(record);
    onUpdateSyncStatus(
      res.synced,
      res.synced ? 'ส่งข้อมูลเข้า Google Sheets สำเร็จแล้ว' : res.error
    );
    setIsRetrying(false);
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Score Summary Surface */}
        <div className="rounded-[14px] bg-surface shadow-raised overflow-hidden">
          <div className="px-6 py-5 border-b border-line flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-[12px] font-medium text-ink-2">
                {record.mode === 'test' ? 'สรุปผลแบบทดสอบ' : 'สรุปผลแบบฝึกหัด'}
              </p>
              <h1 className="text-[18px] font-semibold text-ink">
                {record.student.fullName}{' '}
                <span className="font-mono text-[14px] font-normal text-ink-2">
                  ({record.student.studentId})
                </span>
              </h1>
              <p className="text-[12.5px] text-ink-2">
                ชั้น {record.student.className} · เลขที่ {record.student.studentNumber}
              </p>
            </div>

            <div className="text-right">
              <div className="font-mono text-[32px] leading-none font-semibold tabular-nums text-ink">
                {record.score}
                <span className="text-ink-3 text-[20px]">/{record.totalQuestions}</span>
              </div>
              <p className="text-[12px] text-ink-2 mt-1">คิดเป็น {percent}%</p>
            </div>
          </div>

          {/* 3-Column Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line bg-inset border-b border-line">
            <div className="p-4">
              <p className="text-[12px] text-ink-2">เวลาที่ใช้ทั้งหมด</p>
              <p className="font-mono text-[17px] font-semibold tabular-nums text-ink mt-1">
                {formatDuration(record.timeSpentSec)} นาที
              </p>
            </div>

            <div className="p-4">
              <p className="text-[12px] text-ink-2">แจ้งเตือนพฤติกรรมทุจริต</p>
              <p
                className={`font-mono text-[17px] font-semibold tabular-nums mt-1 ${
                  record.cheatSummary.totalCheatCount > 0 ? 'text-red' : 'text-green'
                }`}
              >
                {record.cheatSummary.totalCheatCount} ครั้ง
              </p>
              {record.mode === 'test' && record.cheatSummary.totalCheatCount > 0 && (
                <p className="text-[11px] text-ink-2 mt-0.5">
                  เปลี่ยนจอ {record.cheatSummary.tabSwitchCount} · คัดลอก/วาง{' '}
                  {record.cheatSummary.copyPasteCount} · คลิกขวา/DevTools{' '}
                  {record.cheatSummary.rightClickDevtoolsCount}
                </p>
              )}
            </div>

            <div className="p-4">
              <p className="text-[12px] text-ink-2">สถานะการส่งผลให้ครู</p>
              <div className="flex items-center gap-1.5 mt-1">
                {syncStatus.synced ? (
                  <Cloud className="h-4 w-4 text-green shrink-0" />
                ) : (
                  <CloudOff className="h-4 w-4 text-orange shrink-0" />
                )}
                <span className="text-[13px] font-medium text-ink">
                  {syncStatus.synced ? 'ส่งเข้า Google Sheets แล้ว' : 'บันทึกในเครื่องแล้ว'}
                </span>
              </div>
              {!syncStatus.synced && (
                <button
                  type="button"
                  onClick={handleRetrySync}
                  disabled={isRetrying}
                  className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent-ink hover:underline"
                >
                  <RefreshCw className={`h-3 w-3 ${isRetrying ? 'animate-spin' : ''}`} />
                  <span>ลองส่งอีกครั้ง</span>
                </button>
              )}
            </div>
          </div>

          {syncStatus.message && !syncStatus.synced && (
            <div className="mx-6 mt-4 rounded-[8px] bg-orange-tint border border-line px-3.5 py-2 text-[12px] text-ink-2">
              {syncStatus.message}
            </div>
          )}

          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-surface">
            <Button variant="secondary" size="md" onClick={onBackToHome}>
              กลับหน้าลงทะเบียน
            </Button>
            <Button variant="primary" size="md" onClick={onPlayAgain}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>เล่นชุดใหม่ (สุ่ม 10 ข้อ)</span>
            </Button>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="rounded-[14px] bg-surface shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-line bg-inset">
            <h2 className="text-[14px] font-semibold text-ink">เฉลยและทบทวนคำตอบรายข้อ</h2>
          </div>
          <div className="divide-y divide-line">
            {questions.map((q, idx) => {
              const attempt = record.questionResults.find((r) => r.questionId === q.id);
              const isCorrect = attempt?.isCorrect ?? false;
              return (
                <div key={q.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-green shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4.5 w-4.5 text-red shrink-0 mt-0.5" />
                      )}
                      <span className="text-[13.5px] font-medium text-ink">
                        ข้อที่ {idx + 1} (คลังข้อ #{q.id}): {q.prompt}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                        isCorrect ? 'bg-green-tint text-green' : 'bg-red-tint text-red'
                      }`}
                    >
                      {isCorrect ? 'ถูกต้อง' : 'ไม่ถูกต้อง'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[12px]">
                    <div className="rounded-[8px] bg-field border border-line p-2.5">
                      <p className="text-[11px] font-medium text-ink-2 mb-1">คำสั่งที่คุณส่ง</p>
                      <pre className="font-mono text-ink whitespace-pre-wrap break-all">
                        {attempt?.submittedSql?.trim() || '(ไม่ได้พิมพ์คำสั่ง)'}
                      </pre>
                    </div>
                    <div className="rounded-[8px] bg-inset border border-line p-2.5">
                      <p className="text-[11px] font-medium text-accent-ink mb-1">เฉลยมาตรฐาน</p>
                      <pre className="font-mono text-ink whitespace-pre-wrap break-all">
                        {q.expectedSql}
                      </pre>
                    </div>
                  </div>
                  <p className="text-[12px] text-ink-2">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
