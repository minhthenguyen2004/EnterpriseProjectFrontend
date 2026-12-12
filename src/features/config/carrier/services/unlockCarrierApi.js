import api from '../../../../api/api';

export async function getCarriersForUnlock(params = {}, config = {}) {
  const res = await api.get('/carriers/realtime', {
    ...config,
    params,
  });
  return res?.data?.data?.items || res?.data?.data?.carriers || [];
}

export async function getRecentUnlockHistory(config = {}) {
  const res = await api.get('/carriers/unlock/history', config);
  return res?.data?.data || [];
}

export async function unlockCarriersByLine(payload) {
  const res = await api.post('/carriers/unlock/line', payload);
  return res?.data?.data;
}

export async function unlockCarriersBatch(payload) {
  const res = await api.post('/carriers/unlock/batch', payload);
  return res?.data?.data;
}

