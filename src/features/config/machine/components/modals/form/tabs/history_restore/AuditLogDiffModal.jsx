import { useTranslation } from 'react-i18next';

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
 * Modal đối chiếu chi tiết Trước vs Sau (Audit Log Diff Viewer Modal)
 * Hiển thị rõ ràng các trường dữ liệu thay đổi giữa 2 phiên bản: Before (Trước) vs After (Sau).
 */
export default function AuditLogDiffModal({
  logItem,
  isOpen,
  isFoxconn = false,
  onClose,
  onRollback
}) {
  const { t } = useTranslation('machine');
  if (!isOpen || !logItem) return null;

  const diffData = logItem.diff || {};
  const beforeObj = diffData.before || {};
  const afterObj = diffData.after || {};

  // Gom tất cả các keys từ cả Before và After
  const allKeys = Array.from(
    new Set([...Object.keys(beforeObj || {}), ...Object.keys(afterObj || {})])
  );
  const changedSet = new Set(
    allKeys.filter((k) => JSON.stringify(beforeObj?.[k]) !== JSON.stringify(afterObj?.[k]))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div
        className={`w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] transition-all ${
          isFoxconn
            ? 'bg-white border-slate-200 text-slate-800'
            : 'bg-zinc-950 border-zinc-800 text-zinc-100 shadow-[0_0_50px_rgba(0,0,0,0.8)]'
        }`}
      >
        {/* Header Modal */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between gap-3 ${
            isFoxconn ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-lg">🔍</span>
            <div>
              <div className="flex items-center gap-2">
                <h3
                  className={`text-sm font-black uppercase tracking-wider ${
                    isFoxconn ? 'text-[#002766]' : 'text-[#76B900]'
                  }`}
                >
                  {t('modals.form.historyRestore.diffModal.title')}
                </h3>
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                  isFoxconn ? 'bg-blue-100 text-blue-800' : 'bg-zinc-800 text-zinc-200'
                }`}>
                  {t('modals.form.historyRestore.diffModal.logId', { id: logItem.id })}
                </span>
              </div>
              <p className={`text-[11px] mt-0.5 ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
                <span className={`font-mono font-bold ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>
                  {t('modals.form.historyRestore.diffModal.target', { target: logItem.targetTable })}
                </span>{' '}
                | <span className="font-bold">{t('modals.form.historyRestore.diffModal.action', { action: logItem.action })}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-100 hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Info bar: Time & Operator */}
        <div
          className={`px-5 py-2.5 border-b text-xs flex flex-wrap items-center justify-between gap-2 ${
            isFoxconn ? 'bg-blue-50/60 border-slate-200' : 'bg-zinc-900/40 border-zinc-800/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="text-slate-400 dark:text-zinc-500">
              {t('modals.form.historyRestore.diffModal.time', { time: '' }).split(':')[0]}:
            </span>
            <span className="font-mono font-bold">{logItem.timestamp}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 dark:text-zinc-500">
              {t('modals.form.historyRestore.diffModal.operator', { operator: '' }).split(':')[0]}:
            </span>
            <span
              className={`font-bold px-2 py-0.5 rounded ${
                isFoxconn ? 'bg-white text-blue-900 border border-blue-200' : 'bg-zinc-800 text-[#76B900]'
              }`}
            >
              {logItem.operatorId} - {logItem.operatorName}
            </span>
          </div>
        </div>

        {/* Description box */}
        <div className={`px-5 py-2.5 border-b border-inherit text-xs ${isFoxconn ? 'bg-slate-50/60' : 'bg-zinc-900/40'}`}>
          <p className={`text-[11px] font-bold mb-0.5 ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
            {t('modals.form.historyRestore.diffModal.descLabel')}
          </p>
          <p className={`italic ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>{logItem.description}</p>
        </div>

        {/* Diff content JSON: Before vs After */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
          {allKeys.length === 0 ? (
            <div className="py-8 text-center text-xs opacity-60">
              {t('modals.form.historyRestore.diffModal.noDiff')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <JsonCodeBlock
                title={`🔴 ${t('modals.form.historyRestore.diffModal.colBefore')}`}
                badgeColor="text-rose-400"
                stateObj={beforeObj}
                allKeys={allKeys}
                changedSet={changedSet}
              />
              <JsonCodeBlock
                title={`🟢 ${t('modals.form.historyRestore.diffModal.colAfter')}`}
                badgeColor="text-emerald-400"
                stateObj={afterObj}
                allKeys={allKeys}
                changedSet={changedSet}
              />
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div
          className={`px-5 py-3 border-t flex items-center justify-between gap-3 ${
            isFoxconn ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900 border-zinc-800'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isFoxconn
                ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
            }`}
          >
            {t('modals.form.historyRestore.diffModal.btnClose')}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              if (onRollback) onRollback(logItem);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer ${
              isFoxconn
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-[0_0_15px_rgba(99,102,241,0.4)]'
            }`}
          >
            <span>⏪</span>
            <span>{t('modals.form.historyRestore.diffModal.btnRollbackThis')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
