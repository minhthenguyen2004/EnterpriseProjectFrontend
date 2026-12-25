import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';

function formatJsonValue(val) {
  if (val === undefined || val === null) return '""';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return JSON.stringify(val);
}

function getValueColorClass(val) {
  if (val === undefined || val === null || typeof val === 'string') return 'text-[#ce9178]';
  if (typeof val === 'number') return 'text-[#b5cea8]';
  if (typeof val === 'boolean') return 'text-[#569cd6]';
  return 'text-[#d4d4d4]';
}

function JsonCodeBlock({ title, badgeColor, stateObj, allKeys, changedSet }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-[#1e1e1e] overflow-hidden shadow-inner">
      <div className="px-4 py-2 bg-[#252526] border-b border-zinc-800 flex items-center justify-between">
        <span className={`text-xs font-bold ${badgeColor}`}>{title}</span>
        <span className="text-[10px] font-mono text-zinc-400">JSON</span>
      </div>
      <pre className="p-4 font-mono text-xs leading-relaxed overflow-x-auto max-h-96 text-[#d4d4d4]">
        <div className="text-[#ffd700]">{'{'}</div>
        {allKeys.map((key, idx) => {
          const val = stateObj?.[key];
          const isChanged = changedSet.has(key);
          const comma = idx < allKeys.length - 1 ? ',' : '';
          return (
            <div
              key={key}
              className={`pl-4 rounded px-1 -mx-1 ${
                isChanged ? 'bg-amber-400/15 font-extrabold' : ''
              }`}
            >
              <span className="text-[#9cdcfe]">"{key}"</span>
              <span className="text-[#d4d4d4]">: </span>
              <span className={getValueColorClass(val)}>{formatJsonValue(val)}</span>
              <span className="text-[#d4d4d4]">{comma}</span>
            </div>
          );
        })}
        <div className="text-[#ffd700]">{'}'}</div>
      </pre>
    </div>
  );
}

/**
 * ActionLogDiffModal
 * Modal đối soát trực quan dữ liệu Cũ (Before) và Mới (After) dưới dạng JSON syntax-highlighted.
 */
export default function ActionLogDiffModal({ isOpen, onClose, log }) {
  const { t } = useTranslation('autoline');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const [copied, setCopied] = useState(false);

  if (!isOpen || !log) return null;

  const beforeState = log.diff?.beforeState || {};
  const afterState = log.diff?.afterState || {};
  const changedFields = log.diff?.changedFields || [];

  const allKeys = Array.from(
    new Set([...Object.keys(beforeState), ...Object.keys(afterState)])
  );
  const changedSet = new Set([
    ...changedFields,
    ...allKeys.filter((k) => JSON.stringify(beforeState[k]) !== JSON.stringify(afterState[k])),
  ]);

  const handleCopyDiff = () => {
    const diffPayload = {
      actionId: log.id,
      targetCode: log.targetCode,
      targetTable: log.targetTable,
      changedFields: Array.from(changedSet),
      beforeState: Object.keys(beforeState).length > 0 ? beforeState : '',
      afterState: Object.keys(afterState).length > 0 ? afterState : '',
    };
    navigator.clipboard.writeText(JSON.stringify(diffPayload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className={`w-full max-w-4xl rounded-2xl border shadow-2xl flex flex-col max-h-[90vh] overflow-hidden ${
          isFoxconn
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-zinc-900 border-zinc-700 text-white'
        }`}
      >
        {/* Header */}
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl ${
                isFoxconn ? 'bg-indigo-50 text-indigo-600' : 'bg-indigo-500/10 text-indigo-400'
              }`}
            >
              <span className="text-lg">⚖️</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider">
                  {t('control.actionLogs.diffModal.title')}
                </h3>
                <span className="font-semibold text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                  {log.id}
                </span>
              </div>
              <p className={`text-xs ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
                {t('control.actionLogs.diffModal.targetLabel')}{' '}
                <strong className={`font-semibold ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`}>
                  {log.targetCode}
                </strong>{' '}
                | {t('control.actionLogs.diffModal.tableLabel')}{' '}
                <strong className={`font-semibold ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>
                  {log.targetTable}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyDiff}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                isFoxconn
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-slate-100 border-zinc-700'
              }`}
            >
              {copied ? t('control.actionLogs.diffModal.copied') : t('control.actionLogs.diffModal.copyDiff')}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body: JSON Syntax Highlighted Side-by-Side */}
        <div className="p-6 overflow-y-auto text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <JsonCodeBlock
              title={`🔴 ${t('control.actionLogs.diffModal.oldSnapshotJson')}`}
              badgeColor="text-rose-400"
              stateObj={beforeState}
              allKeys={allKeys}
              changedSet={changedSet}
            />
            <JsonCodeBlock
              title={`🟢 ${t('control.actionLogs.diffModal.newSnapshotJson')}`}
              badgeColor="text-emerald-400"
              stateObj={afterState}
              allKeys={allKeys}
              changedSet={changedSet}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isFoxconn
                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
            }`}
          >
            {t('control.actionLogs.diffModal.btnClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
