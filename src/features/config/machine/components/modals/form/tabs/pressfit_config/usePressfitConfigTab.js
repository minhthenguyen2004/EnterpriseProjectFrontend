import { useState, useCallback } from 'react';
import { DEFAULT_MACHINE_PRESSFIT_CONFIGS } from '../../constants/formModalConstants';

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
  const pressfitConfigs =
    Array.isArray(formData.pressfitConfigs) && formData.pressfitConfigs.length > 0
      ? formData.pressfitConfigs
      : DEFAULT_MACHINE_PRESSFIT_CONFIGS;

  const [pressfitForm, setPressfitForm] = useState(INITIAL_PRESSFIT_FORM_STATE);
  const [editingId, setEditingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [feedbackToast, setFeedbackToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setFeedbackToast({ message, type });
    setTimeout(() => {
      setFeedbackToast(null);
    }, 3000);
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
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!validateForm()) return;

      const formattedItem = {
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

      let updatedList;
      if (editingId) {
        updatedList = pressfitConfigs.map((item) =>
          item.id === editingId ? { ...item, ...formattedItem } : item
        );
        showToast(t('modals.form.pressfitConfig.toastUpdate', { pos: formattedItem.position }));
      } else {
        updatedList = [...pressfitConfigs, { id: Date.now(), ...formattedItem }];
        showToast(t('modals.form.pressfitConfig.toastAdd', { pos: formattedItem.position }));
      }

      if (onChange) onChange('pressfitConfigs', updatedList);
      handleCancel();
    },
    [pressfitForm, pressfitConfigs, editingId, validateForm, showToast, onChange, handleCancel, t]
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
    (item) => {
      if (window.confirm(t('modals.form.pressfitConfig.confirmDelete', { pos: item.position }))) {
        const updatedList = pressfitConfigs.filter((s) => s.id !== item.id);
        if (onChange) onChange('pressfitConfigs', updatedList);
        if (editingId === item.id) handleCancel();
        showToast(t('modals.form.pressfitConfig.toastDelete', { pos: item.position }), 'info');
      }
    },
    [pressfitConfigs, editingId, onChange, handleCancel, showToast, t]
  );

  const handleToggleActive = useCallback(
    (id) => {
      const updatedList = pressfitConfigs.map((item) =>
        item.id === id ? { ...item, isActive: !item.isActive } : item
      );
      if (onChange) onChange('pressfitConfigs', updatedList);
    },
    [pressfitConfigs, onChange]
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

