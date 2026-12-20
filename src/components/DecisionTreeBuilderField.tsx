'use client';

import { useState, useMemo } from 'react';
import { DecisionTreeConfig } from '@/types/student';
import {
  DecisionTreeNode,
  createInitialDecisionTree,
  isDecisionTreeComplete,
  parseDecisionTree,
  serializeDecisionTree,
} from '@/lib/kiInteractions';
import { Check, GitBranch, Leaf, RotateCcw, Trash2 } from 'lucide-react';

interface DecisionTreeBuilderFieldProps {
  config: DecisionTreeConfig;
  value: string;
  onValueChange: (val: string) => void;
  status?: 'idle' | 'correct' | 'incorrect';
  showCheckButtons?: boolean;
  hasCheckableAnswer?: boolean;
  onSubmit?: () => void;
}

type NodePath = ('L' | 'R')[];

function pathToKey(path: NodePath): string {
  return path.length === 0 ? 'ROOT' : path.join('-');
}

function getNodeAtPath(root: DecisionTreeNode, path: NodePath): DecisionTreeNode | null {
  let curr: DecisionTreeNode = root;
  for (const dir of path) {
    if (curr.type !== 'attr') return null;
    curr = dir === 'L' ? curr.left : curr.right;
  }
  return curr;
}

function getUsedAttributesOnPath(root: DecisionTreeNode, path: NodePath): Set<string> {
  const used = new Set<string>();
  let curr: DecisionTreeNode = root;
  for (const dir of path) {
    if (curr.type !== 'attr') break;
    used.add(curr.attribute);
    curr = dir === 'L' ? curr.left : curr.right;
  }
  return used;
}

function replaceNodeAtPath(
  root: DecisionTreeNode,
  path: NodePath,
  replacement: DecisionTreeNode
): DecisionTreeNode {
  if (path.length === 0) return replacement;
  if (root.type !== 'attr') return root;
  const [head, ...rest] = path;
  if (head === 'L') {
    return { ...root, left: replaceNodeAtPath(root.left, rest, replacement) };
  }
  return { ...root, right: replaceNodeAtPath(root.right, rest, replacement) };
}

function getPathBreadcrumb(root: DecisionTreeNode, path: NodePath): string {
  if (path.length === 0) return 'Wurzelknoten (Start)';
  const steps: string[] = [];
  let curr: DecisionTreeNode = root;
  for (const dir of path) {
    if (curr.type !== 'attr') break;
    const branch = dir === 'L' ? curr.leftBranch : curr.rightBranch;
    steps.push(`${curr.attribute} = ${branch}`);
    curr = dir === 'L' ? curr.left : curr.right;
  }
  return steps.join(' → ');
}

