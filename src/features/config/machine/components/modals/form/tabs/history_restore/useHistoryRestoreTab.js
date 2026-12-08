import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  getMachineConfigById,
  getMachineHistory,
  rollbackMachineHistory,
} from '../../../../../services/machineConfigApi';
import { mapMachineDetailFromApi } from '../../../../../mappers/machineConfigMapper';

export default function useHistoryRestoreTab({
  formData = {},
  onChange,
  onRefreshMachines,
  onReloadSubConfigs,
  t
}) {
  const machineId = formData?.id;
  const auditLogs = Array.isArray(formData.auditLogs) ? formData.auditLogs : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDiffLog, setSelectedDiffLog] = useState(null);
  const [confirmRollbackLog, setConfirmRollbackLog] = useState(null);
  const [feedbackToast, setFeedbackToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setFeedbackToast({ message, type });
    setTimeout(() => {
      setFeedbackToast(null);
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setFeedbackToast(null), []);

  useEffect(() => {
    if (!machineId) return;
    getMachineHistory(machineId)
      .then((logs) => {
        if (Array.isArray(logs)) {
          onChange?.('auditLogs', logs);
        }
      })
      .catch(() => {});
  }, [machineId, onChange]);

  const handleRefresh = useCallback(async () => {
    if (!machineId) {
      showToast(t('modals.form.historyRestore.toastRefresh'));
      return;
    }

    setIsRefreshing(true);
    try {
      const logs = await getMachineHistory(machineId);
      onChange?.('auditLogs', Array.isArray(logs) ? logs : []);
      showToast(t('modals.form.historyRestore.toastRefresh'));
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Không thể tải lịch sử cấu hình.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [machineId, onChange, showToast, t]);

  const handleViewDiff = useCallback((logItem) => setSelectedDiffLog(logItem), []);
  const handleCloseDiff = useCallback(() => setSelectedDiffLog(null), []);
  const handlePromptRollback = useCallback((logItem) => setConfirmRollbackLog(logItem), []);
  const handleCancelRollback = useCallback(() => setConfirmRollbackLog(null), []);

  const handleExecuteRollback = useCallback(async () => {
    if (!confirmRollbackLog || !machineId) return;

    const targetLog = confirmRollbackLog;
    setIsRefreshing(true);
    try {
      const updatedLogs = await rollbackMachineHistory(machineId, targetLog.id);
      onChange?.('auditLogs', Array.isArray(updatedLogs) ? updatedLogs : []);

      // Reload latest machine details & sub-configs if machine_configs or other tables changed
      const detail = await getMachineConfigById(machineId);
      if (detail) {
        const mapped = mapMachineDetailFromApi(detail);
        Object.keys(mapped).forEach((key) => onChange?.(key, mapped[key]));
      }
      await onReloadSubConfigs?.();
      onRefreshMachines?.();

      setConfirmRollbackLog(null);
      showToast(t('modals.form.historyRestore.toastRollbackSuccess', { id: targetLog.id }));
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Không thể hoàn tác cấu hình.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [confirmRollbackLog, machineId, onChange, onReloadSubConfigs, onRefreshMachines, showToast, t]);

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return auditLogs;
    const query = searchQuery.toLowerCase().trim();
    return auditLogs.filter((item) => {
      const fields = [
        String(item.id),
        item.timestamp,
        item.operatorId,
        item.operatorName,
        item.action,
        item.targetTable,
        item.description
      ];
      return fields.some((f) => (f || '').toLowerCase().includes(query));
    });
  }, [auditLogs, searchQuery]);

  return {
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
  };
}
