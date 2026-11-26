import { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_MACHINE_SCREW_CONFIGS,
  DEFAULT_MACHINE_PRESSFIT_CONFIGS,
  DEFAULT_MACHINE_AUDIT_LOGS
} from '../constants/formModalConstants';

export const DEFAULT_MACHINE_VALIDATION_KEYS = [
  {
    id: 1,
    step: 'ST01',
    keyName: 'BARCODE_MAIN',
    displayName: 'Mã vạch Mainboard',
    valueType: 'string',
    isRequired: true,
    isBypass: false,
    isVerify: true,
    isSfcKeyPart: true,
    isActive: true
  },
  {
    id: 2,
    step: 'ST01',
    keyName: 'MAC_ADDRESS',
    displayName: 'Địa chỉ MAC Card Mạng',
    valueType: 'string',
    isRequired: true,
    isBypass: false,
    isVerify: false,
    isSfcKeyPart: true,
    isActive: true
  },
  {
    id: 3,
    step: 'ST01',
    keyName: 'TORQUE_SCREW_01',
    displayName: 'Lực siết ốc vị trí #1',
    valueType: 'double',
    isRequired: false,
    isBypass: true,
    isVerify: false,
    isSfcKeyPart: false,
    isActive: true
  }
];

const DEFAULT_ROUTING_CONFIGS = [
  {
    id: 1,
    product: 'NVIDIA HGX B200',
    line: 'Line 01 - High-Speed SMT',
    step: 'ST01',
    twinStep: 11,
    mode: 0,
    allowCarrierSwap: true,
    isPicker: true,
    sfcTriggerStep: null,
    isActive: true
  },
  {
    id: 2,
    product: 'NVIDIA HGX B200',
    line: 'Line 01 - High-Speed SMT',
    step: 'ST01',
    twinStep: 12,
    mode: 0,
    allowCarrierSwap: false,
    isPicker: false,
    sfcTriggerStep: null,
    isActive: true
  }
];

export const DEFAULT_MACHINE_FORM_STATE = {
  customer: 'NVIDIA',
  factory: 'Nhà máy F01 - Bắc Ninh',
  floor: '1F',
  line: 'Line 01 - High-Speed SMT',
  lineName: 'Line 01 - High-Speed SMT',
  productName: 'NVIDIA HGX B200',
  productType: 'AI GPU Accelerator Board',
  groupName: 'SMT Surface Mount Group A',
  machineName: '',
  stationIp: '',
  hostName: '',
  step: 'ST01 - Solder Paste Printing (SPP)',
  description: '',
  stationCode: '',
  sequenceOrder: 1,
  targetUph: 120,
  targetCycleTime: 30.0,
  warningTolerance: 5.0,
  enableUphMonitoring: true,
  isActive: true,
  isAutoLine: true,
  isSfcPreCheck: true,
  isSfcStation: true,
  sendSfcOnPassOnly: false,
  allowFailPassThrough: true,
  validationKeys: DEFAULT_MACHINE_VALIDATION_KEYS,
  stepRouting: { mainKey: 'BARCODE_MAIN', mode: 0 },
  routingConfigs: DEFAULT_ROUTING_CONFIGS,
  uphConfig: {
    targetUph: 120,
    targetCycleTime: 30.0,
    warningTolerance: 5.0,
    enableUphMonitoring: true
  },
  screwConfigs: DEFAULT_MACHINE_SCREW_CONFIGS,
  pressfitConfigs: DEFAULT_MACHINE_PRESSFIT_CONFIGS,
  auditLogs: DEFAULT_MACHINE_AUDIT_LOGS
};

const IP_REGEX = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

const buildInitialFormState = (initialData, isEdit) => {
  if (!initialData || !isEdit) return DEFAULT_MACHINE_FORM_STATE;

  return {
    ...DEFAULT_MACHINE_FORM_STATE,
    ...initialData,
    line: initialData.line || initialData.lineName || DEFAULT_MACHINE_FORM_STATE.line,
    lineName: initialData.lineName || initialData.line || DEFAULT_MACHINE_FORM_STATE.lineName,
    validationKeys:
      Array.isArray(initialData.validationKeys) && initialData.validationKeys.length > 0
        ? initialData.validationKeys
        : DEFAULT_MACHINE_VALIDATION_KEYS,
    stepRouting: initialData.stepRouting || DEFAULT_MACHINE_FORM_STATE.stepRouting,
    routingConfigs:
      Array.isArray(initialData.routingConfigs) && initialData.routingConfigs.length > 0
        ? initialData.routingConfigs
        : DEFAULT_ROUTING_CONFIGS,
    uphConfig: initialData.uphConfig || {
      targetUph: initialData.targetUph ?? DEFAULT_MACHINE_FORM_STATE.targetUph,
      targetCycleTime: initialData.targetCycleTime ?? DEFAULT_MACHINE_FORM_STATE.targetCycleTime,
      warningTolerance: initialData.warningTolerance ?? 5.0,
      enableUphMonitoring: initialData.enableUphMonitoring ?? true
    },
    screwConfigs:
      Array.isArray(initialData.screwConfigs) && initialData.screwConfigs.length > 0
        ? initialData.screwConfigs
        : DEFAULT_MACHINE_SCREW_CONFIGS,
    pressfitConfigs:
      Array.isArray(initialData.pressfitConfigs) && initialData.pressfitConfigs.length > 0
        ? initialData.pressfitConfigs
        : DEFAULT_MACHINE_PRESSFIT_CONFIGS,
    auditLogs:
      Array.isArray(initialData.auditLogs) && initialData.auditLogs.length > 0
        ? initialData.auditLogs
        : DEFAULT_MACHINE_AUDIT_LOGS
  };
};

export default function useMachineConfigForm({ isOpen, isEdit, initialData, onSubmit, t }) {
  const [formData, setFormData] = useState(DEFAULT_MACHINE_FORM_STATE);
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState('machine-config');

  useEffect(() => {
    setFormData(buildInitialFormState(initialData, isEdit));
    setErrors({});
    setActiveTab('machine-config');
  }, [initialData, isEdit, isOpen]);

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
        stationCode:
          formData.stationCode?.trim() ||
          `MC-${formData.machineName.replace(/\s+/g, '-').slice(0, 8).toUpperCase()}`,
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
          enableUphMonitoring: formData.enableUphMonitoring ?? true
        }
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
    handleSubmit
  };
}

