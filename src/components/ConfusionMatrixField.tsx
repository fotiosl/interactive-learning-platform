'use client';

import { useState } from 'react';
import { ConfusionMatrixConfig } from '@/types/student';
import {
  ConfusionMatrixValue,
  isConfusionMatrixComplete,
  parseConfusionMatrixValue,
  serializeConfusionMatrixValue,
} from '@/lib/kiInteractions';
import { Check, GitBranch, Grid2x2, Minus, Plus } from 'lucide-react';

interface ConfusionMatrixFieldProps {
  config: ConfusionMatrixConfig;
  value: string;
  onValueChange: (val: string) => void;
  status?: 'idle' | 'correct' | 'incorrect';
  showCheckButtons?: boolean;
  hasCheckableAnswer?: boolean;
  onSubmit?: () => void;
}

export function ConfusionMatrixField({
  config,
  value,
  onValueChange,
  status = 'idle',
  showCheckButtons = false,
  hasCheckableAnswer = true,
  onSubmit,
}: ConfusionMatrixFieldProps) {
  const parsed = parseConfusionMatrixValue(value);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const requireAccuracy = Boolean(config.requireAccuracy);

  const commit = (next: ConfusionMatrixValue) => {
    onValueChange(serializeConfusionMatrixValue(next, requireAccuracy));
  };

  const setCell = (key: 'm00' | 'm01' | 'm10' | 'm11', raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, '').slice(0, 3);
    commit({ ...parsed, [key]: cleaned });
  };

  const stepCell = (key: 'm00' | 'm01' | 'm10' | 'm11', delta: -1 | 1) => {
    const curr = parsed[key] === '' ? 0 : Number(parsed[key]);
    const nextNum = Math.max(0, Math.min(999, curr + delta));
    commit({ ...parsed, [key]: String(nextNum) });
  };

  const n00 = parsed.m00 === '' ? 0 : Number(parsed.m00);
  const n01 = parsed.m01 === '' ? 0 : Number(parsed.m01);
  const n10 = parsed.m10 === '' ? 0 : Number(parsed.m10);
  const n11 = parsed.m11 === '' ? 0 : Number(parsed.m11);

  const row0Sum = n00 + n01;
  const row1Sum = n10 + n11;
  const col0Sum = n00 + n10;
  const col1Sum = n01 + n11;
  const grandTotal = row0Sum + row1Sum;

  const complete = isConfusionMatrixComplete(parsed, requireAccuracy);

  const renderStepperCell = (
    key: 'm00' | 'm01' | 'm10' | 'm11',
    ariaLabel: string,
    isDiagonal: boolean
  ) => (
    <div
      className={`flex items-center justify-center gap-1 rounded-lg border p-1.5 ${
        status === 'correct'
          ? 'border-emerald-400 bg-emerald-50/80'
          : status === 'incorrect'
          ? 'border-rose-300 bg-rose-50/50'
          : isDiagonal
          ? 'border-emerald-200 bg-emerald-50/60'
          : 'border-slate-200 bg-white'
      }`}
    >
      <button
        type="button"
        onClick={() => stepCell(key, -1)}
        aria-label={`${ariaLabel} verringern`}
        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 active:scale-95 cursor-pointer"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        value={parsed[key]}
        onChange={(e) => setCell(key, e.target.value)}
        placeholder="0"
        className="w-12 rounded-md border border-slate-300 bg-white py-1 text-center text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
      />
      <button
        type="button"
        onClick={() => stepCell(key, 1)}
        aria-label={`${ariaLabel} erhöhen`}
        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 active:scale-95 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <div className="mt-4 space-y-4">
      {/* Optional given Decision Tree rules when student classifies + tallies */}
      {config.treeRulesSummary && config.treeRulesSummary.length > 0 && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
          <p className="text-xs font-bold text-indigo-950 mb-1.5 flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5 text-indigo-600" />
            <span>Gegebene Entscheidungsbaum-Regeln:</span>
          </p>
          <ul className="space-y-1 text-xs text-indigo-950">
            {config.treeRulesSummary.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="font-bold text-indigo-600">•</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Optional Interactive Test Items Checklist */}
      {config.testItems && config.testItems.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-800">
              Testdaten ({config.testItems.length} Einträge)
            </span>
            <span className="text-[11px] text-slate-500">
              Einträge beim Eintragen in die Matrix abhaken
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {config.testItems.map((item) => {
              const ticked = Boolean(checkedItems[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setCheckedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className={`flex items-start gap-2 rounded-lg border p-2 text-left text-xs transition-all cursor-pointer ${
                    ticked
                      ? 'border-slate-200 bg-slate-100/90 text-slate-400 line-through'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-teal-300 hover:bg-teal-50/30'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      ticked
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {ticked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="font-bold text-slate-900">{item.name}</div>
                    {item.attributes && (
                      <div className="text-[11px] text-slate-600">{item.attributes}</div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span>
                        Tatsächlich: <strong className="text-slate-900">{item.actual}</strong>
                      </span>
                      {item.predicted && (
                        <span>
                          · Vorhersage: <strong className="text-blue-700">{item.predicted}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive 2x2 Confusion Matrix */}
      <div className="overflow-x-auto rounded-xl border border-teal-200 bg-white p-3.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold text-teal-950 flex items-center gap-1.5">
            <Grid2x2 className="h-4 w-4 text-teal-600" />
            <span>Konfusionsmatrix ausfüllen</span>
          </span>
          <span className="text-[11px] text-slate-500">
            Grün hinterlegt = richtig klassifiziert (Hauptdiagonale)
          </span>
        </div>

        <table className="w-full min-w-[440px] border-collapse text-xs sm:text-sm">
          <thead>
            <tr>
              <th className="p-2" rowSpan={2} colSpan={2}>
                <span className="sr-only">Kopfzeile</span>
              </th>
              <th
                colSpan={2}
                className="p-2 text-center font-extrabold text-blue-900 bg-blue-50/70 rounded-t-lg border border-blue-100"
              >
                Berechnetes Label (Vorhersage)
              </th>
              <th className="p-2 text-center font-bold text-slate-500" rowSpan={2}>
                Summe
              </th>
            </tr>
            <tr className="border-b border-slate-200">
              <th className="p-2 text-center font-bold text-slate-800 bg-slate-50">
                {config.labels[0]}
              </th>
              <th className="p-2 text-center font-bold text-slate-800 bg-slate-50">
                {config.labels[1]}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-200">
              <th
                rowSpan={2}
                className="p-2 text-center font-extrabold text-teal-900 bg-teal-50/70 border border-teal-100 w-24"
              >
                Tatsächliches Label
              </th>
              <th className="p-2 text-right font-bold text-slate-800 bg-slate-50 whitespace-nowrap">
                {config.labels[0]}
              </th>
              <td className="p-2">
                {renderStepperCell(
                  'm00',
                  `Tatsächlich ${config.labels[0]}, berechnet ${config.labels[0]}`,
                  true
                )}
              </td>
              <td className="p-2">
                {renderStepperCell(
                  'm01',
                  `Tatsächlich ${config.labels[0]}, berechnet ${config.labels[1]}`,
                  false
                )}
              </td>
              <td className="p-2 text-center font-bold text-slate-700 bg-slate-50/60">
                {row0Sum}
              </td>
            </tr>
            <tr className="border-b border-slate-200">
              <th className="p-2 text-right font-bold text-slate-800 bg-slate-50 whitespace-nowrap">
                {config.labels[1]}
              </th>
              <td className="p-2">
                {renderStepperCell(
                  'm10',
                  `Tatsächlich ${config.labels[1]}, berechnet ${config.labels[0]}`,
                  false
                )}
              </td>
              <td className="p-2">
                {renderStepperCell(
                  'm11',
                  `Tatsächlich ${config.labels[1]}, berechnet ${config.labels[1]}`,
                  true
                )}
              </td>
              <td className="p-2 text-center font-bold text-slate-700 bg-slate-50/60">
                {row1Sum}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-slate-50/80 font-bold text-slate-700">
              <td colSpan={2} className="p-2 text-right">
                Summe
              </td>
              <td className="p-2 text-center">{col0Sum}</td>
              <td className="p-2 text-center">{col1Sum}</td>
              <td className="p-2 text-center text-slate-900 font-extrabold">{grandTotal}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Optional Accuracy Input */}
      {requireAccuracy && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <label
              htmlFor={`cm-acc-${config.labels[0]}-${config.labels[1]}`}
              className="text-xs font-bold text-slate-800 block"
            >
              Genauigkeit (Accuracy) berechnen:
            </label>
            <span className="text-[11px] text-slate-500">
              Als Prozentwert, Dezimalzahl oder Bruch eingeben
            </span>
          </div>
          <input
            id={`cm-acc-${config.labels[0]}-${config.labels[1]}`}
            type="text"
            value={parsed.accuracy}
            onChange={(e) => commit({ ...parsed, accuracy: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && complete && onSubmit) onSubmit();
            }}
            placeholder="Prozent, Dezimalzahl oder Bruch..."
            className={`w-full sm:w-56 rounded-lg border px-3 py-2 text-sm font-semibold focus:outline-hidden ${
              status === 'correct'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : status === 'incorrect'
                ? 'border-rose-300 bg-rose-50/60 text-rose-950'
                : 'border-slate-300 bg-white text-slate-900 focus:border-teal-500'
            }`}
          />
        </div>
      )}

      {showCheckButtons && hasCheckableAnswer && onSubmit && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSubmit}
            disabled={!complete}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
          >
            <Grid2x2 className="h-3.5 w-3.5" />
            <span>Konfusionsmatrix prüfen</span>
          </button>
          {!complete && (
            <span className="text-[11px] text-slate-500">
              {requireAccuracy
                ? 'Trage alle 4 Felder der Matrix und die Genauigkeit ein.'
                : 'Trage alle 4 Felder der Konfusionsmatrix ein.'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
