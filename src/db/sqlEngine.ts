import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { SHOP_SCHEMA_SQL } from './shopSchema';
import type {
  GradeQueryResponse,
  QueryResultTable,
  Question,
  SqlExecutionResponse,
} from '../types/game';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let dbInstance: Database | null = null;

function getSqlModule(): Promise<SqlJsStatic> {
  if (sqlModulePromise) {
    return sqlModulePromise;
  }
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  const promise = initSqlJs(
    isBrowser
      ? {
          locateFile: (file: string) => `./${file}`,
        }
      : undefined
  );
  sqlModulePromise = promise;
  return promise;
}

export async function getShopDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }
  const SQL = await getSqlModule();
  const db = new SQL.Database();
  db.run(SHOP_SCHEMA_SQL);
  dbInstance = db;
  return db;
}

export function resetShopDatabaseForTests(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Normalize curly smart quotes and non-breaking spaces commonly inserted by iOS/iPadOS keyboards.
 */
export function normalizeSqlInput(sql: string): string {
  return sql
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\u00A0/g, ' ');
}

/**
 * Strip SQL comments and string literals to safely inspect SQL keywords.
 */
function stripLiteralsAndComments(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'([^']|'')*'/g, "''")
    .replace(/"([^"]|"")*"/g, '""');
}

const FORBIDDEN_KEYWORDS = [
  'INSERT',
  'UPDATE',
  'DELETE',
  'DROP',
  'ALTER',
  'CREATE',
  'REPLACE',
  'TRUNCATE',
  'ATTACH',
  'DETACH',
  'PRAGMA',
  'VACUUM',
];

export function validateReadOnlySql(sql: string): { valid: boolean; reason?: string } {
  const trimmed = sql.trim();
  if (!trimmed) {
    return { valid: false, reason: 'กรุณาพิมพ์คำสั่ง SQL ก่อนกดรัน' };
  }

  const cleaned = stripLiteralsAndComments(trimmed).trim();
  if (!cleaned) {
    return { valid: false, reason: 'ไม่พบคำสั่ง SQL ที่ใช้งานได้' };
  }

  // Disallow multiple statements separated by semicolons
  const withoutTrailingSemicolon = cleaned.replace(/;+\s*$/, '');
  if (withoutTrailingSemicolon.includes(';')) {
    return {
      valid: false,
      reason: 'อนุญาตให้รันคำสั่ง SQL ครั้งละ 1 คำสั่งเท่านั้น (กรุณาไม่ใส่เครื่องหมาย ; คั่นหลายคำสั่ง)',
    };
  }

  for (const kw of FORBIDDEN_KEYWORDS) {
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    if (regex.test(withoutTrailingSemicolon)) {
      return {
        valid: false,
        reason: `เกมนี้เน้นการสืบค้นข้อมูล (Query) ไม่อนุญาตให้ใช้คำสั่ง ${kw}`,
      };
    }
  }

  if (!/^(SELECT|WITH)\b/i.test(withoutTrailingSemicolon)) {
    return {
      valid: false,
      reason: 'คำสั่งต้องเริ่มต้นด้วย SELECT (หรือ WITH)',
    };
  }

  return { valid: true };
}

function translateSqliteError(rawMessage: string): string {
  if (/no such table:\s*(\S+)/i.test(rawMessage)) {
    const match = rawMessage.match(/no such table:\s*(\S+)/i);
    return `ไม่พบตารางชื่อ "${match?.[1] ?? ''}" กรุณาตรวจสอบชื่อตารางใน Schema ร้านค้า`;
  }
  if (/no such column:\s*(\S+)/i.test(rawMessage)) {
    const match = rawMessage.match(/no such column:\s*(\S+)/i);
    return `ไม่พบคอลัมน์ชื่อ "${match?.[1] ?? ''}" กรุณาตรวจสอบตัวสะกดของชื่อคอลัมน์`;
  }
  if (/ambiguous column name:\s*(\S+)/i.test(rawMessage)) {
    const match = rawMessage.match(/ambiguous column name:\s*(\S+)/i);
    return `คอลัมน์ "${match?.[1] ?? ''}" ซ้ำกันในหลายตาราง กรุณาระบุชื่อตารางนำหน้า เช่น products.${match?.[1] ?? ''}`;
  }
  if (/syntax error/i.test(rawMessage)) {
    return `ไวยากรณ์ SQL ไม่ถูกต้อง (${rawMessage}) — ลองตรวจดูเครื่องหมายลูกน้ำ (,), วงเล็บ, หรือคำสำคัญ`;
  }
  if (/misuse of aggregate/i.test(rawMessage)) {
    return 'ใช้ฟังก์ชันสรุปผล (เช่น COUNT, SUM, AVG) ไม่ถูกต้อง อาจต้องใช้ร่วมกับ GROUP BY หรือ HAVING';
  }
  return `เกิดข้อผิดพลาด SQL: ${rawMessage}`;
}

