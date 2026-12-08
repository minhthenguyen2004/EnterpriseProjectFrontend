import api from '../../../../api/api';

/**
 * Fetch machine statuses with optional filters (productType, status, sortBy).
 */
export async function fetchMachineStatuses({ productType, status, sortBy } = {}, signal) {
  const params = {};
  if (productType && productType !== 'all') params.productType = productType;
  if (status && status !== 'all') params.status = status;
  if (sortBy && sortBy !== 'default') params.sortBy = sortBy;

  const response = await api.get('/machine-status', { params, signal });
  return response.data;
}

/**
 * Fetch status transition history for a specific machine.
 */
export async function fetchMachineStatusHistory(machineId, signal) {
  const response = await api.get(`/machine-status/${machineId}/history`, { signal });
  return response.data;
}

/**
 * Update a machine's operating status.
 */
export async function updateMachineStatus(machineId, status) {
  const response = await api.put(`/machine-status/${machineId}/status`, { status });
  return response.data;
}