export function DecisionTreeBuilderField({
  config,
  value,
  onValueChange,
  status = 'idle',
  showCheckButtons = false,
  hasCheckableAnswer = true,
  onSubmit,
}: DecisionTreeBuilderFieldProps) {
  const maxDepth = config.maxDepth ?? 3;
  const [selectedPath, setSelectedPath] = useState<NodePath>(() =>
    config.lockedRoot ? ['L'] : []
  );
  const [checkedRows, setCheckedRows] = useState<Record<number, boolean>>({});

  const tree = useMemo(() => {
    const parsed = parseDecisionTree(value);
    return parsed || createInitialDecisionTree(config);
  }, [value, config]);

  // Keep selectedPath valid even after parent node changes
  const activePath = useMemo(() => {
    if (getNodeAtPath(tree, selectedPath)) return selectedPath;
    return config.lockedRoot && tree.type === 'attr' ? (['L'] as NodePath) : ([] as NodePath);
  }, [tree, selectedPath, config.lockedRoot]);

  const activeNode = getNodeAtPath(tree, activePath);
  const activeDepth = activePath.length;
  const isLockedSelected = Boolean(config.lockedRoot && activePath.length === 0);
  const usedAttrs = useMemo(() => getUsedAttributesOnPath(tree, activePath), [tree, activePath]);
  const availableAttrs = config.attributes.filter((a) => !usedAttrs.has(a.name));
  const canSplitHere = activeDepth < maxDepth && availableAttrs.length > 0 && !isLockedSelected;
  const complete = isDecisionTreeComplete(tree);

  const commitTree = (nextTree: DecisionTreeNode) => {
    onValueChange(serializeDecisionTree(nextTree));
  };

  const handleAssignAttribute = (attrName: string) => {
    if (!canSplitHere) return;
    const attrDef = config.attributes.find((a) => a.name === attrName);
    if (!attrDef) return;
    const replacement: DecisionTreeNode = {
      type: 'attr',
      attribute: attrDef.name,
      leftBranch: attrDef.branches[0],
      rightBranch: attrDef.branches[1],
      left: { type: 'empty' },
      right: { type: 'empty' },
    };
    commitTree(replaceNodeAtPath(tree, activePath, replacement));
    setSelectedPath([...activePath, 'L']);
  };

  const handleAssignLeaf = (label: string) => {
    if (isLockedSelected) return;
    const replacement: DecisionTreeNode = { type: 'leaf', label };
    const nextTree = replaceNodeAtPath(tree, activePath, replacement);
    commitTree(nextTree);

    // Convenience: auto-advance to sibling '?' slot if present
    if (activePath.length > 0 && activePath[activePath.length - 1] === 'L') {
      const siblingPath: NodePath = [...activePath.slice(0, -1), 'R'];
      const sibling = getNodeAtPath(nextTree, siblingPath);
      if (sibling && sibling.type === 'empty') {
        setSelectedPath(siblingPath);
      }
    }
  };

  const handleClearNode = () => {
    if (isLockedSelected) return;
    commitTree(replaceNodeAtPath(tree, activePath, { type: 'empty' }));
  };

  const handleResetTree = () => {
    const fresh = createInitialDecisionTree(config);
    commitTree(fresh);
    setSelectedPath(config.lockedRoot ? ['L'] : []);
  };

  const renderTreeNode = (
    node: DecisionTreeNode,
    path: NodePath,
    incomingBranch?: string
  ) => {
    const key = pathToKey(path);
    const isSelected = pathToKey(activePath) === key;
    const isLocked = Boolean(config.lockedRoot && path.length === 0);

    const leafColorIndex =
      node.type === 'leaf'
        ? Math.max(0, config.labels.findIndex((l) => l.toLowerCase() === node.label.toLowerCase()))
        : 0;
    const leafBadgeColors = [
      'border-emerald-400 bg-emerald-50 text-emerald-900',
      'border-rose-400 bg-rose-50 text-rose-900',
      'border-amber-400 bg-amber-50 text-amber-900',
    ];

    return (
      <div key={key} className="flex flex-col items-center">
        {incomingBranch && (
          <div className="flex flex-col items-center">
            <div className="h-3.5 w-0.5 bg-slate-300" />
            <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-2xs whitespace-nowrap">
              {incomingBranch}
            </span>
            <div className="h-3.5 w-0.5 bg-slate-300" />
          </div>
        )}

        <button
          type="button"
          onClick={() => !isLocked && setSelectedPath(path)}
          disabled={isLocked}
          className={`relative min-w-[116px] rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all select-none ${
            isLocked ? 'cursor-default opacity-95' : 'cursor-pointer'
          } ${
            node.type === 'empty'
              ? isSelected
                ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-300 shadow-xs'
                : 'border-dashed border-slate-400 bg-white text-slate-500 hover:border-blue-400 hover:text-blue-700'
              : node.type === 'attr'
              ? isSelected
                ? 'border-indigo-600 bg-indigo-600 text-white ring-2 ring-indigo-300 shadow-sm'
                : 'border-indigo-500 bg-indigo-50 text-indigo-950 hover:bg-indigo-100'
              : isSelected
              ? `${leafBadgeColors[leafColorIndex % leafBadgeColors.length]} ring-2 ring-blue-400 shadow-xs`
              : `${leafBadgeColors[leafColorIndex % leafBadgeColors.length]} hover:opacity-90`
          }`}
        >
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {node.type === 'attr' && <GitBranch className="h-3.5 w-3.5 shrink-0" />}
            {node.type === 'leaf' && <Leaf className="h-3.5 w-3.5 shrink-0" />}
            {node.type === 'empty'
              ? '? Knoten wählen'
              : node.type === 'attr'
              ? node.attribute
              : node.label}
          </span>
        </button>

        {node.type === 'attr' && (
          <div className="flex flex-col items-center mt-0.5">
            <div className="h-3.5 w-0.5 bg-slate-300" />
            <div className="relative flex items-start gap-4 sm:gap-7 pt-0">
              {/* Horizontal connector bar spanning between left and right child centers */}
              <div className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-slate-300" />
              <div className="flex-1 flex justify-center">
                {renderTreeNode(node.left, [...path, 'L'], node.leftBranch)}
              </div>
              <div className="flex-1 flex justify-center">
                {renderTreeNode(node.right, [...path, 'R'], node.rightBranch)}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mt-4 space-y-4">
      {config.dataset && config.dataset.rows.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-800">
              {config.dataset.title || 'Trainingsdaten für deinen Entscheidungsbaum'}
            </span>
            <span className="text-[11px] text-slate-500">
              Zeilen anklicken zum Markieren beim Prüfen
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
                      onClick={() =>
                        setCheckedRows((prev) => ({ ...prev, [rIdx]: !prev[rIdx] }))
                      }
                      className={`border-b border-slate-200/70 cursor-pointer transition-colors ${
                        isTicked
                          ? 'bg-slate-100/90 text-slate-400 line-through'
                          : 'bg-white text-slate-800 hover:bg-indigo-50/40'
                      }`}
                    >
                      <td className="py-1.5 px-2 text-center">
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                            isTicked
                              ? 'border-indigo-500 bg-indigo-500 text-white'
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

      {/* Visual Tree Canvas */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 overflow-x-auto transition-colors ${
          status === 'correct'
            ? 'border-emerald-300 bg-emerald-50/30'
            : status === 'incorrect'
            ? 'border-rose-300 bg-rose-50/25'
            : 'border-indigo-200 bg-slate-50/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-slate-200/80">
          <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
            <GitBranch className="h-4 w-4 text-indigo-600" />
            <span>Dein Entscheidungsbaum (Knoten anklicken zum Bearbeiten)</span>
          </span>
          <button
            type="button"
            onClick={handleResetTree}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Baum leeren</span>
          </button>
        </div>

        <div className="min-w-[320px] flex justify-center py-2">
          {renderTreeNode(tree, [])}
        </div>
      </div>

      {/* Node Editor Palette */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-indigo-950">
            <span className="font-semibold text-indigo-700">Ausgewählter Knoten: </span>
            <span className="font-bold">{getPathBreadcrumb(tree, activePath)}</span>
          </div>
          {activeNode && activeNode.type !== 'empty' && !isLockedSelected && (
            <button
              type="button"
              onClick={handleClearNode}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>Knoten leeren</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Attribute choices */}
          <div className="rounded-lg border border-indigo-200/80 bg-white p-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-2 flex items-center gap-1">
              <GitBranch className="h-3 w-3" />
              <span>Weiter aufteilen (Attribut wählen)</span>
            </p>
            {canSplitHere ? (
              <div className="flex flex-wrap gap-1.5">
                {availableAttrs.map((attr) => {
                  const isCurrent = activeNode?.type === 'attr' && activeNode.attribute === attr.name;
                  return (
                    <button
                      key={attr.name}
                      type="button"
                      onClick={() => handleAssignAttribute(attr.name)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-indigo-200 bg-indigo-50/70 text-indigo-900 hover:border-indigo-400 hover:bg-indigo-100'
                      }`}
                    >
                      {attr.name}
                      <span className="ml-1 text-[10px] font-normal opacity-80">
                        ({attr.branches[0]} / {attr.branches[1]})
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 italic">
                {isLockedSelected
                  ? 'Die Wurzel ist für diese Übung vorgegeben – klicke einen Kindknoten an.'
                  : 'Maximale Baumtiefe erreicht oder alle Attribute in diesem Pfad bereits genutzt. Wähle ein Blatt-Label.'}
              </p>
            )}
          </div>

          {/* Leaf Label choices */}
          <div className="rounded-lg border border-emerald-200/80 bg-white p-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-2 flex items-center gap-1">
              <Leaf className="h-3 w-3" />
              <span>Endknoten / Blatt (Label setzen)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {config.labels.map((lbl) => {
                const isCurrent = activeNode?.type === 'leaf' && activeNode.label === lbl;
                return (
                  <button
                    key={lbl}
                    type="button"
                    disabled={isLockedSelected}
                    onClick={() => handleAssignLeaf(lbl)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 ${
                      isCurrent
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-950 hover:border-emerald-400 hover:bg-emerald-100'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showCheckButtons && hasCheckableAnswer && onSubmit && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSubmit}
            disabled={!complete}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Entscheidungsbaum prüfen</span>
          </button>
          {!complete && (
            <span className="text-[11px] text-slate-500">
              Bitte besetze zuerst alle offenen Knoten („?“) mit einem Attribut oder einem Blatt-Label.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
