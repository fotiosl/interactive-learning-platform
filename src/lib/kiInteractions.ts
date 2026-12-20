import type {
  ConfusionMatrixConfig,
  DecisionTreeConfig,
  QuestionInteractionType,
  SplitTableConfig,
} from '../types/student.ts';

// ============================================================================
// 1. INTERACTIVE SPLIT TABLE (Informationsgewinn-Tabelle)
// ============================================================================

export interface SplitTableValue {
  errBefore: string;
  r1c1: string;
  r1c2: string;
  r1err: string;
  r2c1: string;
  r2c2: string;
  r2err: string;
  totalErr: string;
  ig: string;
}

export const EMPTY_SPLIT_TABLE_VALUE: SplitTableValue = {
  errBefore: '',
  r1c1: '',
  r1c2: '',
  r1err: '',
  r2c1: '',
  r2c2: '',
  r2err: '',
  totalErr: '',
  ig: '',
};

function cleanIntText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d+$/.test(trimmed)) return String(Number(trimmed));
  return trimmed;
}

export function serializeSplitTableValue(val: SplitTableValue): string {
  return `before=${cleanIntText(val.errBefore)}; r1=${cleanIntText(val.r1c1)}/${cleanIntText(val.r1c2)}/${cleanIntText(val.r1err)}; r2=${cleanIntText(val.r2c1)}/${cleanIntText(val.r2c2)}/${cleanIntText(val.r2err)}; gesamt=${cleanIntText(val.totalErr)}; ig=${cleanIntText(val.ig)}`;
}

export function parseSplitTableValue(raw?: string): SplitTableValue {
  if (!raw || !raw.trim()) return { ...EMPTY_SPLIT_TABLE_VALUE };
  const result: SplitTableValue = { ...EMPTY_SPLIT_TABLE_VALUE };
  const parts = raw.split(';').map((p) => p.trim());
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim().toLowerCase();
    const val = part.slice(eqIdx + 1).trim();
    if (key === 'before') {
      result.errBefore = val;
    } else if (key === 'r1') {
      const [c1 = '', c2 = '', err = ''] = val.split('/').map((s) => s.trim());
      result.r1c1 = c1;
      result.r1c2 = c2;
      result.r1err = err;
    } else if (key === 'r2') {
      const [c1 = '', c2 = '', err = ''] = val.split('/').map((s) => s.trim());
      result.r2c1 = c1;
      result.r2c2 = c2;
      result.r2err = err;
    } else if (key === 'gesamt') {
      result.totalErr = val;
    } else if (key === 'ig') {
      result.ig = val;
    }
  }
  return result;
}

export function isSplitTableComplete(val: SplitTableValue): boolean {
  const fields = [
    val.errBefore,
    val.r1c1,
    val.r1c2,
    val.r1err,
    val.r2c1,
    val.r2c2,
    val.r2err,
    val.totalErr,
    val.ig,
  ];
  return fields.every((f) => /^\d+$/.test(f.trim()));
}

export function evaluateSplitTableAnswer(userRaw: string, correctAnswers: string[]): boolean {
  const userVal = parseSplitTableValue(userRaw);
  if (!isSplitTableComplete(userVal)) return false;
  const normUser = serializeSplitTableValue(userVal);

  return correctAnswers.some((ans) => {
    const targetVal = parseSplitTableValue(ans);
    if (!isSplitTableComplete(targetVal)) return false;
    return serializeSplitTableValue(targetVal) === normUser;
  });
}

export function formatSplitTableForDisplay(raw: string, config?: SplitTableConfig): string {
  const v = parseSplitTableValue(raw);
  const hasAny = Object.values(v).some((x) => x.trim() !== '');
  if (!hasAny) return '(Keine Eingabe)';
  const b1 = config?.branchValues[0] || 'Zweig 1';
  const b2 = config?.branchValues[1] || 'Zweig 2';
  const l1 = config?.labels[0] || 'L1';
  const l2 = config?.labels[1] || 'L2';
  return `Vorher: ${v.errBefore || '?'} | ${b1}: ${v.r1c1 || '?'} ${l1}, ${v.r1c2 || '?'} ${l2} (Fehler ${v.r1err || '?'}) | ${b2}: ${v.r2c1 || '?'} ${l1}, ${v.r2c2 || '?'} ${l2} (Fehler ${v.r2err || '?'}) | Gesamt: ${v.totalErr || '?'} | IG: ${v.ig || '?'}`;
}

