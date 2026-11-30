import { afterAll, describe, expect, it } from 'vitest';
import { QUESTIONS } from '../data/questions';
import {
  executeSelectQuery,
  gradeStudentQuery,
  resetShopDatabaseForTests,
  validateReadOnlySql,
} from './sqlEngine';

afterAll(() => {
  resetShopDatabaseForTests();
});

describe('SQL Engine & 30-Question Bank Verification', () => {
  it('has exactly 30 questions in the question bank', () => {
    expect(QUESTIONS).toHaveLength(30);
    const ids = new Set(QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(30);
  });

  it('rejects non-SELECT and mutating SQL statements', () => {
    expect(validateReadOnlySql('').valid).toBe(false);
    expect(validateReadOnlySql('DELETE FROM products;').valid).toBe(false);
    expect(validateReadOnlySql('DROP TABLE orders;').valid).toBe(false);
    expect(validateReadOnlySql("INSERT INTO categories VALUES (99, 'Test');").valid).toBe(false);
    expect(validateReadOnlySql('SELECT * FROM products; SELECT * FROM orders;').valid).toBe(false);
    expect(validateReadOnlySql('SELECT * FROM products;').valid).toBe(true);
  });

  it('passes all 30 expectedSql queries against the shop SQLite database', async () => {
    for (const q of QUESTIONS) {
      const exec = await executeSelectQuery(q.expectedSql);
      expect(exec.ok, `Question #${q.id} failed to execute: ${exec.errorMessage}`).toBe(true);
      expect(exec.result?.rows.length, `Question #${q.id} returned 0 rows`).toBeGreaterThan(0);

      const grade = await gradeStudentQuery(q.expectedSql, q);
      expect(grade.isCorrect, `Question #${q.id} failed self-grade: ${grade.feedback}`).toBe(true);
    }
  });

  it('accepts valid alternative SQL syntax and omits unrequested alias penalties', async () => {
    // Q9 accepts >= AND <= instead of BETWEEN
    const q9 = QUESTIONS.find((q) => q.id === 9)!;
    const alt9 = await gradeStudentQuery(
      'SELECT product_name, price FROM products WHERE price >= 30 AND price <= 50',
      q9
    );
    expect(alt9.isCorrect).toBe(true);

    // Q18 accepts COUNT(*) without AS alias
    const q18 = QUESTIONS.find((q) => q.id === 18)!;
    const alt18 = await gradeStudentQuery('SELECT COUNT(*) FROM products', q18);
    expect(alt18.isCorrect).toBe(true);

    // Q7 accepts iOS/iPadOS curly smart quotes around string literals
    const q7 = QUESTIONS.find((q) => q.id === 7)!;
    const iosSmartQuotes = await gradeStudentQuery(
      'SELECT customer_name, city FROM customers WHERE member_tier = ‘Gold’;',
      q7
    );
    expect(iosSmartQuotes.isCorrect).toBe(true);
  });

  it('enforces row order when orderMatters is true and enforces requiredKeywords', async () => {
    // Q13 expects ORDER BY price DESC
    const q13 = QUESTIONS.find((q) => q.id === 13)!;
    const wrongOrder = await gradeStudentQuery(
      'SELECT product_name, price FROM products ORDER BY price ASC;',
      q13
    );
    expect(wrongOrder.isCorrect).toBe(false);

    // Q27 requires JOIN
    const q27 = QUESTIONS.find((q) => q.id === 27)!;
    const missingJoin = await gradeStudentQuery(
      'SELECT product_name, category_name FROM products, categories WHERE products.category_id = categories.category_id;',
      q27
    );
    expect(missingJoin.isCorrect).toBe(false);
  });
});
