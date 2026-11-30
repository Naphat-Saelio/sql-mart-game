import * as XLSX from 'xlsx';
import type { GameSubmissionRecord } from '../types/game';
import { formatDuration } from './questionPicker';
import { computeItemAnalysis } from './researchStats';

export interface ExportStudentRow {
  ลำดับ: number;
  วันที่เวลาส่ง: string;
  โหมด: string;
  รหัสนักศึกษา: string;
  'ชื่อ - นามสกุล': string;
  ชั้น: string;
  เลขที่: string;
  จำนวนข้อที่ถูก: number;
  คะแนนเต็ม: number;
  'เวลาที่ทำไป (วินาที)': number;
  'เวลาที่ทำไป (นาที:วินาที)': string;
  เปลี่ยนจอ_สลับแท็บ: number;
  คัดลอก_วาง: number;
  คลิกขวา_DevTools: number;
  ออกจากเต็มจอ: number;
  รวมเหตุการณ์ทุจริต: number;
}

export function buildStudentExportRows(records: GameSubmissionRecord[]): ExportStudentRow[] {
  return records.map((r, index) => ({
    ลำดับ: index + 1,
    วันที่เวลาส่ง: r.submittedAt,
    โหมด: r.mode === 'test' ? 'แบบทดสอบ' : 'แบบฝึก',
    รหัสนักศึกษา: r.student.studentId,
    'ชื่อ - นามสกุล': r.student.fullName,
    ชั้น: r.student.className,
    เลขที่: r.student.studentNumber,
    จำนวนข้อที่ถูก: r.score,
    คะแนนเต็ม: r.totalQuestions,
    'เวลาที่ทำไป (วินาที)': r.timeSpentSec,
    'เวลาที่ทำไป (นาที:วินาที)': formatDuration(r.timeSpentSec),
    เปลี่ยนจอ_สลับแท็บ: r.cheatSummary.tabSwitchCount,
    คัดลอก_วาง: r.cheatSummary.copyPasteCount,
    คลิกขวา_DevTools: r.cheatSummary.rightClickDevtoolsCount,
    ออกจากเต็มจอ: r.cheatSummary.fullscreenExitCount,
    รวมเหตุการณ์ทุจริต: r.cheatSummary.totalCheatCount,
  }));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(records: GameSubmissionRecord[]): string {
  const rows = buildStudentExportRows(records);
  if (rows.length === 0) {
    return '\uFEFF';
  }
  const headers = Object.keys(rows[0]) as (keyof ExportStudentRow)[];
  const lines = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];
  // Add UTF-8 BOM so Thai renders cleanly in Microsoft Excel
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadCsv(records: GameSubmissionRecord[], filenamePrefix = 'sql-mart-scores'): void {
  const csv = buildCsvContent(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `${filenamePrefix}-${dateTag}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function downloadExcel(
  records: GameSubmissionRecord[],
  filenamePrefix = 'sql-mart-research'
): void {
  const studentRows = buildStudentExportRows(records);
  const itemRows = computeItemAnalysis(records).map((item) => ({
    ข้อที่: item.questionId,
    หมวดหมู่: item.topicLabel,
    โจทย์: item.prompt,
    จำนวนผู้ทำ: item.attemptCount,
    จำนวนผู้ตอบถูก: item.correctCount,
    'ร้อยละความถูกต้อง (%)': item.accuracyPercent,
  }));

  const workbook = XLSX.utils.book_new();
  const studentSheet = XLSX.utils.json_to_sheet(studentRows);
  const itemSheet = XLSX.utils.json_to_sheet(itemRows);

  XLSX.utils.book_append_sheet(workbook, studentSheet, 'Student_Scores');
  XLSX.utils.book_append_sheet(workbook, itemSheet, 'Item_Analysis');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}-${dateTag}.xlsx`);
}
