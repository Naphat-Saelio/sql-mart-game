import type { GameSubmissionRecord } from '../types/game';

const LOCAL_STORAGE_RECORDS_KEY = 'sql_mart_submissions_v1';
const LOCAL_STORAGE_GAS_URL_KEY = 'sql_mart_apps_script_url_v1';

export function getAppsScriptUrl(): string {
  if (typeof window !== 'undefined') {
    const override = window.localStorage.getItem(LOCAL_STORAGE_GAS_URL_KEY);
    if (override !== null && override.trim() !== '') {
      return override.trim();
    }
  }
  const envUrl = import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined;
  return envUrl?.trim() ?? '';
}

export function setAppsScriptUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (!trimmed) {
    window.localStorage.removeItem(LOCAL_STORAGE_GAS_URL_KEY);
  } else {
    window.localStorage.setItem(LOCAL_STORAGE_GAS_URL_KEY, trimmed);
  }
}

export function applyGasUrlFromQueryParam(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const gas = params.get('gas')?.trim();
    if (!gas || !/^https:\/\//i.test(gas)) {
      return false;
    }
    setAppsScriptUrl(gas);
    params.delete('gas');
    const remaining = params.toString();
    const nextUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);
    return true;
  } catch {
    return false;
  }
}

export function buildClassroomShareUrl(gasUrl: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href.split('?')[0]);
  if (gasUrl.trim()) {
    url.searchParams.set('gas', gasUrl.trim());
  }
  return url.toString();
}

export function getTeacherPin(): string {
  const envPin = import.meta.env.VITE_TEACHER_PIN as string | undefined;
  return envPin?.trim() || '2569';
}

export function getLocalSubmissions(): GameSubmissionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GameSubmissionRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalSubmissions(records: GameSubmissionRecord[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_STORAGE_RECORDS_KEY, JSON.stringify(records));
}

export function saveRecordLocally(record: GameSubmissionRecord): void {
  const existing = getLocalSubmissions();
  const idx = existing.findIndex((r) => r.attemptId === record.attemptId);
  if (idx >= 0) {
    existing[idx] = record;
  } else {
    existing.unshift(record);
  }
  saveLocalSubmissions(existing);
}

export function clearLocalSubmissions(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(LOCAL_STORAGE_RECORDS_KEY);
}

export async function postSubmissionToAppsScript(
  record: GameSubmissionRecord
): Promise<{ synced: boolean; error?: string }> {
  const url = getAppsScriptUrl();
  if (!url) {
    saveRecordLocally({ ...record, syncedToSheet: false });
    return { synced: false, error: 'ยังไม่ได้ตั้งค่า Google Apps Script URL (บันทึกไว้ในเครื่องแล้ว)' };
  }

  try {
    // Use text/plain to prevent CORS preflight against Google Apps Script Web App
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(record),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as { ok?: boolean; error?: string };
    if (!data.ok) {
      throw new Error(data.error || 'Apps Script returned error');
    }

    saveRecordLocally({ ...record, syncedToSheet: true });
    return { synced: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    saveRecordLocally({ ...record, syncedToSheet: false });
    return { synced: false, error: `ส่งเข้า Google Sheets ไม่สำเร็จ (${message}) — บันทึกสำรองในเครื่องไว้แล้ว` };
  }
}

export async function syncPendingLocalRecords(): Promise<{ syncedCount: number; failedCount: number }> {
  const locals = getLocalSubmissions();
  const pending = locals.filter((r) => !r.syncedToSheet);
  let syncedCount = 0;
  let failedCount = 0;

  for (const record of pending) {
    const res = await postSubmissionToAppsScript(record);
    if (res.synced) {
      syncedCount += 1;
    } else {
      failedCount += 1;
    }
  }

  return { syncedCount, failedCount };
}

export async function fetchAllSubmissionsForTeacher(): Promise<{
  records: GameSubmissionRecord[];
  source: 'cloud+local' | 'local';
  warning?: string;
}> {
  const localRecords = getLocalSubmissions();
  const url = getAppsScriptUrl();

  if (!url) {
    return {
      records: localRecords,
      source: 'local',
      warning: 'กำลังแสดงข้อมูลจากเครื่องนี้เท่านั้น (ยังไม่ได้ตั้งค่า Google Apps Script URL)',
    };
  }

  try {
    const separator = url.includes('?') ? '&' : '?';
    const response = await fetch(`${url}${separator}action=list`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      ok?: boolean;
      records?: GameSubmissionRecord[];
      error?: string;
    };
    if (!data.ok || !Array.isArray(data.records)) {
      throw new Error(data.error || 'Invalid response format');
    }

    // Merge remote records with any unsynced local records by attemptId
    const mergedMap = new Map<string, GameSubmissionRecord>();
    for (const r of data.records) {
      mergedMap.set(r.attemptId, { ...r, syncedToSheet: true });
    }
    for (const r of localRecords) {
      if (!mergedMap.has(r.attemptId)) {
        mergedMap.set(r.attemptId, r);
      }
    }

    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      b.submittedAt.localeCompare(a.submittedAt)
    );
    return { records: merged, source: 'cloud+local' };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      records: localRecords,
      source: 'local',
      warning: `ไม่สามารถดึงข้อมูลจาก Google Sheets (${message}) กำลังแสดงข้อมูลสำรองในเครื่อง`,
    };
  }
}

export async function pingAppsScript(urlToTest: string): Promise<{ ok: boolean; message: string }> {
  const trimmed = urlToTest.trim();
  if (!trimmed) {
    return { ok: false, message: 'กรุณากรอก URL ก่อนทดสอบ' };
  }
  try {
    const separator = trimmed.includes('?') ? '&' : '?';
    const res = await fetch(`${trimmed}${separator}action=ping`);
    if (!res.ok) {
      return { ok: false, message: `เชื่อมต่อไม่ได้ (HTTP ${res.status})` };
    }
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (data.ok) {
      return { ok: true, message: data.message ?? 'เชื่อมต่อ Google Apps Script สำเร็จ!' };
    }
    return { ok: false, message: 'Apps Script ตอบกลับไม่ถูกต้อง' };
  } catch (err) {
    return {
      ok: false,
      message: `เกิดข้อผิดพลาดในการเชื่อมต่อ: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