// ============================================================================
// 2. INTERACTIVE DECISION TREE BUILDER (Entscheidungsbaum-Baukasten)
// ============================================================================

export type DecisionTreeNode =
  | { type: 'empty' }
  | { type: 'leaf'; label: string }
  | {
      type: 'attr';
      attribute: string;
      leftBranch: string;
      rightBranch: string;
      left: DecisionTreeNode;
      right: DecisionTreeNode;
    };

export function createInitialDecisionTree(config?: DecisionTreeConfig): DecisionTreeNode {
  if (config?.lockedRoot) {
    const attrDef = config.attributes.find((a) => a.name === config.lockedRoot);
    if (attrDef) {
      return {
        type: 'attr',
        attribute: attrDef.name,
        leftBranch: attrDef.branches[0],
        rightBranch: attrDef.branches[1],
        left: { type: 'empty' },
        right: { type: 'empty' },
      };
    }
  }
  return { type: 'empty' };
}

export function serializeDecisionTree(node: DecisionTreeNode): string {
  if (node.type === 'empty') return '?';
  if (node.type === 'leaf') return node.label.trim();
  return `${node.attribute.trim()}(${node.leftBranch.trim()} -> ${serializeDecisionTree(node.left)} | ${node.rightBranch.trim()} -> ${serializeDecisionTree(node.right)})`;
}

function findMatchingParen(str: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function splitTopLevelPipe(str: string): [string, string] | null {
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') depth--;
    else if (str[i] === '|' && depth === 0) {
      return [str.slice(0, i).trim(), str.slice(i + 1).trim()];
    }
  }
  return null;
}

function splitBranchArrow(branchStr: string): [string, string] | null {
  let depth = 0;
  for (let i = 0; i < branchStr.length - 1; i++) {
    if (branchStr[i] === '(') depth++;
    else if (branchStr[i] === ')') depth--;
    else if (depth === 0 && branchStr[i] === '-' && branchStr[i + 1] === '>') {
      return [branchStr.slice(0, i).trim(), branchStr.slice(i + 2).trim()];
    }
  }
  return null;
}

export function parseDecisionTree(raw?: string): DecisionTreeNode | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s) return null;
  if (s === '?') return { type: 'empty' };

  const openIdx = s.indexOf('(');
  if (openIdx === -1) {
    if (s.includes(')') || s.includes('|') || s.includes('->')) return null;
    return { type: 'leaf', label: s };
  }

  const closeIdx = findMatchingParen(s, openIdx);
  if (closeIdx !== s.length - 1) return null;

  const attribute = s.slice(0, openIdx).trim();
  if (!attribute) return null;

  const inner = s.slice(openIdx + 1, closeIdx).trim();
  const branches = splitTopLevelPipe(inner);
  if (!branches) return null;

  const leftParts = splitBranchArrow(branches[0]);
  const rightParts = splitBranchArrow(branches[1]);
  if (!leftParts || !rightParts || !leftParts[0] || !rightParts[0]) return null;

  const leftNode = parseDecisionTree(leftParts[1]);
  const rightNode = parseDecisionTree(rightParts[1]);
  if (!leftNode || !rightNode) return null;

  return {
    type: 'attr',
    attribute,
    leftBranch: leftParts[0],
    rightBranch: rightParts[0],
    left: leftNode,
    right: rightNode,
  };
}

export function isDecisionTreeComplete(node: DecisionTreeNode): boolean {
  if (node.type === 'empty') return false;
  if (node.type === 'leaf') return node.label.trim().length > 0;
  return isDecisionTreeComplete(node.left) && isDecisionTreeComplete(node.right);
}

function normTreeToken(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function areDecisionTreesEquivalent(a: DecisionTreeNode, b: DecisionTreeNode): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'empty') return true;
  if (a.type === 'leaf' && b.type === 'leaf') {
    return normTreeToken(a.label) === normTreeToken(b.label);
  }
  if (a.type === 'attr' && b.type === 'attr') {
    if (normTreeToken(a.attribute) !== normTreeToken(b.attribute)) return false;

    const directMatch =
      normTreeToken(a.leftBranch) === normTreeToken(b.leftBranch) &&
      normTreeToken(a.rightBranch) === normTreeToken(b.rightBranch) &&
      areDecisionTreesEquivalent(a.left, b.left) &&
      areDecisionTreesEquivalent(a.right, b.right);
    if (directMatch) return true;

    const swappedMatch =
      normTreeToken(a.leftBranch) === normTreeToken(b.rightBranch) &&
      normTreeToken(a.rightBranch) === normTreeToken(b.leftBranch) &&
      areDecisionTreesEquivalent(a.left, b.right) &&
      areDecisionTreesEquivalent(a.right, b.left);
    return swappedMatch;
  }
  return false;
}

