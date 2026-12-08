import { useState, useEffect, useCallback } from 'react';
import {
  getValidationKeys,
  getRoutingConfigs,
  getUphConfig,
  getScrewConfigs,
  getPressfitConfigs,
  getMachineHistory,
} from '../../../../services/machineConfigApi';

export const DEFAULT_MACHINE_FORM_STATE = {
  customer: '',
  factory: '',
  floor: '',
  line: '',
  lineName: '',
  productName: '',
  productType: '',
  groupName: '',
  machineName: '',
  stationIp: '',
  hostName: '',
  step: '',
  description: '',
  targetUph: 120,
  targetCycleTime: 30.0,
  warningTolerance: 5.0,
  enableUphMonitoring: true,
  isActive: true,
  isAutoLine: false,
  isSfcPreCheck: false,
  isSfcStation: false,
  sendSfcOnPassOnly: false,
  allowFailPassThrough: false,
  validationKeys: [],
  stepRouting: { mainKey: '', mode: 0 },
  routingConfigs: [],
  uphConfig: {
    targetUph: 120,
    targetCycleTime: 30.0,
    warningTolerance: 5.0,
    enableUphMonitoring: true,
  },
  screwConfigs: [],
  pressfitConfigs: [],
  auditLogs: [],
};

const IP_REGEX = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

const buildInitialFormState = (initialData, isEdit) => {
  if (!initialData || !isEdit) return DEFAULT_MACHINE_FORM_STATE;

  return {
    ...DEFAULT_MACHINE_FORM_STATE,
    ...initialData,
    line: initialData.line || initialData.lineName || '',
    lineName: initialData.lineName || initialData.line || '',
    validationKeys: Array.isArray(initialData.validationKeys) ? initialData.validationKeys : [],
    stepRouting: initialData.stepRouting || DEFAULT_MACHINE_FORM_STATE.stepRouting,
    routingConfigs: Array.isArray(initialData.routingConfigs) ? initialData.routingConfigs : [],
    uphConfig: initialData.uphConfig || DEFAULT_MACHINE_FORM_STATE.uphConfig,
    screwConfigs: Array.isArray(initialData.screwConfigs) ? initialData.screwConfigs : [],
    pressfitConfigs: Array.isArray(initialData.pressfitConfigs) ? initialData.pressfitConfigs : [],
    auditLogs: Array.isArray(initialData.auditLogs) ? initialData.auditLogs : [],
  };
};

