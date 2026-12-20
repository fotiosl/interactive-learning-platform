'use client';

import { useState } from 'react';
import { SplitTableConfig } from '@/types/student';
import {
  SplitTableValue,
  isSplitTableComplete,
  parseSplitTableValue,
  serializeSplitTableValue,
} from '@/lib/kiInteractions';
import { Check, Table2 } from 'lucide-react';

interface SplitTableFieldProps {
  config: SplitTableConfig;
  value: string;
  onValueChange: (val: string) => void;
  status?: 'idle' | 'correct' | 'incorrect';
  showCheckButtons?: boolean;
  hasCheckableAnswer?: boolean;
  onSubmit?: () => void;
}

export function SplitTableField({
  config,
  value,
  onValueChange,
  status = 'idle',
  showCheckButtons = false,
  hasCheckableAnswer = true,
  onSubmit,
}: SplitTableFieldProps) {
  const parsed = parseSplitTableValue(value);
  const [checkedRows, setCheckedRows] = useState<Record<number, boolean>>({});

  const updateField = (key: keyof SplitTableValue, rawVal: string) => {
    const cleaned = rawVal.replace(/[^\d]/g, '').slice(0, 3);
    const next: SplitTableValue = { ...parsed, [key]: cleaned };
    onValueChange(serializeSplitTableValue(next));
  };

  const toggleRowChecked = (idx: number) => {
    setCheckedRows((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const complete = isSplitTableComplete(parsed);

  const inputStyle =
    status === 'correct'
      ? 'border-emerald-400 bg-emerald-50/70 text-emerald-950 font-bold'
      : status === 'incorrect'
      ? 'border-rose-300 bg-rose-50/50 text-rose-950 font-semibold'
      : 'border-slate-300 bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  return (
    <div className="mt-4 space-y-4">
      {config.dataset && config.dataset.rows.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-800">
              {config.dataset.title || 'Trainingsdaten zum Auszählen'}
            </span>
            <span className="text-[11px] text-slate-500">
              Zeilen anklicken zum Abhaken beim Zählen
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/80 text-slate-700">
                  <th className="py-1.5 px-2 w-7 text-center font-semibold">✓</th>
                  {config.dataset.headers.map((h) => (
                    <th key={h} className="py-1.5 px-2 font-bold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {config.dataset.rows.map((row, rIdx) => {
                  const isTicked = Boolean(checkedRows[rIdx]);
                  return (
                    <tr
                      key={rIdx}
                      onClick={() => toggleRowChecked(rIdx)}
                      className={`border-b border-slate-200/70 cursor-pointer transition-colors ${
                        isTicked
                          ? 'bg-slate-100/90 text-slate-400 line-through'
                          : 'bg-white text-slate-800 hover:bg-blue-50/50'
                      }`}
                    >
                      <td className="py-1.5 px-2 text-center">
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                            isTicked
                              ? 'border-blue-500 bg-blue-500 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isTicked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                      </td>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-1.5 px-2 whitespace-nowrap ${
                            cIdx === row.length - 1 ? 'font-bold' : ''
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Interactive Split Table matching exam table */}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-2xs">
        <div className="bg-blue-600 px-4 py-2 text-center text-sm font-extrabold text-white flex items-center justify-center gap-2">
          <Table2 className="h-4 w-4" />
          <span>Attribut: {config.attributeName}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/80 px-4 py-2.5 border-b border-blue-200">
          <label
            htmlFor={`st-before-${config.attributeName}`}
            className="text-xs font-bold text-blue-950"
          >
            Fehler vor Aufteilen der Datenmenge:
          </label>
          <input
            id={`st-before-${config.attributeName}`}
            type="text"
            inputMode="numeric"
            value={parsed.errBefore}
            onChange={(e) => updateField('errBefore', e.target.value)}
            placeholder="0"
            className={`w-20 rounded-lg border px-2.5 py-1.5 text-center text-sm transition-colors focus:outline-hidden ${inputStyle}`}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-2 px-3 text-left font-bold">Ausprägung</th>
                <th className="py-2 px-3 text-center font-bold italic">{config.labels[0]}</th>
                <th className="py-2 px-3 text-center font-bold italic">{config.labels[1]}</th>
                <th className="py-2 px-3 text-center font-bold italic text-rose-800">Fehler</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="py-2.5 px-3 font-semibold text-slate-800 bg-slate-50/60">
                  {config.branchValues[0]}
                </td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${config.branchValues[0]} – ${config.labels[0]}`}
                    value={parsed.r1c1}
                    onChange={(e) => updateField('r1c1', e.target.value)}
                    placeholder="?"
                    className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
                  />
                </td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${config.branchValues[0]} – ${config.labels[1]}`}
                    value={parsed.r1c2}
                    onChange={(e) => updateField('r1c2', e.target.value)}
                    placeholder="?"
                    className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
                  />
                </td>
                <td className="py-2 px-2 text-center bg-rose-50/30">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${config.branchValues[0]} – Fehler`}
                    value={parsed.r1err}
                    onChange={(e) => updateField('r1err', e.target.value)}
                    placeholder="?"
                    className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
                  />
                </td>
              </tr>

              <tr className="border-b border-slate-200">
                <td className="py-2.5 px-3 font-semibold text-slate-800 bg-slate-50/60">
                  {config.branchValues[1]}
                </td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${config.branchValues[1]} – ${config.labels[0]}`}
                    value={parsed.r2c1}
                    onChange={(e) => updateField('r2c1', e.target.value)}
                    placeholder="?"
                    className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
                  />
                </td>
                <td className="py-2 px-2 text-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${config.branchValues[1]} – ${config.labels[1]}`}
                    value={parsed.r2c2}
                    onChange={(e) => updateField('r2c2', e.target.value)}
                    placeholder="?"
                    className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
                  />
                </td>
                <td className="py-2 px-2 text-center bg-rose-50/30">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`${config.branchValues[1]} – Fehler`}
                    value={parsed.r2err}
                    onChange={(e) => updateField('r2err', e.target.value)}
                    placeholder="?"
                    className={`w-16 rounded-lg border px-2 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50/70">
            <span className="text-xs font-bold text-slate-700">Gesamtfehler (nach Aufteilen):</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Gesamtfehler"
              value={parsed.totalErr}
              onChange={(e) => updateField('totalErr', e.target.value)}
              placeholder="?"
              className={`w-20 rounded-lg border px-2.5 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-emerald-50/70">
            <span className="text-xs font-bold text-emerald-950">Informationsgewinn:</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Informationsgewinn"
              value={parsed.ig}
              onChange={(e) => updateField('ig', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && complete && onSubmit) onSubmit();
              }}
              placeholder="?"
              className={`w-20 rounded-lg border px-2.5 py-1.5 text-center text-sm focus:outline-hidden ${inputStyle}`}
            />
          </div>
        </div>
      </div>

      {showCheckButtons && hasCheckableAnswer && onSubmit && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSubmit}
            disabled={!complete}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Tabelle prüfen</span>
          </button>
          {!complete && (
            <span className="text-[11px] text-slate-500">
              Fülle alle 9 Zahlenfelder der Tabelle aus.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