export async function executeSelectQuery(sql: string): Promise<SqlExecutionResponse> {
  const normalizedSql = normalizeSqlInput(sql);
  const validation = validateReadOnlySql(normalizedSql);
  if (!validation.valid) {
    return { ok: false, errorMessage: validation.reason };
  }

  try {
    const db = await getShopDatabase();
    const execResults = db.exec(normalizedSql);
    if (execResults.length === 0) {
      // Query ran cleanly but returned 0 rows; get column names via prepare()
      const stmt = db.prepare(normalizedSql);
      const columns = stmt.getColumnNames();
      stmt.free();
      return {
        ok: true,
        result: {
          columns,
          rows: [],
        },
      };
    }

    const first = execResults[0];
    return {
      ok: true,
      result: {
        columns: first.columns,
        rows: first.values as (string | number | null)[][],
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      errorMessage: translateSqliteError(message),
    };
  }
}

function normalizeCell(val: string | number | null): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') {
    // Round floating noise to 4 decimal places for fair AVG comparisons
    return `N:${Number(val.toFixed(4))}`;
  }
  return `S:${String(val)}`;
}

function serializeRow(row: (string | number | null)[]): string {
  return JSON.stringify(row.map(normalizeCell));
}

function compareResultTables(
  student: QueryResultTable,
  expected: QueryResultTable,
  orderMatters: boolean
): { match: boolean; reason?: string } {
  if (student.columns.length !== expected.columns.length) {
    return {
      match: false,
      reason: `จำนวนคอลัมน์ไม่ตรงตามโจทย์ (ได้ ${student.columns.length} คอลัมน์ แต่โจทย์ต้องการ ${expected.columns.length} คอลัมน์)`,
    };
  }

  if (student.rows.length !== expected.rows.length) {
    return {
      match: false,
      reason: `จำนวนแถวข้อมูลไม่ตรงตามโจทย์ (ได้ ${student.rows.length} แถว แต่ควรได้ ${expected.rows.length} แถว)`,
    };
  }

  const studentRows = student.rows.map(serializeRow);
  const expectedRows = expected.rows.map(serializeRow);

  if (orderMatters) {
    for (let i = 0; i < expectedRows.length; i++) {
      if (studentRows[i] !== expectedRows[i]) {
        return {
          match: false,
          reason: 'ข้อมูลหรือลำดับการจัดเรียงยังไม่ตรงตามที่โจทย์กำหนด (ตรวจสอบเงื่อนไข WHERE หรือ ORDER BY)',
        };
      }
    }
    return { match: true };
  }

  const sortedStudent = [...studentRows].sort();
  const sortedExpected = [...expectedRows].sort();
  for (let i = 0; i < sortedExpected.length; i++) {
    if (sortedStudent[i] !== sortedExpected[i]) {
      return {
        match: false,
        reason: 'ผลลัพธ์ข้อมูลยังไม่ตรงตามโจทย์ ลองตรวจสอบคอลัมน์หรือเงื่อนไขการกรองอีกครั้ง',
      };
    }
  }

  return { match: true };
}

export async function gradeStudentQuery(
  studentSql: string,
  question: Question
): Promise<GradeQueryResponse> {
  const normalizedStudentSql = normalizeSqlInput(studentSql);
  const studentExec = await executeSelectQuery(normalizedStudentSql);
  if (!studentExec.ok || !studentExec.result) {
    return {
      ok: false,
      isCorrect: false,
      feedback: studentExec.errorMessage ?? 'ไม่สามารถรันคำสั่ง SQL ได้',
      errorMessage: studentExec.errorMessage,
    };
  }

  if (question.requiredKeywords && question.requiredKeywords.length > 0) {
    const cleanedSql = stripLiteralsAndComments(normalizedStudentSql);
    for (const kw of question.requiredKeywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (!regex.test(cleanedSql)) {
        return {
          ok: true,
          isCorrect: false,
          studentResult: studentExec.result,
          feedback: `ผลลัพธ์รันผ่าน แต่โจทย์ข้อนี้ต้องการให้ฝึกใช้คำสั่ง "${kw}" ด้วย`,
        };
      }
    }
  }

  const expectedExec = await executeSelectQuery(question.expectedSql);
  if (!expectedExec.ok || !expectedExec.result) {
    return {
      ok: false,
      isCorrect: false,
      feedback: 'เกิดข้อผิดพลาดภายในคลังข้อสอบ',
      errorMessage: expectedExec.errorMessage,
    };
  }

  const comparison = compareResultTables(
    studentExec.result,
    expectedExec.result,
    question.orderMatters
  );

  if (!comparison.match) {
    return {
      ok: true,
      isCorrect: false,
      studentResult: studentExec.result,
      expectedResult: expectedExec.result,
      feedback: comparison.reason ?? 'คำตอบยังไม่ถูกต้อง',
    };
  }

  return {
    ok: true,
    isCorrect: true,
    studentResult: studentExec.result,
    expectedResult: expectedExec.result,
    feedback: 'ยอดเยี่ยม! คำสั่ง SQL ถูกต้อง ข้อมูลตรงตามความต้องการของร้านค้า',
  };
}