export default function useMachineConfigForm({ isOpen, isEdit, initialData, onSubmit, t }) {
  const [formData, setFormData] = useState(DEFAULT_MACHINE_FORM_STATE);
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState('machine-config');

  const loadSubConfigs = useCallback(async (machineId) => {
    if (!machineId) return;
    const [
      keysRes,
      routingRes,
      uphRes,
      screwRes,
      pressfitRes,
      historyRes,
    ] = await Promise.allSettled([
      getValidationKeys(machineId),
      getRoutingConfigs(machineId),
      getUphConfig(machineId),
      getScrewConfigs(machineId),
      getPressfitConfigs(machineId),
      getMachineHistory(machineId),
    ]);

    setFormData((prev) => {
      if (prev.id !== machineId) return prev;
      const next = { ...prev };
      if (keysRes.status === 'fulfilled' && Array.isArray(keysRes.value)) {
        next.validationKeys = keysRes.value;
      }
      if (routingRes.status === 'fulfilled' && routingRes.value) {
        next.stepRouting = routingRes.value.stepRouting || next.stepRouting;
        next.routingConfigs = Array.isArray(routingRes.value.routingConfigs)
          ? routingRes.value.routingConfigs
          : [];
      }
      if (uphRes.status === 'fulfilled' && uphRes.value) {
        const uph = {
          targetUph: uphRes.value.targetUph ?? 120,
          targetCycleTime: Number(uphRes.value.targetCycleTime ?? 30.0),
          warningTolerance: Number(uphRes.value.warningTolerance ?? 5.0),
          enableUphMonitoring: uphRes.value.enableUphMonitoring ?? true,
        };
        next.uphConfig = uph;
        next.targetUph = uph.targetUph;
        next.targetCycleTime = uph.targetCycleTime;
        next.warningTolerance = uph.warningTolerance;
        next.enableUphMonitoring = uph.enableUphMonitoring;
      }
      if (screwRes.status === 'fulfilled' && Array.isArray(screwRes.value)) {
        next.screwConfigs = screwRes.value;
      }
      if (pressfitRes.status === 'fulfilled' && Array.isArray(pressfitRes.value)) {
        next.pressfitConfigs = pressfitRes.value;
      }
      if (historyRes.status === 'fulfilled' && Array.isArray(historyRes.value)) {
        next.auditLogs = historyRes.value;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    setFormData(buildInitialFormState(initialData, isEdit));
    setErrors({});
    if (!isOpen) {
      setActiveTab('machine-config');
    }
  }, [initialData, isEdit, isOpen]);

  useEffect(() => {
    if (isOpen && isEdit && initialData?.id) {
      loadSubConfigs(initialData.id);
    }
  }, [isOpen, isEdit, initialData?.id, loadSubConfigs]);

  useEffect(() => {
    const normalizedKeys = (formData.validationKeys || []).map((k) =>
      String(k?.keyName || k?.displayName || '').trim().toUpperCase().replace(/_/g, ' ')
    );
    const hasScrewKey = normalizedKeys.some((k) => k === 'SCREW DATA');
    const hasPressfitKey = normalizedKeys.some((k) => k === 'PRESSFIT DATA');

    if (!formData.isAutoLine && activeTab !== 'machine-config') {
      setActiveTab('machine-config');
    } else if (activeTab === 'screw-config' && !hasScrewKey) {
      setActiveTab('machine-config');
    } else if (activeTab === 'pressfit-config' && !hasPressfitKey) {
      setActiveTab('machine-config');
    }
  }, [formData.isAutoLine, formData.validationKeys, activeTab]);

  const validate = useCallback(() => {
    const errs = {};
    if (!formData.machineName || !formData.machineName.trim()) {
      errs.machineName = t('modals.form.validation.machineNameRequired');
    }
    if (!formData.stationIp || !formData.stationIp.trim()) {
      errs.stationIp = t('modals.form.validation.stationIpRequired');
    } else if (!IP_REGEX.test(formData.stationIp.trim())) {
      errs.stationIp = t('modals.form.validation.stationIpInvalid');
    }
    if (!formData.hostName || !formData.hostName.trim()) {
      errs.hostName = t('modals.form.validation.hostNameRequired');
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [formData, t]);

  const handleFieldChange = useCallback((field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === 'line') updated.lineName = value;
      if (field === 'lineName') updated.line = value;
      return updated;
    });
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const handleSubmit = useCallback(
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!validate()) return;

      const finalData = {
        ...formData,
        lineName: formData.lineName || formData.line,
        validationKeys: Array.isArray(formData.validationKeys) ? formData.validationKeys : [],
        stepRouting: formData.stepRouting || { mainKey: 'BARCODE_MAIN', mode: 0 },
        routingConfigs: Array.isArray(formData.routingConfigs) ? formData.routingConfigs : [],
        targetUph: formData.uphConfig?.targetUph ?? formData.targetUph ?? 120,
        targetCycleTime: formData.uphConfig?.targetCycleTime ?? formData.targetCycleTime ?? 30.0,
        warningTolerance: formData.uphConfig?.warningTolerance ?? formData.warningTolerance ?? 5.0,
        enableUphMonitoring:
          formData.uphConfig?.enableUphMonitoring ?? formData.enableUphMonitoring ?? true,
        uphConfig: formData.uphConfig || {
          targetUph: formData.targetUph ?? 120,
          targetCycleTime: formData.targetCycleTime ?? 30.0,
          warningTolerance: formData.warningTolerance ?? 5.0,
          enableUphMonitoring: formData.enableUphMonitoring ?? true,
        },
      };

      onSubmit(finalData);
    },
    [formData, validate, onSubmit]
  );

  return {
    formData,
    errors,
    activeTab,
    setActiveTab,
    handleFieldChange,
    handleSubmit,
    reloadSubConfigs: loadSubConfigs,
  };
}
