import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ValidationKeyInputCard from './ValidationKeyInputCard';
import ValidationKeysTable from './ValidationKeysTable';
import ValidationKeysExplanation from './ValidationKeysExplanation';
import {
  createValidationKey,
  updateValidationKey,
  toggleValidationKeyActive,
  deleteValidationKey,
} from '../../../../../services/machineConfigApi';

/**
 * Tab 2: Validation Keys (Quản lý khóa xác thực cấp linh kiện - product_configs)
 */
export default function MachineValidationKeysTab({
  formData = {},
  onChange,
  onRefreshMachines,
  isFoxconn = false
}) {
  const { t } = useTranslation('machine');
  const machineId = formData?.id;
  const defaultStepCode = String(formData.step || '1').split(' - ')[0].trim() || '1';
  const validationKeys = Array.isArray(formData.validationKeys) ? formData.validationKeys : [];

  const initialFormState = {
    keyName: '',
    displayName: '',
    valueType: 'string',
    isRequired: true,
    isBypass: false,
    isVerify: true,
    isSfcKeyPart: true,
    isActive: true
  };

  const [keyForm, setKeyForm] = useState(initialFormState);
  const [editingId, setEditingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});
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

  const handleFieldChange = (field, value) => {
    setKeyForm(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleCancel = () => {
    setKeyForm(initialFormState);
    setEditingId(null);
    setFormErrors({});
  };

  const validateForm = () => {
    const errors = {};
    const trimmedKeyName = keyForm.keyName?.trim().toUpperCase();

    if (!trimmedKeyName) {
      errors.keyName = t('modals.form.validationKeys.errKeyRequired');
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveKey = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!validateForm() || isSaving) return;

    const payload = {
      ...keyForm,
      keyName: keyForm.keyName.trim().toUpperCase(),
      displayName: keyForm.displayName?.trim() || keyForm.keyName.trim().toUpperCase(),
      step: defaultStepCode
    };

    if (!machineId) {
      let updatedKeys;
      if (editingId) {
        updatedKeys = validationKeys.map(item =>
          item.id === editingId ? { ...item, ...payload } : item
        );
        showToast(t('modals.form.validationKeys.toastUpdate', { name: payload.keyName }));
      } else {
        updatedKeys = [...validationKeys, { id: Date.now(), ...payload }];
        showToast(t('modals.form.validationKeys.toastAdd', { name: payload.keyName }));
      }
      onChange?.('validationKeys', updatedKeys);
      handleCancel();
      return;
    }

    setIsSaving(true);
    try {
      let updatedKeys;
      if (editingId) {
        const saved = await updateValidationKey(machineId, editingId, payload);
        updatedKeys = validationKeys.map(item => (item.id === editingId ? saved : item));
        showToast(t('modals.form.validationKeys.toastUpdate', { name: payload.keyName }));
      } else {
        const saved = await createValidationKey(machineId, payload);
        updatedKeys = [...validationKeys, saved];
        showToast(t('modals.form.validationKeys.toastAdd', { name: payload.keyName }));
      }
      onChange?.('validationKeys', updatedKeys);
      onRefreshMachines?.();
      handleCancel();
    } catch (err) {
      showToast(getApiErr(err, 'Không thể lưu Validation Key.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setKeyForm({
      keyName: item.keyName || '',
      displayName: item.displayName || '',
      valueType: item.valueType || 'string',
      isRequired: item.isRequired ?? true,
      isBypass: item.isBypass ?? false,
      isVerify: item.isVerify ?? true,
      isSfcKeyPart: item.isSfcKeyPart ?? true,
      isActive: item.isActive ?? true
    });
    setFormErrors({});
  };

  const handleDeleteClick = async (item) => {
    if (!window.confirm(t('modals.form.validationKeys.confirmDelete', { name: item.keyName }))) {
      return;
    }

    if (!machineId) {
      const updatedKeys = validationKeys.filter(k => k.id !== item.id);
      onChange?.('validationKeys', updatedKeys);
      if (editingId === item.id) handleCancel();
      showToast(t('modals.form.validationKeys.toastDelete', { name: item.keyName }), 'info');
      return;
    }

    try {
      await deleteValidationKey(machineId, item.id);
      const updatedKeys = validationKeys.filter(k => k.id !== item.id);
      onChange?.('validationKeys', updatedKeys);
      onRefreshMachines?.();
      if (editingId === item.id) handleCancel();
      showToast(t('modals.form.validationKeys.toastDelete', { name: item.keyName }), 'info');
    } catch (err) {
      showToast(getApiErr(err, 'Không thể xóa Validation Key.'), 'error');
    }
  };

  const handleToggleStatus = async (id) => {
    if (!machineId) {
      const updatedKeys = validationKeys.map(item =>
        item.id === id ? { ...item, isActive: !item.isActive } : item
      );
      onChange?.('validationKeys', updatedKeys);
      return;
    }

    try {
      const updated = await toggleValidationKeyActive(machineId, id);
      const updatedKeys = validationKeys.map(item => (item.id === id ? updated : item));
      onChange?.('validationKeys', updatedKeys);
    } catch (err) {
      showToast(getApiErr(err, 'Không thể cập nhật trạng thái Active.'), 'error');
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

      <ValidationKeyInputCard
        keyForm={keyForm}
        formErrors={formErrors}
        editingId={editingId}
        defaultStepCode={defaultStepCode}
        isFoxconn={isFoxconn}
        onFieldChange={handleFieldChange}
        onCancel={handleCancel}
        onSave={handleSaveKey}
      />

      <ValidationKeysTable
        validationKeys={validationKeys}
        editingId={editingId}
        defaultStepCode={defaultStepCode}
        isFoxconn={isFoxconn}
        onEditClick={handleEditClick}
        onDeleteClick={handleDeleteClick}
        onToggleStatus={handleToggleStatus}
      />

      <ValidationKeysExplanation isFoxconn={isFoxconn} />
    </div>
  );
}
