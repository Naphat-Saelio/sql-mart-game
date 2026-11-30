import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Link2,
  Lock,
  RefreshCw,
  Search,
  Settings,
  UploadCloud,
} from 'lucide-react';
import {
  buildClassroomShareUrl,
  fetchAllSubmissionsForTeacher,
  getAppsScriptUrl,
  getTeacherPin,
  pingAppsScript,
  setAppsScriptUrl,
  syncPendingLocalRecords,
} from '../services/storageService';
import type { GameMode, GameSubmissionRecord } from '../types/game';
import { downloadCsv, downloadExcel } from '../utils/exportUtils';
import { formatDuration } from '../utils/questionPicker';
import {
  computeItemAnalysis,
  computePhaseAnalysis,
  computeResearchStats,
  type ItemAnalysisRow,
} from '../utils/researchStats';
import { Button } from './ui/Button';
import { RecordsTable, type RecordsColumn } from './ui/RecordsTable';

interface TeacherDashboardProps {
  onBackToHome: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onBackToHome }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [records, setRecords] = useState<GameSubmissionRecord[]>([]);
  const [dataSource, setDataSource] = useState<'cloud+local' | 'local'>('local');
  const [statusWarning, setStatusWarning] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const [modeFilter, setModeFilter] = useState<'ALL' | GameMode>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [activeTab, setActiveTab] = useState<'scores' | 'items'>('scores');
  const [selectedRecord, setSelectedRecord] = useState<GameSubmissionRecord | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [gasUrlInput, setGasUrlInput] = useState(getAppsScriptUrl());
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetchAllSubmissionsForTeacher();
    setRecords(res.records);
    setDataSource(res.source);
    setStatusWarning(res.warning);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (unlocked) {
      void loadData();
    }
  }, [loadData, unlocked]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === getTeacherPin()) {
      setPinError(null);
      setUnlocked(true);
    } else {
      setPinError('รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleSaveGasUrl = async () => {
    setAppsScriptUrl(gasUrlInput);
    if (!gasUrlInput.trim()) {
      setSettingsMsg('ล้างค่า URL แล้ว (กำลังใช้งานโหมดเก็บข้อมูลในเครื่อง)');
      await loadData();
      return;
    }
    setSettingsMsg('กำลังทดสอบการเชื่อมต่อ...');
    const ping = await pingAppsScript(gasUrlInput);
    setSettingsMsg(ping.message);
    if (ping.ok) {
      await loadData();
    }
  };

  const handleSyncPending = async () => {
    setSettingsMsg('กำลังซิงค์ข้อมูลที่ค้างในเครื่องเข้า Google Sheets...');
    const res = await syncPendingLocalRecords();
    setSettingsMsg(`ซิงค์สำเร็จ ${res.syncedCount} รายการ (ไม่สำเร็จ ${res.failedCount} รายการ)`);
    await loadData();
  };

  const handleCopyClassroomLink = async () => {
    const trimmed = gasUrlInput.trim();
    if (!trimmed) {
      setSettingsMsg('กรุณากรอก URL ของ Google Apps Script ก่อนสร้างลิงก์ห้องเรียน');
      return;
    }
    setAppsScriptUrl(trimmed);
    const shareUrl = buildClassroomShareUrl(trimmed);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setSettingsMsg('คัดลอกลิงก์ห้องเรียนแล้ว! ส่งลิงก์นี้ให้นักเรียนเปิดบนมือถือ/iPad/คอมได้เลย');
    } catch {
      setSettingsMsg(`ลิงก์ห้องเรียน: ${shareUrl}`);
    }
  };

  const availableClasses = useMemo(() => {
    const set = new Set(records.map((r) => r.student.className).filter(Boolean));
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (modeFilter !== 'ALL' && r.mode !== modeFilter) return false;
      if (classFilter !== 'ALL' && r.student.className !== classFilter) return false;
      if (onlyFlagged && r.cheatSummary.totalCheatCount === 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = r.student.fullName.toLowerCase().includes(q);
        const matchId = r.student.studentId.toLowerCase().includes(q);
        if (!matchName && !matchId) return false;
      }
      return true;
    });
  }, [classFilter, modeFilter, onlyFlagged, records, searchQuery]);

  const summaryStats = useMemo(() => computeResearchStats(filteredRecords), [filteredRecords]);
  const itemAnalysis = useMemo(() => computeItemAnalysis(filteredRecords), [filteredRecords]);
  const phaseAnalysis = useMemo(() => computePhaseAnalysis(filteredRecords), [filteredRecords]);

  const scoreColumns: RecordsColumn<GameSubmissionRecord>[] = [
    { key: 'studentId', header: 'รหัสนักศึกษา', mono: true, render: (r) => r.student.studentId },
    {
      key: 'fullName',
      header: 'ชื่อ - นามสกุล',
      render: (r) => <span className="font-medium text-ink">{r.student.fullName}</span>,
    },
    { key: 'className', header: 'ชั้น', render: (r) => r.student.className },
    { key: 'studentNumber', header: 'เลขที่', mono: true, render: (r) => r.student.studentNumber },
    {
      key: 'mode',
      header: 'โหมด',
      render: (r) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
            r.mode === 'test' ? 'bg-orange-tint text-ink' : 'bg-green-tint text-green'
          }`}
        >
          {r.mode === 'test' ? 'แบบทดสอบ' : 'แบบฝึก'}
        </span>
      ),
    },
    {
      key: 'score',
      header: 'ถูก/เต็ม',
      align: 'center',
      mono: true,
      render: (r) => (
        <span className="font-semibold text-green">
          {r.score}/{r.totalQuestions}
        </span>
      ),
    },
    {
      key: 'time',
      header: 'เวลาที่ใช้',
      align: 'center',
      mono: true,
      render: (r) => formatDuration(r.timeSpentSec),
    },
    {
      key: 'tab',
      header: 'เปลี่ยนจอ',
      align: 'center',
      mono: true,
      render: (r) => r.cheatSummary.tabSwitchCount,
    },
    {
      key: 'copy',
      header: 'คัดลอก/วาง',
      align: 'center',
      mono: true,
      render: (r) => r.cheatSummary.copyPasteCount,
    },
    {
      key: 'devtools',
      header: 'คลิกขวา/DevTools',
      align: 'center',
      mono: true,
      render: (r) => r.cheatSummary.rightClickDevtoolsCount,
    },
    {
      key: 'totalCheat',
      header: 'รวมทุจริต',
      align: 'center',
      mono: true,
      render: (r) =>
        r.cheatSummary.totalCheatCount > 0 ? (
          <span className="rounded-full bg-red-tint px-2 py-0.5 font-semibold text-red">
            {r.cheatSummary.totalCheatCount}
          </span>
        ) : (
          <span className="text-ink-3">0</span>
        ),
    },
    {
      key: 'detail',
      header: 'รายละเอียด',
      render: (r) => (
        <button
          type="button"
          onClick={() => setSelectedRecord(r)}
          className="text-accent-ink font-medium hover:underline"
        >
          ดูคำตอบ
        </button>
      ),
    },
  ];

  const itemColumns: RecordsColumn<ItemAnalysisRow>[] = [
    { key: 'id', header: 'ข้อที่', mono: true, render: (i) => `#${i.questionId}` },
    {
      key: 'topic',
      header: 'หมวดหมู่',
      render: (i) => <span className="text-ink-2">{i.topicLabel}</span>,
    },
    {
      key: 'prompt',
      header: 'โจทย์',
      render: (i) => <span className="whitespace-normal line-clamp-2 max-w-md">{i.prompt}</span>,
    },
    { key: 'attempts', header: 'ผู้ทำ', align: 'center', mono: true, render: (i) => i.attemptCount },
    {
      key: 'correct',
      header: 'ตอบถูก',
      align: 'center',
      mono: true,
      render: (i) => <span className="font-semibold text-green">{i.correctCount}</span>,
    },
    {
      key: 'accuracy',
      header: 'ความแม่นยำ',
      align: 'center',
      mono: true,
      render: (i) => (
        <div className="flex items-center justify-center gap-2">
          <div className="w-16 h-1.5 bg-inset rounded-full overflow-hidden border border-line-soft">
            <div className="h-full bg-green" style={{ width: `${i.accuracyPercent}%` }} />
          </div>
          <span>{i.accuracyPercent}%</span>
        </div>
      ),
    },
  ];

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-[380px] rounded-[14px] bg-surface shadow-raised overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2 hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>กลับหน้าหลัก</span>
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="text-center space-y-2">
              <div className="mx-auto h-11 w-11 rounded-[10px] bg-inset border border-line text-ink flex items-center justify-center">
                <Lock className="h-5 w-5" />
              </div>
              <h1 className="text-[16px] font-semibold text-ink">Teacher Dashboard</h1>
              <p className="text-[12.5px] text-ink-2">
                กรุณากรอกรหัสผ่านสำหรับครูเพื่อดูผลคะแนนและ Export ข้อมูล
              </p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-ink-2 mb-1.5">
                  รหัส PIN สำหรับครู
                </label>
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="กรอกรหัส PIN สำหรับครู"
                  className="w-full rounded-[8px] border border-line bg-field px-3.5 py-2.5 text-center text-[16px] font-mono font-semibold tracking-widest text-ink shadow-inset-field focus:border-accent focus:bg-surface"
                  autoFocus
                />
              </div>

              {pinError && <p className="text-[12px] font-medium text-red text-center">{pinError}</p>}

              <Button type="submit" variant="primary" size="md" className="w-full">
                เข้าสู่หน้าสำหรับครู
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="bg-surface border-b border-line px-4 py-3.5">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="xs" onClick={onBackToHome} title="กลับหน้าหลัก">
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
            <div>
              <h1 className="text-[15.5px] font-semibold text-ink">
                Teacher Dashboard · ผลวิจัยชั้นเรียน
              </h1>
              <p className="text-[12px] text-ink-2">
                {dataSource === 'cloud+local'
                  ? 'Google Sheets + สำรองในเครื่อง'
                  : 'ข้อมูลสำรองในเครื่อง (Local)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowSettings((v) => !v)}>
              <Settings className="h-3.5 w-3.5" />
              <span>ตั้งค่า Google Sheets</span>
            </Button>

            <Button variant="secondary" size="sm" onClick={() => void loadData()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => downloadCsv(filteredRecords)}
              disabled={filteredRecords.length === 0}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => downloadExcel(filteredRecords)}
              disabled={filteredRecords.length === 0}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Export Excel (.xlsx)</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 space-y-5">
        {showSettings && (
          <div className="rounded-[12px] bg-surface shadow-card p-5 space-y-3">
            <h2 className="text-[13.5px] font-semibold text-ink">
              ตั้งค่า Google Apps Script Web App URL
            </h2>
            <p className="text-[12px] text-ink-2">
              นำ URL ที่ได้จากการ Deploy ไฟล์{' '}
              <code className="bg-inset border border-line px-1 rounded">google-apps-script/Code.gs</code>{' '}
              มาวางเพื่อเชื่อมต่อกับ Google Sheets
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                value={gasUrlInput}
                onChange={(e) => setGasUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 min-w-[260px] rounded-[8px] border border-line bg-field px-3 py-2 text-[12px] font-mono shadow-inset-field focus:border-accent focus:bg-surface"
              />
              <Button variant="primary" size="sm" onClick={() => void handleSaveGasUrl()}>
                บันทึกและทดสอบ
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void handleSyncPending()}>
                <UploadCloud className="h-3.5 w-3.5" />
                <span>ซิงค์ข้อมูลที่ค้าง</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void handleCopyClassroomLink()}>
                <Link2 className="h-3.5 w-3.5" />
                <span>คัดลอกลิงก์ห้องเรียนให้นักเรียน</span>
              </Button>
            </div>
            {settingsMsg && <p className="text-[12px] font-medium text-accent-ink">{settingsMsg}</p>}
          </div>
        )}

        {statusWarning && (
          <div className="rounded-[10px] bg-orange-tint border border-line px-4 py-2.5 text-[12.5px] text-ink-2">
            {statusWarning}
          </div>
        )}

        {/* Summary Metrics Strip */}
        <div className="rounded-[12px] bg-surface shadow-card grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden">
          <div className="p-4">
            <p className="text-[12px] text-ink-2">จำนวนข้อมูล (N)</p>
            <p className="font-mono text-[22px] font-semibold tabular-nums text-ink mt-1">
              {summaryStats.totalSubmissions}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] text-ink-2">คะแนนเฉลี่ย (Mean ± SD)</p>
            <p className="font-mono text-[22px] font-semibold tabular-nums text-green mt-1">
              {summaryStats.meanScore}{' '}
              <span className="text-[13px] font-normal text-ink-3">± {summaryStats.sdScore}</span>
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] text-ink-2">ช่วงคะแนน (Min - Max)</p>
            <p className="font-mono text-[22px] font-semibold tabular-nums text-ink mt-1">
              {summaryStats.minScore}–{summaryStats.maxScore}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] text-ink-2">เวลาทำเฉลี่ย</p>
            <p className="font-mono text-[22px] font-semibold tabular-nums text-ink mt-1">
              {formatDuration(summaryStats.avgTimeSec)}
            </p>
          </div>
          <div className="p-4 col-span-2 lg:col-span-1">
            <p className="text-[12px] text-ink-2">พบการแจ้งเตือนทุจริต</p>
            <p className="font-mono text-[22px] font-semibold tabular-nums text-red mt-1">
              {summaryStats.flaggedCount}{' '}
              <span className="font-sans text-[12px] font-normal text-ink-2">
                คน (เฉลี่ย {summaryStats.avgCheatCount})
              </span>
            </p>
          </div>
        </div>

        {/* Filter Bar + Tab Switcher */}
        <div className="rounded-[12px] bg-surface shadow-card p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ / รหัสนักศึกษา..."
                className="rounded-[8px] border border-line bg-field pl-8 pr-3 py-1.5 text-[12.5px] shadow-inset-field focus:border-accent focus:bg-surface"
              />
            </div>

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'ALL' | GameMode)}
              className="rounded-[8px] border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink"
            >
              <option value="ALL">ทุกโหมด</option>
              <option value="test">แบบทดสอบ (Test)</option>
              <option value="practice">แบบฝึก (Practice)</option>
            </select>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-[8px] border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink"
            >
              <option value="ALL">ทุกชั้นเรียน</option>
              {availableClasses.map((cls) => (
                <option key={cls} value={cls}>
                  ชั้น {cls}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
              <input
                type="checkbox"
                checked={onlyFlagged}
                onChange={(e) => setOnlyFlagged(e.target.checked)}
                className="rounded border-line-strong accent-red"
              />
              <span>เฉพาะที่มีแจ้งเตือนทุจริต</span>
            </label>
          </div>

          <div className="flex rounded-full bg-inset border border-line p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('scores')}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                activeTab === 'scores'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              ตารางคะแนนนักเรียน
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('items')}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                activeTab === 'items' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
            >
              วิเคราะห์รายข้อ (30 ข้อ)
            </button>
          </div>
        </div>

        {/* Tables */}
        {activeTab === 'items' && (
          <div className="rounded-[12px] bg-surface shadow-card grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-line overflow-hidden">
            {phaseAnalysis.map((p) => (
              <div key={p.phase} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold text-ink">{p.phaseLabel}</p>
                  <p className="text-[11.5px] text-ink-2 mt-0.5">
                    ตอบถูก {p.correctCount} / {p.attemptCount} ครั้ง
                  </p>
                </div>
                <span className="font-mono text-[18px] font-semibold tabular-nums text-green">
                  {p.accuracyPercent}%
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-[12px] bg-surface shadow-card overflow-hidden">
          {activeTab === 'scores' ? (
            <RecordsTable
              columns={scoreColumns}
              rows={filteredRecords}
              rowKey={(r) => r.attemptId}
              emptyMessage="ยังไม่มีข้อมูลการส่งคะแนนตามเงื่อนไขที่เลือก"
            />
          ) : (
            <RecordsTable
              columns={itemColumns}
              rows={itemAnalysis}
              rowKey={(i) => String(i.questionId)}
            />
          )}
        </div>
      </main>

      {/* Detail Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-[14px] bg-surface shadow-overlay overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[15px] text-ink">
                  {selectedRecord.student.fullName} ({selectedRecord.student.studentId})
                </h3>
                <p className="text-[12px] text-ink-2">
                  ชั้น {selectedRecord.student.className} เลขที่ {selectedRecord.student.studentNumber}{' '}
                  · คะแนน {selectedRecord.score}/{selectedRecord.totalQuestions}
                </p>
              </div>
              <Button variant="secondary" size="xs" onClick={() => setSelectedRecord(null)}>
                ปิด
              </Button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-[12px] bg-inset">
              {selectedRecord.cheatSummary.logs.length > 0 && (
                <div className="rounded-[10px] border border-red/25 bg-red-tint p-3 space-y-1">
                  <p className="font-semibold text-red">บันทึกเวลาการทุจริต</p>
                  {selectedRecord.cheatSummary.logs.map((log, i) => (
                    <div key={i} className="text-ink font-mono text-[11.5px]">
                      [{new Date(log.timestamp).toLocaleTimeString('th-TH')}] {log.type}: {log.detail}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <p className="font-semibold text-ink text-[13px]">คำตอบรายข้อ</p>
                {selectedRecord.questionResults.map((qr, i) => (
                  <div
                    key={`${qr.questionId}-${i}`}
                    className="rounded-[10px] border border-line bg-surface p-3 space-y-1.5"
                  >
                    <div className="flex justify-between font-medium">
                      <span className="text-ink">
                        ข้อ #{qr.questionId} ({qr.topic})
                      </span>
                      <span className={qr.isCorrect ? 'text-green' : 'text-red'}>
                        {qr.isCorrect ? 'ถูกต้อง' : 'ผิด'}
                      </span>
                    </div>
                    <pre className="font-mono text-ink whitespace-pre-wrap break-all bg-field p-2 rounded-[6px] border border-line-soft">
                      {qr.submittedSql || '(ไม่ได้กรอกคำสั่ง)'}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
