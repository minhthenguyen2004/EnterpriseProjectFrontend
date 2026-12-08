import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import UphTaktTimeCard from './UphTaktTimeCard';
import UphExplanation from './UphExplanation';
import { DEFAULT_UPH_CONFIG } from '../../constants/formModalConstants';
import { saveUphConfig } from '../../../../../services/machineConfigApi';

/**
 * Tab 4: UPH Config (Cấu hình định mức sản lượng & nhịp chuyền Takt Time - uph_configs)
 */
export default function MachineUphConfigTab({
  formData = {},
  onChange,
  isFoxconn = false
}) {
  const { t } = useTranslation('machine');
  const machineId = formData?.id;
  const [feedbackToast, setFeedbackToast] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const currentUphConfig = {
    targetUph: formData.uphConfig?.targetUph ?? formData.targetUph ?? DEFAULT_UPH_CONFIG.targetUph,
    targetCycleTime: formData.uphConfig?.targetCycleTime ?? formData.targetCycleTime ?? DEFAULT_UPH_CONFIG.targetCycleTime,
    warningTolerance: formData.uphConfig?.warningTolerance ?? formData.warningTolerance ?? DEFAULT_UPH_CONFIG.warningTolerance,
    enableUphMonitoring: formData.uphConfig?.enableUphMonitoring ?? formData.enableUphMonitoring ?? DEFAULT_UPH_CONFIG.enableUphMonitoring
  };

  const showToast = (message, type = 'success') => {
    setFeedbackToast({ message, type });
    setTimeout(() => {
      setFeedbackToast(null);
    }, 3500);
  };

  const syncUphToForm = (cfg) => {
    if (!onChange) return;
    onChange('uphConfig', cfg);
    onChange('targetUph', cfg.targetUph);
    onChange('targetCycleTime', cfg.targetCycleTime);
    onChange('warningTolerance', cfg.warningTolerance);
    onChange('enableUphMonitoring', cfg.enableUphMonitoring);
  };

  const handleSaveUph = async (newUphConfig) => {
    if (isSaving) return;

    if (!machineId) {
      syncUphToForm({ ...newUphConfig, _saved: true });
      const monitoringStatus = newUphConfig.enableUphMonitoring
        ? t('modals.form.uphConfig.statusOn')
        : t('modals.form.uphConfig.statusOff');
      showToast(
        t('modals.form.uphConfig.toastSave', {
          uph: newUphConfig.targetUph,
          cycle: newUphConfig.targetCycleTime,
          status: monitoringStatus
        }),
        'success'
      );
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveUphConfig(machineId, newUphConfig);
      const normalized = {
        targetUph: saved?.targetUph ?? newUphConfig.targetUph,
        targetCycleTime: Number(saved?.targetCycleTime ?? newUphConfig.targetCycleTime),
        warningTolerance: Number(saved?.warningTolerance ?? newUphConfig.warningTolerance),
        enableUphMonitoring: saved?.enableUphMonitoring ?? newUphConfig.enableUphMonitoring,
      };
      syncUphToForm(normalized);

      const monitoringStatus = normalized.enableUphMonitoring
        ? t('modals.form.uphConfig.statusOn')
        : t('modals.form.uphConfig.statusOff');
      showToast(
        t('modals.form.uphConfig.toastSave', {
          uph: normalized.targetUph,
          cycle: normalized.targetCycleTime,
          status: monitoringStatus
        }),
        'success'
      );
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Không thể lưu cấu hình UPH.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar my-3 space-y-4 pr-1">
      {feedbackToast && (
        <div
          role="status"
          aria-live="polite"
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 shadow-lg transition-all ${
            feedbackToast.type === 'error'
              ? isFoxconn
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-rose-950/80 border-rose-800 text-rose-200'
              : isFoxconn
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-zinc-900 border-[#76B900] text-[#76B900]'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>{feedbackToast.type === 'error' ? '⚠️' : '✓'}</span>
            <span>{feedbackToast.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedbackToast(null)}
            className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <UphTaktTimeCard
        uphConfig={currentUphConfig}
        onSave={handleSaveUph}
        isFoxconn={isFoxconn}
      />

      <UphExplanation
        isFoxconn={isFoxconn}
        targetUph={currentUphConfig.targetUph}
        targetCycleTime={currentUphConfig.targetCycleTime}
        warningTolerance={currentUphConfig.warningTolerance}
      />
    </div>
  );
}
