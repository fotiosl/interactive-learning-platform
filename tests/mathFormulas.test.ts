import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GENERAL_MATH_FORMULA_CATEGORIES,
  insertFormulaAtCursor,
} from '../src/lib/mathFormulas.ts';

describe('mathFormulas catalog and insertion', () => {
  it('contains only symbolic general formulas without Unicode minus or empty fields', () => {
    assert.ok(GENERAL_MATH_FORMULA_CATEGORIES.length > 0);
    for (const group of GENERAL_MATH_FORMULA_CATEGORIES) {
      assert.ok(group.category.trim().length > 0);
      assert.ok(group.items.length > 0);
      for (const item of group.items) {
        assert.ok(item.label.trim().length > 0);
        assert.ok(item.formula.trim().length > 0);
        assert.equal(
          item.formula.includes('\u2212'),
          false,
          `Formula "${item.formula}" should use ASCII '-' rather than Unicode minus`
        );
      }
    }
  });

  it('inserts into an empty or whitespace scratchpad cleanly', () => {
    assert.deepEqual(insertFormulaAtCursor('', 'c = √(a² + b²)'), {
      nextValue: 'c = √(a² + b²)',
      nextCursor: 14,
    });
    assert.deepEqual(insertFormulaAtCursor('   \n  ', 'a² + b² = c²'), {
      nextValue: 'a² + b² = c²',
      nextCursor: 12,
    });
  });

  it('appends on a new line when unfocused and existing notes do not end with newline', () => {
    const res = insertFormulaAtCursor('Gegeben: a = 5 cm', 'c = √(a² + b²)');
    assert.equal(res.nextValue, 'Gegeben: a = 5 cm\nc = √(a² + b²)');
    assert.equal(res.nextCursor, res.nextValue.length);
  });

  it('does not double newline when unfocused notes already end with newline', () => {
    const res = insertFormulaAtCursor('Schritt 1:\n', 'A = (g · h) : 2');
    assert.equal(res.nextValue, 'Schritt 1:\nA = (g · h) : 2');
    assert.equal(res.nextCursor, res.nextValue.length);
  });

  it('replaces selected range at cursor when focused inside scratchpad', () => {
    const res = insertFormulaAtCursor('Formel: X berechnen', 'a = √(c² - b²)', {
      start: 8,
      end: 9,
    });
    assert.equal(res.nextValue, 'Formel: a = √(c² - b²) berechnen');
    assert.equal(res.nextCursor, 8 + 'a = √(c² - b²)'.length);
  });
});
