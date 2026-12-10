import api from '../../../../api/api';

export const getApiRequestLogFilters = async (config = {}) => {
  const res = await api.get('/api-request-logs/filters', config);
  return res?.data?.data || {
    areas: [],
    controllers: [],
    actions: [],
    clientIps: [],
  };
};

export const queryApiRequestLogs = async (params = {}, config = {}) => {
  const res = await api.get('/api-request-logs', {
    ...config,
    params,
  });
  return res?.data?.data || {
    logs: [],
    totalCount: 0,
    successCount: 0,
    errorCount: 0,
    avgProcessingTimeMs: 0,
  };
};