export function evaluateDecisionTreeAnswer(userRaw: string, correctAnswers: string[]): boolean {
  const userTree = parseDecisionTree(userRaw);
  if (!userTree || !isDecisionTreeComplete(userTree)) return false;

  return correctAnswers.some((ans) => {
    const targetTree = parseDecisionTree(ans);
    if (!targetTree || !isDecisionTreeComplete(targetTree)) return false;
    return areDecisionTreesEquivalent(userTree, targetTree);
  });
}

export function collectDecisionTreeTokens(
  node: DecisionTreeNode,
  out: { attributes: string[]; labels: string[] } = { attributes: [], labels: [] }
): { attributes: string[]; labels: string[] } {
  if (node.type === 'leaf') {
    out.labels.push(node.label);
  } else if (node.type === 'attr') {
    out.attributes.push(node.attribute);
    collectDecisionTreeTokens(node.left, out);
    collectDecisionTreeTokens(node.right, out);
  }
  return out;
}

export function formatDecisionTreeForDisplay(raw: string): string {
  const parsed = parseDecisionTree(raw);
  if (!parsed || parsed.type === 'empty') return '(Kein vollständiger Baum)';
  return serializeDecisionTree(parsed);
}

// ============================================================================
// 3. INTERACTIVE CONFUSION MATRIX (2x2 Konfusionsmatrix-Werkbank)
// ============================================================================

export interface ConfusionMatrixValue {
  m00: string; // Row 0 (actual[0]), Col 0 (pred[0]) -> diagonal
  m01: string; // Row 0 (actual[0]), Col 1 (pred[1])
  m10: string; // Row 1 (actual[1]), Col 0 (pred[0])
  m11: string; // Row 1 (actual[1]), Col 1 (pred[1]) -> diagonal
  accuracy: string;
}

export const EMPTY_CONFUSION_MATRIX_VALUE: ConfusionMatrixValue = {
  m00: '',
  m01: '',
  m10: '',
  m11: '',
  accuracy: '',
};

export function serializeConfusionMatrixValue(
  val: ConfusionMatrixValue,
  includeAccuracy = false
): string {
  const base = `m00=${cleanIntText(val.m00)}; m01=${cleanIntText(val.m01)}; m10=${cleanIntText(val.m10)}; m11=${cleanIntText(val.m11)}`;
  if (!includeAccuracy && !val.accuracy.trim()) return base;
  return `${base}; acc=${val.accuracy.trim()}`;
}

export function parseConfusionMatrixValue(raw?: string): ConfusionMatrixValue {
  if (!raw || !raw.trim()) return { ...EMPTY_CONFUSION_MATRIX_VALUE };
  const result: ConfusionMatrixValue = { ...EMPTY_CONFUSION_MATRIX_VALUE };
  const parts = raw.split(';').map((p) => p.trim());
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim().toLowerCase();
    const val = part.slice(eqIdx + 1).trim();
    if (key === 'm00') result.m00 = val;
    else if (key === 'm01') result.m01 = val;
    else if (key === 'm10') result.m10 = val;
    else if (key === 'm11') result.m11 = val;
    else if (key === 'acc') result.accuracy = val;
  }
  return result;
}

/**
 * Parses a student accuracy entry into a canonical ratio in [0, 1].
 * Accepts percentages ("80%", "80 %", "80 Prozent", "80"),
 * decimals ("0,8", "0.8", "1", "1,0"), and fractions ("4/5", "17/20").
 */
export function parseAccuracyRatio(raw: string): number | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/prozent$/i, '%')
    .trim();
  if (!cleaned) return null;

  // Fraction: e.g. "4/5" or "17 / 20"
  const fracMatch = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den <= 0 || num < 0 || num > den) return null;
    return num / den;
  }

  // Explicit percent: e.g. "80%" or "87,5 %"
  const pctMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)\s*%$/);
  if (pctMatch) {
    const n = Number(pctMatch[1].replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 100) return null;
    return n / 100;
  }

  // Plain number: "0,8" -> 0.8; "80" -> 0.8; "1" or "1,0" -> 1.0; "0" -> 0.0
  const numMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)$/);
  if (numMatch) {
    const n = Number(numMatch[1].replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 100) return null;
    if (n <= 1) return n;
    return n / 100;
  }

  return null;
}

