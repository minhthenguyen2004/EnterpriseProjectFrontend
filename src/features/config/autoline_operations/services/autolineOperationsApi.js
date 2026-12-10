import api from '../../../../api/api';

/**
 * Lookup routing & operation history by Serial Number, Carrier Code, or Keypart.
 */
export async function lookupAutolineOperation(query, { signal } = {}) {
  const response = await api.get('/autoline-operations/lookup', {
    params: { query },
    signal,
  });
  return response.data?.data ?? null;
}

