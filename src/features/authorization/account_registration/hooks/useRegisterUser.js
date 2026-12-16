import { useState } from 'react';
import { showCenterNotify } from '../../../../components/common/CenterNotification';
import { accessControlService } from '../../access_control/services/accessControlService';

const INITIAL_FORM = {
  cardId: '',
  username: '',
  fullName: '',
  password: '',
  department: '',
  role: 'ROLE_USER',
};

export function useRegisterUser(text) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const resetForm = () => setForm(INITIAL_FORM);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await accessControlService.createUser(form);
      setFeedback({ type: 'success', text: text.success });
      showCenterNotify({ type: 'success', message: text.success });
      resetForm();
    } catch {
      setFeedback({ type: 'error', text: text.error });
      showCenterNotify({ type: 'fail', message: text.error });
    } finally {
      setSubmitting(false);
    }
  };

  return { form, setForm, submitting, feedback, resetForm, handleSubmit };
}

