import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';
import MachineFormLeftInputs from './form/left_panel/MachineFormLeftInputs';
import MachineFormTopTabs from './form/navigation/MachineFormTopTabs';
import MachineFormContentSwitcher from './form/MachineFormContentSwitcher';
import useMachineConfigForm from './form/hooks/useMachineConfigForm';

export default function MachineConfigFormModal({
  isOpen,
  mode = 'create',
  title,
  submitButtonText,
  initialData,
  isSubmitting = false,
  onRefreshMachines,
  onClose,
  onSubmit
}) {
  const { t } = useTranslation('machine');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const isEdit = mode === 'edit';

  const {
    formData,
    errors,
    activeTab,
    setActiveTab,
    handleFieldChange,
    handleSubmit,
    reloadSubConfigs
  } = useMachineConfigForm({ isOpen, isEdit, initialData, onSubmit, t });

  if (!isOpen) return null;

  const normalizedValidationKeys = (formData.validationKeys || []).map((k) =>
    String(k?.keyName || k?.displayName || '').trim().toUpperCase().replace(/_/g, ' ')
  );
  const hasScrewKey = normalizedValidationKeys.some((k) => k === 'SCREW DATA');
  const hasPressfitKey = normalizedValidationKeys.some((k) => k === 'PRESSFIT DATA');
  const isAutoLine = Boolean(formData.isAutoLine);
  const enabledFlagsCount = [
    formData.isAutoLine,
    formData.isSfcPreCheck,
    formData.isSfcStation,
    formData.sendSfcOnPassOnly,
    formData.allowFailPassThrough,
  ].filter(Boolean).length;

  const tabCounts = {
    'machine-config': enabledFlagsCount,
    'validation-keys': (formData.validationKeys || []).length,
    'routing-configs': (formData.routingConfigs || []).length,
    'uph-config': (formData.uphConfig?.id || formData.uphConfig?.enableUphMonitoring) ? 1 : 0,
    'screw-config': (formData.screwConfigs || []).length,
    'pressfit-config': (formData.pressfitConfigs || []).length,
    'history-restore': (formData.auditLogs || []).length,
  };

  // Tiêu đề động: ưu tiên prop title từ ngoài truyền vào, nếu không thì dùng fallback theo mode
  const modalDisplayTitle = title || (
    isEdit
      ? t('modals.form.editTitle', { name: formData.machineName || '' })
      : t('modals.form.createTitle')
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md transition-opacity animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-[96vw] max-w-[1750px] h-[92vh] max-h-240 rounded-2xl border shadow-2xl flex flex-col overflow-hidden transition-all ${
          isFoxconn
            ? 'bg-white border-slate-200 text-slate-800 shadow-slate-400/30'
            : 'bg-zinc-900 border-zinc-800 text-white shadow-[0_0_60px_rgba(0,0,0,0.85)]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header of the Modal */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 ${
            isFoxconn ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${
                isFoxconn ? 'bg-blue-100 text-blue-700' : 'bg-zinc-800 text-[#76B900]'
              }`}
            >
              {isEdit ? '✏️' : '⚡'}
            </div>
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                <span>{t('modals.form.workspace')}</span>
                <span>•</span>
                <span className={isFoxconn ? 'text-blue-700' : 'text-[#76B900]'}>
                  {isEdit ? t('modals.form.modeUpdate') : t('modals.form.modeCreate')}
                </span>
                <span>•</span>
                <span className="px-1.5 py-0.2 rounded bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                  {isEdit ? t('modals.form.statusActive') : t('modals.form.statusDraft')}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black tracking-tight truncate max-w-2xl">
                {modalDisplayTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-[11px] text-slate-400 dark:text-zinc-500 font-mono">
              {t('modals.form.escToClose')}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title={t('modals.form.closeTooltip')}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modal Main Body: 1/3 Left Panel & 2/3 Right Panel */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden p-4 sm:p-5 gap-5">
          {/* 1/3 Bên Trái: 12 trường text input & nút Create Machine */}
          <div className="w-full lg:w-[35%] xl:w-[32%] flex flex-col shrink-0">
            <MachineFormLeftInputs
              formData={formData}
              errors={errors}
              onChange={handleFieldChange}
              mode={mode}
              submitButtonText={submitButtonText}
              onClose={onClose}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              isFoxconn={isFoxconn}
            />
          </div>

          {/* 2/3 Còn Lại: 7 Tab ở phía Top & Vùng Placeholder bên dưới */}
          <div className="w-full lg:w-[65%] xl:w-[68%] flex flex-col flex-1 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-zinc-800 pt-4 lg:pt-0 lg:pl-5 min-w-0 min-h-0">
            {/* Top Navigation Bar: Dynamic Tabs */}
            <MachineFormTopTabs
              activeTab={activeTab}
              onTabChange={setActiveTab}
              isAutoLine={isAutoLine}
              hasScrewKey={hasScrewKey}
              hasPressfitKey={hasPressfitKey}
              tabCounts={tabCounts}
              isFoxconn={isFoxconn}
            />

            {/* Content Switcher for Selected Tab (Modularized tabs) */}
            <MachineFormContentSwitcher
              activeTab={activeTab}
              machineName={formData.machineName}
              formData={formData}
              onChange={handleFieldChange}
              onRefreshMachines={onRefreshMachines}
              onReloadSubConfigs={() => formData?.id && reloadSubConfigs(formData.id)}
              isFoxconn={isFoxconn}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
