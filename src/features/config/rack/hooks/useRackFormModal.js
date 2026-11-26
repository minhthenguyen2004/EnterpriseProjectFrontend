import { useState, useEffect, useCallback } from 'react';
import {
  FACTORY_OPTIONS,
  FLOOR_OPTIONS,
  PRODUCT_OPTIONS,
  GROUP_OPTIONS,
  DEFAULT_RACK_FORM_VALUES,
  IP_REGEX
} from '../constants/rackConfigConstants';

export default function useRackFormModal({ isOpen, isEdit, initialData, onSubmit, t }) {
  const [formData, setFormData] = useState(DEFAULT_RACK_FORM_VALUES);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && initialData) {
      setFormData({
        id: initialData.id,
        factory: initialData.factory || FACTORY_OPTIONS[0],
        floor: initialData.floor || FLOOR_OPTIONS[0],
        room: initialData.room || '',
        product: initialData.product || PRODUCT_OPTIONS[0],
        group: initialData.group || GROUP_OPTIONS[0],
        rack: initialData.rack || '',
        slot_number: initialData.slot_number || 1,
        slot_name: initialData.slot_name || '',
        ip_address: initialData.ip_address || ''
      });
    } else {
      setFormData(DEFAULT_RACK_FORM_VALUES);
    }
    setErrors({});
  }, [isOpen, isEdit, initialData]);

  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev));
  }, []);

  const validate = useCallback(() => {
    const newErrors = {};

    if (!formData.factory?.trim()) newErrors.factory = t('config.modal.validation.factory');
    if (!formData.floor?.trim()) newErrors.floor = t('config.modal.validation.floor');
    if (!formData.room?.trim()) newErrors.room = t('config.modal.validation.room');
    if (!formData.product?.trim()) newErrors.product = t('config.modal.validation.product');
    if (!formData.group?.trim()) newErrors.group = t('config.modal.validation.group');
    if (!formData.rack?.trim()) newErrors.rack = t('config.modal.validation.rack');
    if (!formData.slot_number || Number(formData.slot_number) < 1) {
      newErrors.slot_number = t('config.modal.validation.slotNumber');
    }
    if (!formData.slot_name?.trim()) newErrors.slot_name = t('config.modal.validation.slotName');
    if (!formData.ip_address?.trim()) {
      newErrors.ip_address = t('config.modal.validation.ipRequired');
    } else if (!IP_REGEX.test(formData.ip_address.trim())) {
      newErrors.ip_address = t('config.modal.validation.ipInvalid');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, t]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!validate()) return;
      onSubmit(formData);
    },
    [validate, onSubmit, formData]
  );

  return {
    formData,
    errors,
    handleChange,
    handleSubmit
  };
}

