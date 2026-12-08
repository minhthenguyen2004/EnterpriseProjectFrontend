import { useState, useCallback } from 'react';
import {
  createPressfitConfig,
  updatePressfitConfig,
  togglePressfitConfigActive,
  deletePressfitConfig,
} from '../../../../../services/machineConfigApi';

const INITIAL_PRESSFIT_FORM_STATE = {
  position: '',
  isRequired: true,
  isActive: true,
  force: { standard: '1500.0', limit: '50.0', unit: 'N' },
  time: { standard: '3.0', limit: '0.2', unit: 's' },
  distance: { standard: '12.5', limit: '0.15', unit: 'mm' }
};

const PRESSFIT_PARAM_KEYS = ['force', 'time', 'distance'];

export default function usePressfitConfigTab({ formData = {}, onChange, t }) {
  const machineId = formData?.id;
  const pressfitConfigs = Array.isArray(formData.pressfitConfigs) ? formData.pressfitConfigs : [];

  const [pressfitForm, setPressfitForm] = useState(INITIAL_PRESSFIT_FORM_STATE);
  const [editingId, setEditingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [feedbackToast, setFeedbackToast] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    setFeedbackToast({ message, type });
    setTimeout(() => {
      setFeedbackToast(null);
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setFeedbackToast(null), []);

  const handleFieldChange = useCallback((field, value) => {
    setPressfitForm((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const handleParamChange = useCallback((paramKey, subField, value) => {
    setPressfitForm((prev) => ({
      ...prev,
      [paramKey]: {
        ...(prev[paramKey] || {}),
        [subField]: value
      }
    }));

    const errorKey = `${paramKey}_${subField}`;
    setFormErrors((prev) => (prev[errorKey] ? { ...prev, [errorKey]: undefined } : prev));
  }, []);

  const handleCancel = useCallback(() => {
    setPressfitForm(INITIAL_PRESSFIT_FORM_STATE);
    setEditingId(null);
    setFormErrors({});
  }, []);

  const validateForm = useCallback(() => {
    const errors = {};
    const trimmedPosition = (pressfitForm.position || '').trim().toUpperCase();

    if (!trimmedPosition) {
      errors.position = t('modals.form.pressfitConfig.errPosRequired');
    } else {
      const isDuplicate = pressfitConfigs.some(
        (item) => item.id !== editingId && (item.position || '').toUpperCase() === trimmedPosition
      );
      if (isDuplicate) {
        errors.position = t('modals.form.pressfitConfig.errPosDuplicate', { pos: trimmedPosition });
      }
    }

    PRESSFIT_PARAM_KEYS.forEach((param) => {
      const data = pressfitForm[param] || {};
      if (data.standard === '' || isNaN(Number(data.standard))) {
        errors[`${param}_standard`] = t('modals.form.pressfitConfig.errStandardRequired');
      }
      if (data.limit === '' || isNaN(Number(data.limit)) || Number(data.limit) < 0) {
        errors[`${param}_limit`] = t('modals.form.pressfitConfig.errLimitRequired');
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [pressfitForm, pressfitConfigs, editingId, t]);

  const handleSave = useCallback(
    async (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!validateForm() || isSaving) return;

      const payload = {
        ...pressfitForm,
        position: (pressfitForm.position || '').trim().toUpperCase(),
        force: {
          standard: Number(pressfitForm.force.standard),
          limit: Number(pressfitForm.force.limit),
          unit: pressfitForm.force.unit || 'N'
        },
        time: {
          standard: Number(pressfitForm.time.standard),
          limit: Number(pressfitForm.time.limit),
          unit: pressfitForm.time.unit || 's'
        },
        distance: {
          standard: Number(pressfitForm.distance.standard),
          limit: Number(pressfitForm.distance.limit),
          unit: pressfitForm.distance.unit || 'mm'
        }
      };

      if (!machineId) {
        let updatedList;
        if (editingId) {
          updatedList = pressfitConfigs.map((item) =>
            item.id === editingId ? { ...item, ...payload } : item
          );
          showToast(t('modals.form.pressfitConfig.toastUpdate', { pos: payload.position }));
        } else {
          updatedList = [...pressfitConfigs, { id: Date.now(), ...payload }];
          showToast(t('modals.form.pressfitConfig.toastAdd', { pos: payload.position }));
        }
        onChange?.('pressfitConfigs', updatedList);
        handleCancel();
        return;
      }

      setIsSaving(true);
      try {
        let updatedList;
        if (editingId) {
          const saved = await updatePressfitConfig(machineId, editingId, payload);
          updatedList = pressfitConfigs.map((item) => (item.id === editingId ? saved : item));
          showToast(t('modals.form.pressfitConfig.toastUpdate', { pos: payload.position }));
        } else {
          const saved = await createPressfitConfig(machineId, payload);
          updatedList = [...pressfitConfigs, saved];
          showToast(t('modals.form.pressfitConfig.toastAdd', { pos: payload.position }));
        }
        onChange?.('pressfitConfigs', updatedList);
        handleCancel();
      } catch (err) {
        showToast(err?.response?.data?.message || err?.message || 'Không thể lưu Pressfit Config.', 'error');
      } finally {
        setIsSaving(false);
      }
    },
    [machineId, pressfitForm, pressfitConfigs, editingId, isSaving, validateForm, showToast, onChange, handleCancel, t]
  );

  const handleEdit = useCallback((item) => {
    setEditingId(item.id);
    setPressfitForm({
      position: item.position || '',
      isRequired: item.isRequired ?? true,
      isActive: item.isActive ?? true,
      force: {
        standard: item.force?.standard ?? '',
        limit: item.force?.limit ?? '',
        unit: item.force?.unit || 'N'
      },
      time: {
        standard: item.time?.standard ?? '',
        limit: item.time?.limit ?? '',
        unit: item.time?.unit || 's'
      },
      distance: {
        standard: item.distance?.standard ?? '',
        limit: item.distance?.limit ?? '',
        unit: item.distance?.unit || 'mm'
      }
    });
    setFormErrors({});
  }, []);

  const handleDelete = useCallback(
    async (item) => {
      if (!window.confirm(t('modals.form.pressfitConfig.confirmDelete', { pos: item.position }))) {
        return;
      }

      if (!machineId) {
        const updatedList = pressfitConfigs.filter((s) => s.id !== item.id);
        onChange?.('pressfitConfigs', updatedList);
        if (editingId === item.id) handleCancel();
        showToast(t('modals.form.pressfitConfig.toastDelete', { pos: item.position }), 'info');
        return;
      }

      try {
        await deletePressfitConfig(machineId, item.id);
        const updatedList = pressfitConfigs.filter((s) => s.id !== item.id);
        onChange?.('pressfitConfigs', updatedList);
        if (editingId === item.id) handleCancel();
        showToast(t('modals.form.pressfitConfig.toastDelete', { pos: item.position }), 'info');
      } catch (err) {
        showToast(err?.response?.data?.message || err?.message || 'Không thể xóa Pressfit Config.', 'error');
      }
    },
    [machineId, pressfitConfigs, editingId, onChange, handleCancel, showToast, t]
  );

  const handleToggleActive = useCallback(
    async (id) => {
      if (!machineId) {
        const updatedList = pressfitConfigs.map((item) =>
          item.id === id ? { ...item, isActive: !item.isActive } : item
        );
        onChange?.('pressfitConfigs', updatedList);
        return;
      }

      try {
        const updated = await togglePressfitConfigActive(machineId, id);
        const updatedList = pressfitConfigs.map((item) => (item.id === id ? updated : item));
        onChange?.('pressfitConfigs', updatedList);
      } catch (err) {
        showToast(err?.response?.data?.message || err?.message || 'Không thể cập nhật Pressfit Config.', 'error');
      }
    },
    [machineId, pressfitConfigs, onChange, showToast]
  );

  return {
    pressfitConfigs,
    pressfitForm,
    editingId,
    formErrors,
    feedbackToast,
    dismissToast,
    handleFieldChange,
    handleParamChange,
    handleCancel,
    handleSave,
    handleEdit,
    handleDelete,
    handleToggleActive
  };
}
