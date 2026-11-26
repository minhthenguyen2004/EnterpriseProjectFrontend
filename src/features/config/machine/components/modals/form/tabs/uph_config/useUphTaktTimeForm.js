import { useState, useEffect, useCallback } from 'react';

export default function useUphTaktTimeForm({ uphConfig = {}, onSave, t }) {
  const [formState, setFormState] = useState({
    targetUph: uphConfig.targetUph ?? 120,
    targetCycleTime: uphConfig.targetCycleTime ?? 30.0,
    warningTolerance: uphConfig.warningTolerance ?? 5.0,
    enableUphMonitoring: uphConfig.enableUphMonitoring ?? true
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    setFormState({
      targetUph: uphConfig.targetUph ?? 120,
      targetCycleTime: uphConfig.targetCycleTime ?? 30.0,
      warningTolerance: uphConfig.warningTolerance ?? 5.0,
      enableUphMonitoring: uphConfig.enableUphMonitoring ?? true
    });
  }, [uphConfig]);

  const handleUphChange = useCallback((e) => {
    const rawVal = e.target.value;
    if (rawVal === '') {
      setFormState((prev) => ({ ...prev, targetUph: '', targetCycleTime: '' }));
      return;
    }

    const uphNum = parseFloat(rawVal);
    if (!isNaN(uphNum) && uphNum > 0) {
      const calculatedCycleTime = parseFloat((3600 / uphNum).toFixed(2));
      setFormState((prev) => ({
        ...prev,
        targetUph: uphNum,
        targetCycleTime: calculatedCycleTime
      }));
      setErrors((prev) => (prev.targetUph ? { ...prev, targetUph: undefined } : prev));
    } else {
      setFormState((prev) => ({ ...prev, targetUph: rawVal }));
    }
  }, []);

  const handleCycleTimeChange = useCallback((e) => {
    const rawVal = e.target.value;
    if (rawVal === '') {
      setFormState((prev) => ({ ...prev, targetCycleTime: '', targetUph: '' }));
      return;
    }

    const ctNum = parseFloat(rawVal);
    if (!isNaN(ctNum) && ctNum > 0) {
      const calculatedUph = Math.round(3600 / ctNum);
      setFormState((prev) => ({
        ...prev,
        targetCycleTime: ctNum,
        targetUph: calculatedUph
      }));
      setErrors((prev) =>
        prev.targetCycleTime ? { ...prev, targetCycleTime: undefined } : prev
      );
    } else {
      setFormState((prev) => ({ ...prev, targetCycleTime: rawVal }));
    }
  }, []);

  const handleToleranceChange = useCallback((e) => {
    const rawVal = e.target.value;
    if (rawVal === '') {
      setFormState((prev) => ({ ...prev, warningTolerance: '' }));
      return;
    }

    const tolNum = parseFloat(rawVal);
    setFormState((prev) => ({
      ...prev,
      warningTolerance: isNaN(tolNum) ? rawVal : tolNum
    }));
    setErrors((prev) =>
      prev.warningTolerance ? { ...prev, warningTolerance: undefined } : prev
    );
  }, []);

  const handleToggleMonitoring = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      enableUphMonitoring: !prev.enableUphMonitoring
    }));
  }, []);

  const handleSave = useCallback(() => {
    const errs = {};
    const uphNum = parseFloat(formState.targetUph);
    const ctNum = parseFloat(formState.targetCycleTime);
    const tolNum = parseFloat(formState.warningTolerance);

    if (isNaN(uphNum) || uphNum <= 0) {
      errs.targetUph = t('modals.form.uphConfig.errUphPositive');
    }
    if (isNaN(ctNum) || ctNum <= 0) {
      errs.targetCycleTime = t('modals.form.uphConfig.errCyclePositive');
    }
    if (isNaN(tolNum) || tolNum < 0 || tolNum > 100) {
      errs.warningTolerance = t('modals.form.uphConfig.errToleranceRange');
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    if (onSave) {
      onSave({
        targetUph: uphNum,
        targetCycleTime: ctNum,
        warningTolerance: tolNum,
        enableUphMonitoring: Boolean(formState.enableUphMonitoring)
      });
    }
  }, [formState, onSave, t]);

  return {
    formState,
    errors,
    isEnabled: Boolean(formState.enableUphMonitoring),
    handleUphChange,
    handleCycleTimeChange,
    handleToleranceChange,
    handleToggleMonitoring,
    handleSave
  };
}

