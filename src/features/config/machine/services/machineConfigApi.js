import api from '../../../../api/api';

/**
 * Fetch machine configuration list and KPI counts from Backend.
 * @param {{ signal?: AbortSignal }} options
 * @returns {Promise<{ allCount: number, activeCount: number, standbyCount: number, machines: Array }>}
 */
export async function getMachineConfigs({ signal } = {}) {
  const response = await api.get('/machine-configs', { signal });
  return response.data?.data ?? {
    allCount: 0,
    activeCount: 0,
    standbyCount: 0,
    machines: [],
  };
}

/**
 * Fetch machine configuration detail (including Tab 1 operational flags) by ID.
 * @param {number|string} id
 */
export async function getMachineConfigById(id) {
  const response = await api.get(`/machine-configs/${id}`);
  return response.data?.data ?? null;
}

/**
 * Create a new machine configuration.
 * @param {Object} payload
 */
export async function createMachineConfig(payload) {
  const response = await api.post('/machine-configs', payload);
  return response.data?.data ?? null;
}

/**
 * Update an existing machine configuration by ID.
 * @param {number|string} id
 * @param {Object} payload
 */
export async function updateMachineConfig(id, payload) {
  const response = await api.put(`/machine-configs/${id}`, payload);
  return response.data?.data ?? null;
}

/**
 * Delete a machine configuration by ID.
 * @param {number|string} id
 */
export async function deleteMachineConfig(id) {
  const response = await api.delete(`/machine-configs/${id}`);
  return response.data?.data ?? null;
}

// -----------------------------------------------------------------------------
// Tab 2: Validation Keys (product_configs)
// -----------------------------------------------------------------------------

export async function getValidationKeys(machineId) {
  const response = await api.get(`/machine-configs/${machineId}/validation-keys`);
  return response.data?.data ?? [];
}

export async function createValidationKey(machineId, payload) {
  const response = await api.post(`/machine-configs/${machineId}/validation-keys`, payload);
  return response.data?.data ?? null;
}

export async function updateValidationKey(machineId, keyId, payload) {
  const response = await api.put(`/machine-configs/${machineId}/validation-keys/${keyId}`, payload);
  return response.data?.data ?? null;
}

export async function toggleValidationKeyActive(machineId, keyId) {
  const response = await api.patch(`/machine-configs/${machineId}/validation-keys/${keyId}/toggle-active`);
  return response.data?.data ?? null;
}

export async function deleteValidationKey(machineId, keyId) {
  const response = await api.delete(`/machine-configs/${machineId}/validation-keys/${keyId}`);
  return response.data?.data ?? null;
}

// -----------------------------------------------------------------------------
// Tab 3: Routing Configs (step_configs)
// -----------------------------------------------------------------------------

export async function getRoutingConfigs(machineId) {
  const response = await api.get(`/machine-configs/${machineId}/routing-configs`);
  return response.data?.data ?? { stepRouting: { mainKey: 'BARCODE_MAIN', mode: 0 }, routingConfigs: [] };
}

export async function saveStepRoutingSettings(machineId, payload) {
  const response = await api.put(`/machine-configs/${machineId}/routing-configs/step-settings`, payload);
  return response.data?.data ?? null;
}

export async function createTwinStep(machineId, payload) {
  const response = await api.post(`/machine-configs/${machineId}/routing-configs/twin-steps`, payload);
  return response.data?.data ?? null;
}

export async function updateTwinStep(machineId, stepId, payload) {
  const response = await api.put(`/machine-configs/${machineId}/routing-configs/twin-steps/${stepId}`, payload);
  return response.data?.data ?? null;
}

export async function deleteTwinStep(machineId, stepId) {
  const response = await api.delete(`/machine-configs/${machineId}/routing-configs/twin-steps/${stepId}`);
  return response.data?.data ?? null;
}

// -----------------------------------------------------------------------------
// Tab 4: UPH Config (uph_configs)
// -----------------------------------------------------------------------------

export async function getUphConfig(machineId) {
  const response = await api.get(`/machine-configs/${machineId}/uph-config`);
  return response.data?.data ?? null;
}

export async function saveUphConfig(machineId, payload) {
  const response = await api.put(`/machine-configs/${machineId}/uph-config`, payload);
  return response.data?.data ?? null;
}

// -----------------------------------------------------------------------------
// Tab 5: Screw Config (screw_configs)
// -----------------------------------------------------------------------------

export async function getScrewConfigs(machineId) {
  const response = await api.get(`/machine-configs/${machineId}/screw-configs`);
  return response.data?.data ?? [];
}

export async function createScrewConfig(machineId, payload) {
  const response = await api.post(`/machine-configs/${machineId}/screw-configs`, payload);
  return response.data?.data ?? null;
}

export async function updateScrewConfig(machineId, screwId, payload) {
  const response = await api.put(`/machine-configs/${machineId}/screw-configs/${screwId}`, payload);
  return response.data?.data ?? null;
}

export async function toggleScrewConfigActive(machineId, screwId) {
  const response = await api.patch(`/machine-configs/${machineId}/screw-configs/${screwId}/toggle-active`);
  return response.data?.data ?? null;
}

export async function deleteScrewConfig(machineId, screwId) {
  const response = await api.delete(`/machine-configs/${machineId}/screw-configs/${screwId}`);
  return response.data?.data ?? null;
}

// -----------------------------------------------------------------------------
// Tab 6: Pressfit Config (press_fit_configs)
// -----------------------------------------------------------------------------

export async function getPressfitConfigs(machineId) {
  const response = await api.get(`/machine-configs/${machineId}/pressfit-configs`);
  return response.data?.data ?? [];
}

export async function createPressfitConfig(machineId, payload) {
  const response = await api.post(`/machine-configs/${machineId}/pressfit-configs`, payload);
  return response.data?.data ?? null;
}

export async function updatePressfitConfig(machineId, pressfitId, payload) {
  const response = await api.put(`/machine-configs/${machineId}/pressfit-configs/${pressfitId}`, payload);
  return response.data?.data ?? null;
}

export async function togglePressfitConfigActive(machineId, pressfitId) {
  const response = await api.patch(`/machine-configs/${machineId}/pressfit-configs/${pressfitId}/toggle-active`);
  return response.data?.data ?? null;
}

export async function deletePressfitConfig(machineId, pressfitId) {
  const response = await api.delete(`/machine-configs/${machineId}/pressfit-configs/${pressfitId}`);
  return response.data?.data ?? null;
}

// -----------------------------------------------------------------------------
// Tab 7: History & Restore (action_logs)
// -----------------------------------------------------------------------------

export async function getMachineHistory(machineId) {
  const response = await api.get(`/machine-configs/${machineId}/history`);
  return response.data?.data ?? [];
}

export async function rollbackMachineHistory(machineId, logId) {
  const response = await api.post(`/machine-configs/${machineId}/history/${logId}/rollback`);
  return response.data?.data ?? [];
}
