import React, { useState } from 'react';
import { Coffee } from 'lucide-react';
import type { GameMode, PracticePhaseFilter, StudentProfile } from '../types/game';
import { Button } from './ui/Button';

interface StudentRegistrationModalProps {
  initialProfile?: StudentProfile;
  onStartGame: (
    profile: StudentProfile,
    mode: GameMode,
    enterFullscreen: boolean,
    practicePhase: PracticePhaseFilter
  ) => void;
  onOpenTeacherDashboard: () => void;
}

export const StudentRegistrationModal: React.FC<StudentRegistrationModalProps> = ({
  initialProfile,
  onStartGame,
  onOpenTeacherDashboard,
}) => {
  const [fullName, setFullName] = useState(initialProfile?.fullName ?? '');
  const [studentId, setStudentId] = useState(initialProfile?.studentId ?? '');
  const [className, setClassName] = useState(initialProfile?.className ?? '');
  const [studentNumber, setStudentNumber] = useState(initialProfile?.studentNumber ?? '');
  const [mode, setMode] = useState<GameMode>('practice');
  const [practicePhase, setPracticePhase] = useState<PracticePhaseFilter>('ALL');
  const supportsFullscreen =
    typeof document !== 'undefined' &&
    typeof document.documentElement?.requestFullscreen === 'function';
  const [wantFullscreen, setWantFullscreen] = useState(supportsFullscreen);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !studentId.trim() || !className.trim() || !studentNumber.trim()) {
      setError('กรุณากรอกข้อมูลผู้เรียนให้ครบทุกช่องก่อนเริ่ม');
      return;
    }
    setError(null);
    onStartGame(
      {
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        className: className.trim(),
        studentNumber: studentNumber.trim(),
      },
      mode,
      mode === 'test' && wantFullscreen,
      practicePhase
    );
  };

  const practiceQuestionCountLabel =
    practicePhase === 1
      ? '15 ข้อ (ระยะ 1)'
      : practicePhase === 2
      ? '12 ข้อ (ระยะ 2)'
      : practicePhase === 3
      ? '3 ข้อ (ระยะ 3)'
      : 'สุ่ม 10 ข้อ';

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[580px] rounded-[14px] bg-surface shadow-raised overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-line bg-surface">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-[8px] bg-ink text-surface flex items-center justify-center shrink-0">
              <Coffee className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-[16px] font-semibold tracking-tight text-ink">SQL Cafe</h1>
              <p className="text-[12.5px] text-ink-2">
                เกมสวมบทบาทเจ้าของร้านคาเฟ่ เพื่อฝึกคำสั่ง SQL ระดับ ปวช.1
              </p>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={onOpenTeacherDashboard}>
            สำหรับครู
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Student Profile Section */}
          <div className="space-y-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[13px] font-semibold text-ink">ข้อมูลผู้เรียน</h2>
              <span className="text-[12px] text-ink-3">ใช้บันทึกผลคะแนน</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-medium text-ink-2 mb-1.5">
                  ชื่อ - นามสกุล
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="เช่น นายสมชาย ใจดี"
                  className="w-full rounded-[8px] border border-line bg-field px-3 py-2 text-[16px] sm:text-[13.5px] text-ink placeholder:text-ink-3 shadow-inset-field transition focus:border-accent focus:bg-surface"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-2 mb-1.5">
                  เลขรหัสนักศึกษา
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="เช่น 6720204001"
                  className="w-full rounded-[8px] border border-line bg-field px-3 py-2 font-mono text-[16px] sm:text-[13px] text-ink placeholder:text-ink-3 shadow-inset-field transition focus:border-accent focus:bg-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-ink-2 mb-1.5">ชั้น</label>
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="เช่น ปวช.1/1"
                    className="w-full rounded-[8px] border border-line bg-field px-3 py-2 text-[16px] sm:text-[13.5px] text-ink placeholder:text-ink-3 shadow-inset-field transition focus:border-accent focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink-2 mb-1.5">เลขที่</label>
                  <input
                    type="text"
                    value={studentNumber}
                    onChange={(e) => setStudentNumber(e.target.value)}
                    placeholder="เช่น 12"
                    className="w-full rounded-[8px] border border-line bg-field px-3 py-2 font-mono text-[16px] sm:text-[13px] text-ink placeholder:text-ink-3 shadow-inset-field transition focus:border-accent focus:bg-surface"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-line-soft" />

          {/* Mode Selection */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[13px] font-semibold text-ink">รูปแบบการเล่น</h2>
              <span className="text-[12px] text-ink-3">คลังโจทย์ 3 ระยะ (30 ข้อ)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`text-left rounded-[10px] p-3.5 transition border ${
                  mode === 'practice'
                    ? 'border-accent bg-accent-tint/70 shadow-xs'
                    : 'border-line bg-surface hover:bg-hover'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[13.5px] font-semibold text-ink">โหมดแบบฝึก</span>
                  <span
                    className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
                      mode === 'practice' ? 'border-accent bg-accent' : 'border-line-strong'
                    }`}
                  >
                    {mode === 'practice' && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <p className="text-[12px] text-ink-2 leading-relaxed">
                  เลือกฝึกตามระยะที่ 1–3 หรือสุ่มรวมได้ มีคำใบ้และดูเฉลยได้
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('test')}
                className={`text-left rounded-[10px] p-3.5 transition border ${
                  mode === 'test'
                    ? 'border-orange bg-orange-tint/80 shadow-xs'
                    : 'border-line bg-surface hover:bg-hover'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[13.5px] font-semibold text-ink">โหมดแบบทดสอบ</span>
                  <span
                    className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
                      mode === 'test' ? 'border-orange bg-orange' : 'border-line-strong'
                    }`}
                  >
                    {mode === 'test' && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <p className="text-[12px] text-ink-2 leading-relaxed">
                  สุ่มครบ 3 ระยะ 10 ข้อ (5+4+1) จับเวลา 1 ชั่วโมง พร้อมระบบกันทุจริต
                </p>
              </button>
            </div>
          </div>

          {/* Practice Phase Picker */}
          {mode === 'practice' && (
            <div className="rounded-[10px] bg-inset border border-line p-3.5 space-y-2">
              <p className="text-[12px] font-semibold text-ink">เลือกระยะที่ต้องการฝึก</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'สุ่มรวม 10 ข้อ' },
                    { id: 1, label: 'ระยะ 1 (15 ข้อ)' },
                    { id: 2, label: 'ระยะ 2 (12 ข้อ)' },
                    { id: 3, label: 'ระยะ 3 (3 ข้อ)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={String(item.id)}
                    type="button"
                    onClick={() => setPracticePhase(item.id)}
                    className={`rounded-[8px] px-2.5 py-2 text-[12px] font-medium border transition ${
                      practicePhase === item.id
                        ? 'border-accent bg-surface text-accent-ink shadow-xs'
                        : 'border-line bg-surface/60 text-ink-2 hover:bg-surface hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Test Mode Conditions */}
          {mode === 'test' && (
            <div className="rounded-[10px] bg-orange-tint border border-line p-3.5 space-y-2 text-[12px] text-ink-2">
              <p className="font-semibold text-ink">กติกาโหมดแบบทดสอบ</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>สุ่มข้อสอบแบ่งสัดส่วน 10 ข้อ (ระยะที่ 1 = 5 ข้อ, ระยะที่ 2 = 4 ข้อ, ระยะที่ 3 = 1 ข้อ)</li>
                <li>ทำทีละข้อ เมื่อส่งคำตอบข้อนั้นแล้วจะไม่สามารถย้อนกลับมาแก้ไขได้</li>
                <li>ห้ามสลับแท็บ เปลี่ยนหน้าต่าง คัดลอก/วาง คลิกขวา หรือเปิด DevTools ระบบจะแจ้งเตือนและบันทึกจำนวนครั้ง</li>
                <li>เวลาสอบ 1 ชั่วโมง (60 นาที) เมื่อหมดเวลาระบบจะส่งคำตอบให้อัตโนมัติ</li>
              </ul>
              {supportsFullscreen && (
                <label className="flex items-center gap-2 pt-1 font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={wantFullscreen}
                    onChange={(e) => setWantFullscreen(e.target.checked)}
                    className="rounded border-line-strong accent-ink"
                  />
                  <span>เปิดโหมดเต็มจออัตโนมัติเมื่อเริ่มทำแบบทดสอบ</span>
                </label>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-[8px] bg-red-tint border border-red/25 px-3 py-2 text-[12.5px] font-medium text-red">
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" size="md" className="w-full py-3">
            {mode === 'test'
              ? 'เริ่มทำแบบทดสอบ (10 ข้อ · 1 ชั่วโมง)'
              : `เริ่มฝึกปฏิบัติ (${practiceQuestionCountLabel})`}
          </Button>
        </form>
      </div>
    </div>
  );
};
