import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import StepRoutingConfigCard from './StepRoutingConfigCard';
import TwinStepInputCard from './TwinStepInputCard';
import RoutingConfigsTable from './RoutingConfigsTable';
import RoutingExplanation from './RoutingExplanation';
import { DEFAULT_STEP_ROUTING } from '../../constants/formModalConstants';
import {
  saveStepRoutingSettings,
  createTwinStep,
  updateTwinStep,
  deleteTwinStep,
} from '../../../../../services/machineConfigApi';

/**
 * Tab 3: Routing Configs (Cấu hình định tuyến & trạm song song - step_configs)
 */
export default function MachineRoutingConfigsTab({
  formData = {},
  onChange,
  isFoxconn = false
}) {
  const { t } = useTranslation('machine');
  const machineId = formData?.id;
  const defaultProduct = formData.productType
    ? `${formData.productName || ''}(${formData.productType})`
    : (formData.productName || '');
  const defaultLine = formData.line || formData.lineName || '';
  const defaultStepCode = String(formData.step || '').split(' - ')[0].trim();

  const suggestedKeys = Array.isArray(formData.validationKeys)
    ? formData.validationKeys.map(k => k.keyName).filter(Boolean)
    : [];

  const [stepRoutingState, setStepRoutingState] = useState({
    mainKey: formData.stepRouting?.mainKey || DEFAULT_STEP_ROUTING.mainKey,
    mode: formData.stepRouting?.mode !== undefined ? formData.stepRouting.mode : DEFAULT_STEP_ROUTING.mode
  });
  const [stepRoutingErrors, setStepRoutingErrors] = useState({});

  useEffect(() => {
    setStepRoutingState({
      mainKey: formData.stepRouting?.mainKey || DEFAULT_STEP_ROUTING.mainKey,
      mode: formData.stepRouting?.mode !== undefined ? formData.stepRouting.mode : DEFAULT_STEP_ROUTING.mode
    });
  }, [formData.stepRouting]);

  const routingConfigs = Array.isArray(formData.routingConfigs) ? formData.routingConfigs : [];

  const initialTwinForm = {
    twinStep: '',
    allowCarrierSwap: false,
    isPicker: false
  };

  const [twinStepForm, setTwinStepForm] = useState(initialTwinForm);
  const [editingId, setEditingId] = useState(null);
  const [twinStepErrors, setTwinStepErrors] = useState({});
  const [feedbackToast, setFeedbackToast] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (message, type = 'success') => {
    setFeedbackToast({ message, type });
    setTimeout(() => {
      setFeedbackToast(null);
    }, 3500);
  };

  const getApiErr = (err, fallback) =>
    err?.response?.data?.message || err?.message || fallback;

  const handleStepFieldChange = (field, value) => {
    setStepRoutingState(prev => ({ ...prev, [field]: value }));
    if (stepRoutingErrors[field]) {
      setStepRoutingErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSaveStepConfig = async () => {
    if (isSaving) return;
    const errors = {};
    if (!stepRoutingState.mainKey?.trim()) {
      errors.mainKey = t('modals.form.routingConfigs.errMainKeyRequired');
    }

    if (Object.keys(errors).length > 0) {
      setStepRoutingErrors(errors);
      return;
    }

    const updatedStepRouting = {
      mainKey: stepRoutingState.mainKey.trim().toUpperCase(),
      mode: Number(stepRoutingState.mode),
      _saved: true
    };

    if (!machineId) {
      onChange?.('stepRouting', updatedStepRouting);
      showToast(
        t('modals.form.routingConfigs.toastSaveStep', {
          key: updatedStepRouting.mainKey,
          mode: updatedStepRouting.mode
        }),
        'success'
      );
      return;
    }

    setIsSaving(true);
    try {
      const response = await saveStepRoutingSettings(machineId, {
        mainKey: updatedStepRouting.mainKey,
        mode: updatedStepRouting.mode
      });
      if (response) {
        onChange?.('stepRouting', response.stepRouting || updatedStepRouting);
        if (Array.isArray(response.routingConfigs)) {
          onChange?.('routingConfigs', response.routingConfigs);
        }
      }
      showToast(
        t('modals.form.routingConfigs.toastSaveStep', {
          key: updatedStepRouting.mainKey,
          mode: updatedStepRouting.mode
        }),
        'success'
      );
    } catch (err) {
      showToast(getApiErr(err, 'Không thể lưu cấu hình Step Routing.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTwinFieldChange = (field, value) => {
    setTwinStepForm(prev => ({ ...prev, [field]: value }));
    if (twinStepErrors[field]) {
      setTwinStepErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleCancelTwinStep = () => {
    setTwinStepForm(initialTwinForm);
    setEditingId(null);
    setTwinStepErrors({});
  };

  const handleSaveTwinStep = async () => {
    if (isSaving) return;
    const errors = {};
    const parsedNumber = Number(twinStepForm.twinStep);

    if (String(twinStepForm.twinStep ?? '').trim() === '') {
      errors.twinStep = t('modals.form.routingConfigs.errTwinRequired');
    } else if (isNaN(parsedNumber) || parsedNumber < 0) {
      errors.twinStep = t('modals.form.routingConfigs.errTwinNumber');
    } else {
      const isDuplicate = routingConfigs.some(
        item => item.id !== editingId && Number(item.twinStep) === parsedNumber
      );
      if (isDuplicate) {
        errors.twinStep = t('modals.form.routingConfigs.errTwinDuplicate', { step: parsedNumber });
      }
    }

    if (Object.keys(errors).length > 0) {
      setTwinStepErrors(errors);
      return;
    }

    const payload = {
      twinStep: parsedNumber,
      mode: Number(stepRoutingState.mode),
      allowCarrierSwap: !!twinStepForm.allowCarrierSwap,
      isPicker: !!twinStepForm.isPicker
    };

    if (!machineId) {
      let updatedConfigs;
      if (editingId) {
        updatedConfigs = routingConfigs.map(item =>
          item.id === editingId ? { ...item, ...payload } : item
        );
        showToast(t('modals.form.routingConfigs.toastUpdateTwin', { step: parsedNumber }), 'success');
      } else {
        const newItem = {
          id: Date.now(),
          product: defaultProduct,
          line: defaultLine,
          step: defaultStepCode,
          ...payload,
          sfcTriggerStep: null,
          isActive: true
        };
        updatedConfigs = [...routingConfigs, newItem];
        showToast(t('modals.form.routingConfigs.toastAddTwin', { step: parsedNumber }), 'success');
      }
      onChange?.('routingConfigs', updatedConfigs);
      handleCancelTwinStep();
      return;
    }

    setIsSaving(true);
    try {
      let updatedConfigs;
      if (editingId) {
        const saved = await updateTwinStep(machineId, editingId, payload);
        updatedConfigs = routingConfigs.map(item => (item.id === editingId ? saved : item));
        showToast(t('modals.form.routingConfigs.toastUpdateTwin', { step: parsedNumber }), 'success');
      } else {
        const saved = await createTwinStep(machineId, payload);
        updatedConfigs = [...routingConfigs, saved];
        showToast(t('modals.form.routingConfigs.toastAddTwin', { step: parsedNumber }), 'success');
      }
      onChange?.('routingConfigs', updatedConfigs);
      handleCancelTwinStep();
    } catch (err) {
      showToast(getApiErr(err, 'Không thể lưu cấu hình Twin Step.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditTwinStep = (item) => {
    setEditingId(item.id);
    setTwinStepForm({
      twinStep: item.twinStep !== undefined ? String(item.twinStep) : '',
      allowCarrierSwap: !!item.allowCarrierSwap,
      isPicker: !!item.isPicker
    });
    setTwinStepErrors({});
  };

  const handleDeleteTwinStep = async (item) => {
    if (!window.confirm(t('modals.form.routingConfigs.confirmDeleteTwin', { step: item.twinStep }))) {
      return;
    }

    if (!machineId) {
      const updatedConfigs = routingConfigs.filter(r => r.id !== item.id);
      onChange?.('routingConfigs', updatedConfigs);
      if (editingId === item.id) handleCancelTwinStep();
      showToast(t('modals.form.routingConfigs.toastDeleteTwin', { step: item.twinStep }), 'info');
      return;
    }

    try {
      await deleteTwinStep(machineId, item.id);
      const updatedConfigs = routingConfigs.filter(r => r.id !== item.id);
      onChange?.('routingConfigs', updatedConfigs);
      if (editingId === item.id) handleCancelTwinStep();
      showToast(t('modals.form.routingConfigs.toastDeleteTwin', { step: item.twinStep }), 'info');
    } catch (err) {
      showToast(getApiErr(err, 'Không thể xóa Twin Step.'), 'error');
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar my-2 space-y-3 pr-1 pb-10">
      {feedbackToast && (
        <div
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border shadow-md flex items-center justify-between gap-3 animate-fade-in ${
            feedbackToast.type === 'error'
              ? isFoxconn
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-rose-950/80 text-rose-200 border-rose-700'
              : feedbackToast.type === 'info'
              ? isFoxconn
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-amber-950/80 text-amber-200 border-amber-700'
              : isFoxconn
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-emerald-950/80 text-emerald-200 border-emerald-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{feedbackToast.type === 'error' ? '⚠️' : feedbackToast.type === 'info' ? 'ℹ️' : '✅'}</span>
            <span>{feedbackToast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackToast(null)}
            className="text-xs hover:opacity-75 cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <StepRoutingConfigCard
        stepRoutingState={stepRoutingState}
        errors={stepRoutingErrors}
        isFoxconn={isFoxconn}
        suggestedKeys={suggestedKeys}
        onFieldChange={handleStepFieldChange}
        onSave={handleSaveStepConfig}
      />

      <TwinStepInputCard
        twinStepForm={twinStepForm}
        errors={twinStepErrors}
        editingId={editingId}
        isFoxconn={isFoxconn}
        onFieldChange={handleTwinFieldChange}
        onCancel={handleCancelTwinStep}
        onSave={handleSaveTwinStep}
      />

      <RoutingConfigsTable
        routingConfigs={routingConfigs}
        editingId={editingId}
        currentMode={stepRoutingState.mode}
        defaultStepCode={defaultStepCode}
        defaultProduct={defaultProduct}
        defaultLine={defaultLine}
        isFoxconn={isFoxconn}
        onEditClick={handleEditTwinStep}
        onDeleteClick={handleDeleteTwinStep}
      />

      <RoutingExplanation isFoxconn={isFoxconn} />
    </div>
  );
}
