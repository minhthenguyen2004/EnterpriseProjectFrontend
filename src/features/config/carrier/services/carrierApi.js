import api from '../../../../api/api';

/**
 * Fetch real-time carrier monitoring list & KPI summary.
 */
export async function getCarrierRealtime(params = {}, { signal } = {}) {
  const response = await api.get('/carriers/realtime', { params, signal });
  return response.data?.data ?? {
    kpi: { total: 0, normal: 0, warning: 0, inspection: 0, locked: 0 },
    items: [],
  };
}

/**
 * Fetch inspection & lock/unlock history for a specific carrier.
 */
export async function getCarrierInspections(carrierCode, { signal } = {}) {
  const response = await api.get(`/carriers/${encodeURIComponent(carrierCode)}/inspections`, {
    signal,
  });
  return response.data?.data ?? [];
}

/**
 * Submit inspection tolerance check & optional cycle reset.
 */
export async function inspectCarrierApi(carrierCode, payload) {
  const response = await api.post(`/carriers/${encodeURIComponent(carrierCode)}/inspect`, payload);
  return response.data?.data ?? null;
}

/**
 * Lock a carrier with reason.
 */
export async function lockCarrierApi(carrierCode, payload) {
  const response = await api.post(`/carriers/${encodeURIComponent(carrierCode)}/lock`, payload);
  return response.data?.data ?? null;
}

/**
 * Unlock a carrier with reason.
 */
export async function unlockCarrierApi(carrierCode, payload) {
  const response = await api.post(`/carriers/${encodeURIComponent(carrierCode)}/unlock`, payload);
  return response.data?.data ?? null;
}

/**
 * Fetch carrier lifecycle configurations.
 */
export async function getCarrierConfigs(params = {}, { signal } = {}) {
  const response = await api.get('/carriers/configs', { params, signal });
  return response.data?.data ?? [];
}

/**
 * Create a carrier lifecycle configuration.
 */
export async function createCarrierConfig(payload) {
  const response = await api.post('/carriers/configs', payload);
  return response.data?.data ?? null;
}

/**
 * Update a carrier lifecycle configuration.
 */
export async function updateCarrierConfig(id, payload) {
  const response = await api.put(`/carriers/configs/${id}`, payload);
  return response.data?.data ?? null;
}

/**
 * Toggle active status of a carrier lifecycle configuration.
 */
export async function toggleCarrierConfigActive(id) {
  const response = await api.patch(`/carriers/configs/${id}/toggle-active`);
  return response.data?.data ?? null;
}

/**
 * Delete a carrier lifecycle configuration.
 */
export async function deleteCarrierConfig(id) {
  await api.delete(`/carriers/configs/${id}`);
}