export function isConfusionMatrixComplete(
  val: ConfusionMatrixValue,
  requireAccuracy = false
): boolean {
  const cellsValid = [val.m00, val.m01, val.m10, val.m11].every((c) => /^\d+$/.test(c.trim()));
  if (!cellsValid) return false;
  if (!requireAccuracy) return true;
  return parseAccuracyRatio(val.accuracy) !== null;
}

export function evaluateConfusionMatrixAnswer(
  userRaw: string,
  correctAnswers: string[],
  requireAccuracy = false
): boolean {
  const userVal = parseConfusionMatrixValue(userRaw);
  if (!isConfusionMatrixComplete(userVal, requireAccuracy)) return false;

  const userAcc = requireAccuracy ? parseAccuracyRatio(userVal.accuracy) : null;

  return correctAnswers.some((ans) => {
    const target = parseConfusionMatrixValue(ans);
    if (!isConfusionMatrixComplete(target, requireAccuracy)) return false;

    const cellsMatch =
      Number(userVal.m00) === Number(target.m00) &&
      Number(userVal.m01) === Number(target.m01) &&
      Number(userVal.m10) === Number(target.m10) &&
      Number(userVal.m11) === Number(target.m11);
    if (!cellsMatch) return false;

    if (!requireAccuracy) return true;
    const targetAcc = parseAccuracyRatio(target.accuracy);
    if (userAcc === null || targetAcc === null) return false;
    return Math.abs(userAcc - targetAcc) <= 0.002;
  });
}

export function formatConfusionMatrixForDisplay(
  raw: string,
  config?: ConfusionMatrixConfig
): string {
  const v = parseConfusionMatrixValue(raw);
  const hasAny = [v.m00, v.m01, v.m10, v.m11, v.accuracy].some((x) => x.trim() !== '');
  if (!hasAny) return '(Keine Eingabe)';
  const l0 = config?.labels[0] || 'Label 1';
  const l1 = config?.labels[1] || 'Label 2';
  const base = `${l0}→[${v.m00 || '?'}, ${v.m01 || '?'}] | ${l1}→[${v.m10 || '?'}, ${v.m11 || '?'}]`;
  if (config?.requireAccuracy || v.accuracy.trim()) {
    return `${base} | Genauigkeit: ${v.accuracy || '?'}`;
  }
  return base;
}

// ============================================================================
// 4. SHARED DISPATCHERS (Dual-Consumer Parity: InputQuestionItem & Probetest)
// ============================================================================

export function isStructuredKiInteraction(type?: QuestionInteractionType): boolean {
  return type === 'split_table' || type === 'decision_tree' || type === 'confusion_matrix';
}

export function evaluateStructuredKiAnswer(
  interactionType: QuestionInteractionType,
  userRaw: string,
  correctAnswers: string[],
  config?: {
    confusionMatrix?: ConfusionMatrixConfig;
  }
): boolean {
  if (interactionType === 'split_table') {
    return evaluateSplitTableAnswer(userRaw, correctAnswers);
  }
  if (interactionType === 'decision_tree') {
    return evaluateDecisionTreeAnswer(userRaw, correctAnswers);
  }
  if (interactionType === 'confusion_matrix') {
    return evaluateConfusionMatrixAnswer(
      userRaw,
      correctAnswers,
      Boolean(config?.confusionMatrix?.requireAccuracy)
    );
  }
  return false;
}

export function formatStructuredKiAnswer(
  interactionType: QuestionInteractionType | undefined,
  raw: string,
  config?: {
    splitTable?: SplitTableConfig;
    confusionMatrix?: ConfusionMatrixConfig;
  }
): string {
  if (interactionType === 'split_table') {
    return formatSplitTableForDisplay(raw, config?.splitTable);
  }
  if (interactionType === 'decision_tree') {
    return formatDecisionTreeForDisplay(raw);
  }
  if (interactionType === 'confusion_matrix') {
    return formatConfusionMatrixForDisplay(raw, config?.confusionMatrix);
  }
  return raw;
}
