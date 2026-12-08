import { useTranslation } from 'react-i18next';
import AuditLogsTable from './AuditLogsTable';
import AuditLogDiffModal from './AuditLogDiffModal';
import AuditLogsExplanation from './AuditLogsExplanation';
import useHistoryRestoreTab from './useHistoryRestoreTab';

/**
 * Tab 7: History & Restore (Nhật Ký Kiểm Toán Thay Đổi & Hoàn Tác Cấu Hình)
 */
export default function MachineHistoryRestoreTab({
  formData = {},
  onChange,
  onRefreshMachines,
  onReloadSubConfigs,
  isFoxconn = false
}) {
  const { t } = useTranslation('machine');
  const {
    filteredLogs,
    searchQuery,
    setSearchQuery,
    isRefreshing,
    selectedDiffLog,
    confirmRollbackLog,
    feedbackToast,
    dismissToast,
    handleRefresh,
    handleViewDiff,
    handleCloseDiff,
    handlePromptRollback,
    handleCancelRollback,
    handleExecuteRollback
  } = useHistoryRestoreTab({ formData, onChange, onRefreshMachines, onReloadSubConfigs, t });

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar my-2 space-y-3 pr-1 pb-10">
      {/* Toast thông báo phản hồi thao tác */}
      {feedbackToast && (
        <div
          role="status"
          aria-live="polite"
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 shadow-lg transition-all ${
            feedbackToast.type === 'error'
              ? isFoxconn
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-rose-950/80 border-rose-800 text-rose-200'
              : feedbackToast.type === 'info'
              ? isFoxconn
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-amber-950/80 border-amber-800 text-amber-200'
              : isFoxconn
              ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
              : 'bg-zinc-900 border-[#76B900] text-[#76B900]'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>{feedbackToast.type === 'error' ? '⚠️' : '✓'}</span>
            <span>{feedbackToast.message}</span>
          </span>
          <button
            type="button"
            onClick={dismissToast}
            className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bảng Nhật Ký Kiểm Toán (kèm nút Refresh trên cùng của bảng) */}
      <AuditLogsTable
        logs={filteredLogs}
        searchQuery={searchQuery}
        isRefreshing={isRefreshing}
        isFoxconn={isFoxconn}
        onSearchChange={setSearchQuery}
        onRefresh={handleRefresh}
        onViewDiff={handleViewDiff}
        onRollback={handlePromptRollback}
      />

      {/* Khung giải nghĩa quy chuẩn kiểm toán & hoàn tác */}
      <AuditLogsExplanation isFoxconn={isFoxconn} />

      {/* Modal xem đối chiếu Diff Before vs After */}
      <AuditLogDiffModal
        logItem={selectedDiffLog}
        isOpen={Boolean(selectedDiffLog)}
        isFoxconn={isFoxconn}
        onClose={handleCloseDiff}
        onRollback={handlePromptRollback}
      />

      {/* Dialog xác nhận hoàn tác Rollback an toàn */}
      {confirmRollbackLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl transition-all ${
              isFoxconn
                ? 'bg-white border-slate-200 text-slate-800'
                : 'bg-zinc-950 border-zinc-800 text-zinc-100 shadow-[0_0_40px_rgba(0,0,0,0.8)]'
            }`}
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h4 className={`text-sm font-black uppercase ${isFoxconn ? 'text-indigo-600' : 'text-indigo-400'}`}>
                  {t('modals.form.historyRestore.confirmRollbackTitle')}
                </h4>
                <p className={`text-xs ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
                  {t('modals.form.historyRestore.confirmRollbackVersion', { id: confirmRollbackLog.id })}
                </p>
              </div>
            </div>

            <p className={`text-xs leading-relaxed mb-3 ${isFoxconn ? 'text-slate-600' : 'text-zinc-300'}`}>
              {t('modals.form.historyRestore.confirmRollbackMsg', {
                target: confirmRollbackLog.targetTable,
                time: confirmRollbackLog.timestamp,
                operator: `${confirmRollbackLog.operatorId} - ${confirmRollbackLog.operatorName}`
              })}
            </p>

            <div className={`p-2.5 rounded-xl border mb-4 text-xs italic border-inherit ${isFoxconn ? 'bg-slate-50 text-slate-700' : 'bg-zinc-900 text-zinc-200'}`}>
              &ldquo;{confirmRollbackLog.description}&rdquo;
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCancelRollback}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isFoxconn
                    ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                }`}
              >
                {t('modals.form.historyRestore.btnCancel')}
              </button>

              <button
                type="button"
                onClick={handleExecuteRollback}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer ${
                  isFoxconn
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-[0_0_15px_rgba(99,102,241,0.4)]'
                }`}
              >
                <span>⏪</span>
                <span>{t('modals.form.historyRestore.btnConfirmRollback')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
