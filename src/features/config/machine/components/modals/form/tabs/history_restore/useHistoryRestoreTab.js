import { useState, useMemo, useCallback } from 'react';
import { DEFAULT_MACHINE_AUDIT_LOGS } from '../../constants/formModalConstants';

const formatNowTimestamp = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

export default function useHistoryRestoreTab({ formData = {}, onChange, t }) {
  const auditLogs =
    Array.isArray(formData.auditLogs) && formData.auditLogs.length > 0
      ? formData.auditLogs
      : DEFAULT_MACHINE_AUDIT_LOGS;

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

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast(t('modals.form.historyRestore.toastRefresh'));
    }, 400);
  }, [showToast, t]);

  const handleViewDiff = useCallback((logItem) => setSelectedDiffLog(logItem), []);
  const handleCloseDiff = useCallback(() => setSelectedDiffLog(null), []);
  const handlePromptRollback = useCallback((logItem) => setConfirmRollbackLog(logItem), []);
  const handleCancelRollback = useCallback(() => setConfirmRollbackLog(null), []);

  const handleExecuteRollback = useCallback(() => {
    if (!confirmRollbackLog) return;

    const targetLog = confirmRollbackLog;
    const newAuditRecord = {
      id: Date.now(),
      timestamp: formatNowTimestamp(),
      operatorId: 'V99999',
      operatorName: 'System Admin',
      action: 'ROLLBACK',
      targetTable: targetLog.targetTable,
      description: t('modals.form.historyRestore.rollbackDescription', {
        id: targetLog.id,
        opId: targetLog.operatorId,
        opName: targetLog.operatorName
      }),
      diff: {
        before: targetLog.diff?.after || null,
        after: targetLog.diff?.before || null
      }
    };

    const updatedLogs = [newAuditRecord, ...auditLogs];

    if (onChange) {
      onChange('auditLogs', updatedLogs);

      if (targetLog.diff?.before) {
        const beforeData = targetLog.diff.before;
        if (targetLog.targetTable === 'machine_config') {
          Object.keys(beforeData).forEach((key) => {
            onChange(key, beforeData[key]);
          });
        } else if (targetLog.targetTable === 'uph_config') {
          onChange('uphConfig', {
            ...(formData.uphConfig || {}),
            ...beforeData
          });
        }
      }
    }

    setConfirmRollbackLog(null);
    showToast(t('modals.form.historyRestore.toastRollbackSuccess', { id: targetLog.id }));
  }, [confirmRollbackLog, auditLogs, formData.uphConfig, onChange, showToast, t]);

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

