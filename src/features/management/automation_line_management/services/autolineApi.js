import api from '../../../../api/api';

/**
 * Fetch dynamic filter options (lines, productTypes, productSuggestions).
 */
export async function getAutolineFilters({ signal } = {}) {
  const response = await api.get('/autoline/filters', { signal });
  return response.data?.data ?? {
    lines: [],
    productTypes: [{ id: 'all', name: 'All Product Types' }],
    productSuggestions: [],
  };
}

/**
 * Fetch Automation Line overview (KPIs, machine flow cards, top errors, hourly trend, runtime).
 */
export async function getAutolineOverview(params = {}, { signal } = {}) {
  const response = await api.get('/autoline/overview', { params, signal });
  return response.data?.data ?? null;
}

/**
 * Fetch detailed telemetry & analytics for a single machine station.
 */
export async function getAutolineMachineDetail(ipAddress, params = {}, { signal } = {}) {
  const response = await api.get(`/autoline/machines/${encodeURIComponent(ipAddress)}/detail`, {
    params,
    signal,
  });
  return response.data?.data ?? null;
}

/**
 * Fetch Key Parts, AOI Data, and Screw Data scoped to a machine IP address.
 */
export async function getMachineTelemetry(ipAddress, params = {}, { signal } = {}) {
  const response = await api.get(`/autoline/machines/${encodeURIComponent(ipAddress)}/telemetry`, {
    params,
    signal,
  });
  return response.data?.data ?? {
    keyParts: [],
    aoiData: [],
    screwData: [],
  };
}

/**
 * Fetch Key Parts, AOI Data, and Screw Data for a selected SnDetail ID (scoped to machine IP).
 */
export async function getSnTelemetry(snDetailId, params = {}, { signal } = {}) {
  const response = await api.get(`/autoline/sn-details/${snDetailId}/telemetry`, {
    params,
    signal,
  });
  return response.data?.data ?? {
    keyParts: [],
    aoiData: [],
    screwData: [],
  };
}
