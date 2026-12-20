export interface MathFormulaItem {
  label: string;
  formula: string;
}

export interface MathFormulaCategory {
  category: string;
  items: readonly MathFormulaItem[];
}

/**
 * Neutral catalog of general symbolic formulas (without pre-filled problem numbers)
 * offered via the click-to-insert menu in `rechnung` scratchpads.
 */
export const GENERAL_MATH_FORMULA_CATEGORIES: readonly MathFormulaCategory[] = [
  {
    category: 'Satz des Pythagoras & Raum',
    items: [
      { label: 'Grundform', formula: 'a² + b² = c²' },
      { label: 'Hypotenuse', formula: 'c = √(a² + b²)' },
      { label: 'Kathete', formula: 'a = √(c² - b²)' },
      { label: 'Rechteck-Diagonale', formula: 'd = √(a² + b²)' },
      { label: 'Raumdiagonale (3D)', formula: 'd = √(a² + b² + h²)' },
    ],
  },
  {
    category: 'Flächen & Umfang',
    items: [
      { label: 'Dreieck (Fläche)', formula: 'A = (g · h) : 2' },
      { label: 'Rechteck (Fläche)', formula: 'A = a · b' },
      { label: 'Parallelogramm / Raute (Fläche)', formula: 'A = a · h' },
      { label: 'Trapez (Fläche)', formula: 'A = ((a + c) : 2) · h' },
      { label: 'Raute / Deltoid (Fläche)', formula: 'A = (e · f) : 2' },
      { label: 'Quadrat / Raute (Umfang)', formula: 'U = 4 · a' },
      { label: 'Rechteck / Deltoid (Umfang)', formula: 'U = 2 · (a + b)' },
      { label: 'Viereck / Trapez (Umfang)', formula: 'U = a + b + c + d' },
    ],
  },
  {
    category: 'Rechengesetze',
    items: [{ label: 'Distributivgesetz', formula: 'a · (b + c) = a · b + a · c' }],
  },
] as const;

/**
 * Inserts a selected formula into the scratchpad text:
 * at the active cursor/selection when focused, or on a clean new line otherwise.
 */
export function insertFormulaAtCursor(
  currentValue: string,
  formula: string,
  selection?: { start: number; end: number } | null
): { nextValue: string; nextCursor: number } {
  if (selection) {
    const before = currentValue.slice(0, selection.start);
    const after = currentValue.slice(selection.end);
    return {
      nextValue: `${before}${formula}${after}`,
      nextCursor: before.length + formula.length,
    };
  }

  if (!currentValue.trim()) {
    return {
      nextValue: formula,
      nextCursor: formula.length,
    };
  }

  const separator = currentValue.endsWith('\n') ? '' : '\n';
  const nextValue = `${currentValue}${separator}${formula}`;
  return {
    nextValue,
    nextCursor: nextValue.length,
  };
}
