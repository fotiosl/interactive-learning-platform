import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getProbetestDTO } from '../src/data/students/index.ts';
import {
  areDecisionTreesEquivalent,
  evaluateConfusionMatrixAnswer,
  evaluateDecisionTreeAnswer,
  evaluateSplitTableAnswer,
  formatConfusionMatrixForDisplay,
  formatSplitTableForDisplay,
  parseAccuracyRatio,
  parseDecisionTree,
  parseSplitTableValue,
  serializeDecisionTree,
  serializeSplitTableValue,
} from '../src/lib/kiInteractions.ts';

describe('kiInteractions: split_table', () => {
  it('parses, serializes, and evaluates complete split tables accurately', () => {
    const raw = 'before=5; r1=4/1/1; r2=1/4/1; gesamt=2; ig=3';
    const parsed = parseSplitTableValue(raw);
    assert.equal(parsed.errBefore, '5');
    assert.equal(parsed.r1c1, '4');
    assert.equal(parsed.r2c2, '4');
    assert.equal(parsed.ig, '3');
    assert.equal(serializeSplitTableValue(parsed), raw);

    assert.equal(evaluateSplitTableAnswer(raw, [raw]), true);
    assert.equal(
      evaluateSplitTableAnswer('before=05; r1=4/1/1; r2=1/4/1; gesamt=2; ig=3', [raw]),
      true
    );
    assert.equal(
      evaluateSplitTableAnswer('before=5; r1=4/1/1; r2=1/4/1; gesamt=2; ig=2', [raw]),
      false
    );
    assert.equal(
      evaluateSplitTableAnswer('before=5; r1=4/1/; r2=1/4/1; gesamt=2; ig=3', [raw]),
      false
    );

    const formatted = formatSplitTableForDisplay(raw, {
      attributeName: 'Quelle',
      labels: ['sicher', 'verdächtig'],
      branchValues: ['Store', 'Web'],
    });
    assert.ok(formatted.includes('Store: 4 sicher, 1 verdächtig'));
    assert.ok(formatted.includes('IG: 3'));
  });
});

describe('kiInteractions: decision_tree', () => {
  it('parses and matches trees independently of branch ordering and case', () => {
    const canonical =
      'Quelle(Store -> Berechtigungen(wenige -> sicher | alle -> verdächtig) | Web -> Bewertungen(echt -> sicher | auffällig -> verdächtig))';
    const swappedBranches =
      'quelle(web -> bewertungen(auffällig -> verdächtig | echt -> sicher) | store -> berechtigungen(alle -> verdächtig | wenige -> sicher))';

    const t1 = parseDecisionTree(canonical);
    const t2 = parseDecisionTree(swappedBranches);
    assert.ok(t1);
    assert.ok(t2);
    assert.equal(areDecisionTreesEquivalent(t1, t2), true);
    assert.equal(serializeDecisionTree(t1), canonical);

    assert.equal(evaluateDecisionTreeAnswer(swappedBranches, [canonical]), true);
    assert.equal(
      evaluateDecisionTreeAnswer(
        'Quelle(Store -> sicher | Web -> Bewertungen(echt -> sicher | auffällig -> verdächtig))',
        [canonical]
      ),
      false
    );
    assert.equal(
      evaluateDecisionTreeAnswer(
        'Quelle(Store -> ? | Web -> verdächtig)',
        [canonical]
      ),
      false
    );
  });

  it('supports multiple equivalent optimal trees for the fish dataset', () => {
    const variantA =
      'Schuppenfarbe(blau -> Muster(Punkte -> Bauchfarbe(schwarz -> feindselig | weiß -> friedlich) | ohne Punkte -> friedlich) | orange -> Bauchfarbe(schwarz -> friedlich | weiß -> feindselig))';
    const variantB =
      'Schuppenfarbe(blau -> Bauchfarbe(schwarz -> Muster(Punkte -> feindselig | ohne Punkte -> friedlich) | weiß -> friedlich) | orange -> Bauchfarbe(schwarz -> friedlich | weiß -> feindselig))';

    assert.equal(evaluateDecisionTreeAnswer(variantA, [variantA, variantB]), true);
    assert.equal(evaluateDecisionTreeAnswer(variantB, [variantA, variantB]), true);
  });
});

describe('kiInteractions: confusion_matrix', () => {
  it('parses flexible accuracy formats (percent, decimal comma/dot, fraction)', () => {
    assert.equal(parseAccuracyRatio('80%'), 0.8);
    assert.equal(parseAccuracyRatio('80 %'), 0.8);
    assert.equal(parseAccuracyRatio('80 Prozent'), 0.8);
    assert.equal(parseAccuracyRatio('80'), 0.8);
    assert.equal(parseAccuracyRatio('0,8'), 0.8);
    assert.equal(parseAccuracyRatio('0.8'), 0.8);
    assert.equal(parseAccuracyRatio('4/5'), 0.8);
    assert.equal(parseAccuracyRatio('17/20'), 0.85);
    assert.equal(parseAccuracyRatio('100%'), 1);
    assert.equal(parseAccuracyRatio('1'), 1);
    assert.equal(parseAccuracyRatio('5/4'), null);
    assert.equal(parseAccuracyRatio('120%'), null);
  });

  it('evaluates 2x2 matrix cells and optional accuracy accurately', () => {
    const target = 'm00=4; m01=1; m10=1; m11=2; acc=75%';
    assert.equal(evaluateConfusionMatrixAnswer('m00=4; m01=1; m10=1; m11=2; acc=0,75', [target], true), true);
    assert.equal(evaluateConfusionMatrixAnswer('m00=4; m01=1; m10=1; m11=2; acc=6/8', [target], true), true);
    assert.equal(evaluateConfusionMatrixAnswer('m00=4; m01=1; m10=1; m11=2; acc=75 %', [target], true), true);
    assert.equal(evaluateConfusionMatrixAnswer('m00=4; m01=1; m10=1; m11=2; acc=80%', [target], true), false);
    assert.equal(evaluateConfusionMatrixAnswer('m00=4; m01=2; m10=0; m11=2; acc=75%', [target], true), false);
    assert.equal(evaluateConfusionMatrixAnswer('m00=4; m01=1; m10=1; m11=2', [target], true), false);

    const display = formatConfusionMatrixForDisplay(target, {
      labels: ['sicher', 'verdächtig'],
      requireAccuracy: true,
    });
    assert.ok(display.includes('sicher→[4, 1]'));
    assert.ok(display.includes('Genauigkeit: 75%'));
  });

  it('preserves splitTable, decisionTree, and confusionMatrix configs in Probetest DTOs', () => {
    const probetest = getProbetestDTO('informatik-ki', '01-01-2026');
    assert.ok(probetest, 'informatik-ki 01-01-2026 probetest should exist');
    const allQuestions = probetest.topics.flatMap((t) => t.questions);

    const splitQ = allQuestions.find((q) => q.interactionType === 'split_table');
    const treeQ = allQuestions.find((q) => q.interactionType === 'decision_tree');
    const matrixQ = allQuestions.find((q) => q.interactionType === 'confusion_matrix');

    assert.ok(splitQ?.splitTable, 'Probetest DTO must include splitTable config');
    assert.ok(treeQ?.decisionTree, 'Probetest DTO must include decisionTree config');
    assert.ok(matrixQ?.confusionMatrix, 'Probetest DTO must include confusionMatrix config');
  });
});
