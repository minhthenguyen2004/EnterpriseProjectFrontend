import { useState, useEffect, useCallback } from 'react';

const INITIAL_MES_ERROR_FORM = {
  errorCode: '',
  owner: 'PE',
  severity: 'Major',
  applicableStations: 'ALL_STATIONS',
  messageEn: '',
  messageVi: '',
  troubleshootingGuide: ''
};

export default function useAddEditMesErrorForm({ isOpen, isEdit, initialData, onClose, onSave }) {
  const [formData, setFormData] = useState(INITIAL_MES_ERROR_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData && isEdit) {
      setFormData({
        id: initialData.id,
        errorCode: initialData.errorCode || '',
        owner: initialData.owner || 'PE',
        severity: initialData.severity || 'Major',
        applicableStations: Array.isArray(initialData.applicableStations)
          ? initialData.applicableStations.join(', ')
          : initialData.applicableStations || 'ALL_STATIONS',
        messageEn: initialData.messageEn || '',
        messageVi: initialData.messageVi || '',
        troubleshootingGuide: initialData.troubleshootingGuide || ''
      });
    } else {
      setFormData(INITIAL_MES_ERROR_FORM);
    }
    setErrors({});
  }, [initialData, isEdit, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev));
  }, []);

  const validate = useCallback(() => {
    const errs = {};
    if (!formData.errorCode.trim()) {
      errs.errorCode = 'Vui lòng nhập mã lỗi MES';
    } else if (!formData.errorCode.toUpperCase().startsWith('ERR_')) {
      errs.errorCode = 'Mã lỗi nên bắt đầu bằng tiền tố "ERR_" (Ví dụ: ERR_SFC_...)';
    }

    if (!formData.messageEn.trim()) {
      errs.messageEn = 'Vui lòng nhập thông báo tiếng Anh chuẩn';
    }
    if (!formData.messageVi.trim()) {
      errs.messageVi = 'Vui lòng nhập thông báo tiếng Việt dịch nghĩa';
    }
    if (!formData.troubleshootingGuide.trim()) {
      errs.troubleshootingGuide = 'Vui lòng nhập hướng dẫn các bước xử lý sự cố (SOP)';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [formData]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!validate()) return;

      const formattedStations = formData.applicableStations
        ? formData.applicableStations
            .split(',')
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
        : ['ALL_STATIONS'];

      onSave({
        ...formData,
        errorCode: formData.errorCode.trim().toUpperCase(),
        applicableStations: formattedStations
      });
    },
    [validate, formData, onSave]
  );

  return {
    formData,
    errors,
    handleChange,
    handleSubmit
  };
}

