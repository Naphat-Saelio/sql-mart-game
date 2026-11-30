import { afterAll, describe, expect, it } from 'vitest';
import { QUESTIONS } from '../data/questions';
import {
  executeSelectQuery,
  gradeStudentQuery,
  resetShopDatabaseForTests,
  validateAllowedSql,
} from './sqlEngine';

afterAll(() => {
  resetShopDatabaseForTests();
});

describe('Cafe SQL Engine & 30-Question Phased Bank', () => {
  it('has 30 questions distributed 15 (Phase 1) / 12 (Phase 2) / 3 (Phase 3)', () => {
    expect(QUESTIONS).toHaveLength(30);
    expect(QUESTIONS.filter((q) => q.phase === 1)).toHaveLength(15);
    expect(QUESTIONS.filter((q) => q.phase === 2)).toHaveLength(12);
    expect(QUESTIONS.filter((q) => q.phase === 3)).toHaveLength(3);
  });

  it('allows SELECT, UPDATE, DELETE while blocking DROP/INSERT/multi-statement', () => {
    expect(validateAllowedSql('').valid).toBe(false);
    expect(validateAllowedSql('DROP TABLE menus;').valid).toBe(false);
    expect(validateAllowedSql("INSERT INTO categories VALUES (99, 'Test');").valid).toBe(false);
    expect(validateAllowedSql('SELECT * FROM menus; SELECT * FROM categories;').valid).toBe(false);
    expect(validateAllowedSql('SELECT * FROM menus;').queryKind).toBe('SELECT');
    expect(validateAllowedSql('UPDATE menus SET stock = 20 WHERE menu_id = 105;').queryKind).toBe(
      'UPDATE'
    );
    expect(validateAllowedSql("DELETE FROM menus WHERE status = 'ยกเลิก';").queryKind).toBe(
      'DELETE'
    );
  });

  it('passes all 30 expectedSql queries against the cafe SQLite database', async () => {
    for (const q of QUESTIONS) {
      const exec = await executeSelectQuery(q.expectedSql);
      expect(exec.ok, `Question #${q.id} failed to execute: ${exec.errorMessage}`).toBe(true);
      if (q.queryKind === 'SELECT') {
        expect(exec.result?.rows.length, `Question #${q.id} returned 0 rows`).toBeGreaterThan(0);
      } else {
        expect(exec.modifiedRows, `Question #${q.id} modified 0 rows`).toBeGreaterThan(0);
      }

      const grade = await gradeStudentQuery(q.expectedSql, q);
      expect(grade.isCorrect, `Question #${q.id} failed self-grade: ${grade.feedback}`).toBe(true);
    }
  });

  it('rejects UPDATE/DELETE without WHERE and keeps subsequent queries isolated', async () => {
    const q22 = QUESTIONS.find((q) => q.id === 22)!; // UPDATE stock = 20 WHERE menu_id = 105
    const forgotWhere = await gradeStudentQuery('UPDATE menus SET stock = 20;', q22);
    expect(forgotWhere.isCorrect).toBe(false);
    expect(forgotWhere.feedback).toContain('WHERE');

    // Subsequent valid query must still pass cleanly on fresh snapshot
    const validAfter = await gradeStudentQuery(
      'UPDATE menus SET stock = 20 WHERE menu_id = 105;',
      q22
    );
    expect(validAfter.isCorrect).toBe(true);
  });

  it('accepts iOS smart quotes and alternative valid SQL syntax', async () => {
    const q7 = QUESTIONS.find((q) => q.id === 7)!;
    const iosQuotes = await gradeStudentQuery(
      'SELECT menu_name, price FROM menus WHERE status = ‘พร้อมขาย’;',
      q7
    );
    expect(iosQuotes.isCorrect).toBe(true);

    const q28 = QUESTIONS.find((q) => q.id === 28)!;
    const noAlias = await gradeStudentQuery(
      'SELECT category_id, COUNT(*) FROM menus GROUP BY category_id;',
      q28
    );
    expect(noAlias.isCorrect).toBe(true);
  });
});
