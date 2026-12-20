import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectBureaucraticRegister,
  getStudentLanguageTier,
} from '../scripts/audit-rules.ts';

describe('RULE 3.1 age-appropriate language tier & register checks', () => {
  it('distinguishes German Grundschule vs Austrian 4. Klasse (8. Schulstufe) vs Oberstufe', () => {
    assert.equal(getStudentLanguageTier('4. Klasse', 'Grundschule'), 'grundschule');
    assert.equal(
      getStudentLanguageTier('4. Klasse (8. Schulstufe)', 'Gymnasium'),
      'unterstufe'
    );
    assert.equal(getStudentLanguageTier('6. Klasse', 'Realschule'), 'unterstufe');
    assert.equal(getStudentLanguageTier('Q1', 'Gymnasium'), 'oberstufe');
    assert.equal(
      getStudentLanguageTier('9. Klasse (1. Stufe Oberstufe)', 'Gymnasium / Oberstufe (Österreich)'),
      'oberstufe'
    );
  });

  it('flags stiff bureaucratic vocabulary for Grundschule and Unterstufe while allowing Oberstufe terms', () => {
    assert.equal(
      detectBureaucraticRegister('Ermittle das Ergebnis in Ruhe.', 'grundschule'),
      'Ermittle'
    );
    assert.equal(
      detectBureaucraticRegister('Diese Regel ist verbindlich.', 'unterstufe'),
      'verbindlich'
    );
    assert.equal(
      detectBureaucraticRegister('Nutze ausschließlich das erste Wort.', 'grundschule'),
      'ausschließlich'
    );
    assert.equal(
      detectBureaucraticRegister('Analysiere den Kausalzusammenhang textimmanent.', 'oberstufe'),
      null
    );
    assert.equal(
      detectBureaucraticRegister('Schau dir das Bild an und finde das fehlende Wort.', 'grundschule'),
      null
    );
  });
});
