import { useState, useCallback } from 'react';
import {
  createScrewConfig,
  updateScrewConfig,
  toggleScrewConfigActive,
  deleteScrewConfig,
} from '../../../../../services/machineConfigApi';

const INITIAL_SCREW_FORM_STATE = {
  position: '',
  isRequired: true,
  isActive: true,
  torque: { standard: '1.20', limit: '0.15', unit: 'kgf.cm' },
  angle: { standard: '720.0', limit: '45.0', unit: 'deg' },
  volume: { standard: '2.50', limit: '0.20', unit: 'mm³' },
  height: { standard: '5.00', limit: '0.30', unit: 'mm' }
};

const SCREW_PARAM_KEYS = ['torque', 'angle', 'volume', 'height'];

export default function useScrewConfigTab({ formData = {}, onChange, t }) {
  const machineId = formData?.id;
  const screwConfigs = Array.isArray(formData.screwConfigs) ? formData.screwConfigs : [];

  const [screwForm, setScrewForm] = useState(INITIAL_SCREW_FORM_STATE);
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
    setScrewForm((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const handleParamChange = useCallback((paramKey, subField, value) => {
    setScrewForm((prev) => ({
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
    setScrewForm(INITIAL_SCREW_FORM_STATE);
    setEditingId(null);
    setFormErrors({});
  }, []);

  const validateForm = useCallback(() => {
    const errors = {};
    const trimmedPosition = (screwForm.position || '').trim().toUpperCase();

    if (!trimmedPosition) {
      errors.position = t('modals.form.screwConfig.errPosRequired');
    } else {
      const isDuplicate = screwConfigs.some(
        (item) => item.id !== editingId && (item.position || '').toUpperCase() === trimmedPosition
      );
      if (isDuplicate) {
        errors.position = t('modals.form.screwConfig.errPosDuplicate', { pos: trimmedPosition });
      }
    }

    SCREW_PARAM_KEYS.forEach((param) => {
      const data = screwForm[param] || {};
      if (data.standard === '' || isNaN(Number(data.standard))) {
        errors[`${param}_standard`] = t('modals.form.screwConfig.errStandardRequired');
      }
      if (data.limit === '' || isNaN(Number(data.limit)) || Number(data.limit) < 0) {
        errors[`${param}_limit`] = t('modals.form.screwConfig.errLimitRequired');
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [screwForm, screwConfigs, editingId, t]);

  const handleSave = useCallback(
    async (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!validateForm() || isSaving) return;

      const payload = {
        ...screwForm,
        position: (screwForm.position || '').trim().toUpperCase(),
        torque: {
          standard: Number(screwForm.torque.standard),
          limit: Number(screwForm.torque.limit),
          unit: screwForm.torque.unit || 'kgf.cm'
        },
        angle: {
          standard: Number(screwForm.angle.standard),
          limit: Number(screwForm.angle.limit),
          unit: screwForm.angle.unit || 'deg'
        },
        volume: {
          standard: Number(screwForm.volume.standard),
          limit: Number(screwForm.volume.limit),
          unit: screwForm.volume.unit || 'mm³'
        },
        height: {
          standard: Number(screwForm.height.standard),
          limit: Number(screwForm.height.limit),
          unit: screwForm.height.unit || 'mm'
        }
      };

      if (!machineId) {
        let updatedList;
        if (editingId) {
          updatedList = screwConfigs.map((item) =>
            item.id === editingId ? { ...item, ...payload } : item
          );
          showToast(t('modals.form.screwConfig.toastUpdate', { pos: payload.position }));
        } else {
          updatedList = [...screwConfigs, { id: Date.now(), ...payload }];
          showToast(t('modals.form.screwConfig.toastAdd', { pos: payload.position }));
        }
        onChange?.('screwConfigs', updatedList);
        handleCancel();
        return;
      }

      setIsSaving(true);
      try {
        let updatedList;
        if (editingId) {
          const saved = await updateScrewConfig(machineId, editingId, payload);
          updatedList = screwConfigs.map((item) => (item.id === editingId ? saved : item));
          showToast(t('modals.form.screwConfig.toastUpdate', { pos: payload.position }));
        } else {
          const saved = await createScrewConfig(machineId, payload);
          updatedList = [...screwConfigs, saved];
          showToast(t('modals.form.screwConfig.toastAdd', { pos: payload.position }));
        }
        onChange?.('screwConfigs', updatedList);
        handleCancel();
      } catch (err) {
        showToast(err?.response?.data?.message || err?.message || 'Không thể lưu Screw Config.', 'error');
      } finally {
        setIsSaving(false);
      }
    },
    [machineId, screwForm, screwConfigs, editingId, isSaving, validateForm, showToast, onChange, handleCancel, t]
  );

  const handleEdit = useCallback((item) => {
    setEditingId(item.id);
    setScrewForm({
      position: item.position || '',
      isRequired: item.isRequired ?? true,
      isActive: item.isActive ?? true,
      torque: {
        standard: item.torque?.standard ?? '',
        limit: item.torque?.limit ?? '',
        unit: item.torque?.unit || 'kgf.cm'
      },
      angle: {
        standard: item.angle?.standard ?? '',
        limit: item.angle?.limit ?? '',
        unit: item.angle?.unit || 'deg'
      },
      volume: {
        standard: item.volume?.standard ?? '',
        limit: item.volume?.limit ?? '',
        unit: item.volume?.unit || 'mm³'
      },
      height: {
        standard: item.height?.standard ?? '',
        limit: item.height?.limit ?? '',
        unit: item.height?.unit || 'mm'
      }
    });
    setFormErrors({});
  }, []);

  const handleDelete = useCallback(
    async (item) => {
      if (!window.confirm(t('modals.form.screwConfig.confirmDelete', { pos: item.position }))) {
        return;
      }

      if (!machineId) {
        const updatedList = screwConfigs.filter((s) => s.id !== item.id);
        onChange?.('screwConfigs', updatedList);
        if (editingId === item.id) handleCancel();
        showToast(t('modals.form.screwConfig.toastDelete', { pos: item.position }), 'info');
        return;
      }

      try {
        await deleteScrewConfig(machineId, item.id);
        const updatedList = screwConfigs.filter((s) => s.id !== item.id);
        onChange?.('screwConfigs', updatedList);
        if (editingId === item.id) handleCancel();
        showToast(t('modals.form.screwConfig.toastDelete', { pos: item.position }), 'info');
      } catch (err) {
        showToast(err?.response?.data?.message || err?.message || 'Không thể xóa Screw Config.', 'error');
      }
    },
    [machineId, screwConfigs, editingId, onChange, handleCancel, showToast, t]
  );

  const handleToggleActive = useCallback(
    async (id) => {
      if (!machineId) {
        const updatedList = screwConfigs.map((item) =>
          item.id === id ? { ...item, isActive: !item.isActive } : item
        );
        onChange?.('screwConfigs', updatedList);
        return;
      }

      try {
        const updated = await toggleScrewConfigActive(machineId, id);
        const updatedList = screwConfigs.map((item) => (item.id === id ? updated : item));
        onChange?.('screwConfigs', updatedList);
      } catch (err) {
        showToast(err?.response?.data?.message || err?.message || 'Không thể cập nhật Screw Config.', 'error');
      }
    },
    [machineId, screwConfigs, onChange, showToast]
  );

  return {
    screwConfigs,
    screwForm,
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
