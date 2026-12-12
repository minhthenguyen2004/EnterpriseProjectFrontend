import api from '../../../../api/api';

export async function getAutolineControlOptions({ mode, customer } = {}, config = {}) {
  const res = await api.get('/autoline-control/options', {
    ...config,
    params: { mode, customer },
  });
  return res?.data?.data || {
    models: [],
    stations: [],
    lines: [],
    customers: [],
    productTypes: [],
    errorSources: [],
    phases: [],
  };
}

export async function getSfcContext(
  { mode, customer, searchTerm, productFamily, stationGroup } = {},
  config = {}
) {
  const res = await api.get('/autoline-control/sfc/context', {
    ...config,
    params: { mode, customer, searchTerm, productFamily, stationGroup },
  });
  return res?.data?.data || {
    customer: '',
    host: '',
    stationIp: '',
    lineName: '',
    step: null,
    keyparts: [],
  };
}

export async function lookupAlabelProcess({ searchType, query, model } = {}, config = {}) {
  const res = await api.get('/autoline-control/alabel/lookup', {
    ...config,
    params: { searchType, query, model },
  });
  return res?.data?.data;
}

export async function searchAlabelSnDetails(
  { targetType, targetCode, model, topLimit } = {},
  config = {}
) {
  const res = await api.get('/autoline-control/alabel/sn-details', {
    ...config,
    params: { targetType, targetCode, model, topLimit },
  });
  return res?.data?.data || [];
}

export async function searchAlabelErrorLogs(
  { targetType, targetCode, model, productType, line, errorSource, stage, station, topLimit } = {},
  config = {}
) {
  const res = await api.get('/autoline-control/alabel/error-logs', {
    ...config,
    params: { targetType, targetCode, model, productType, line, errorSource, stage, station, topLimit },
  });
  return res?.data?.data || [];
}

export async function searchActionLogs(
  { fromDate, toDate, actionType, subsystem, keyword, page = 0, size = 25 } = {},
  config = {}
) {
  const res = await api.get('/autoline-control/action-logs', {
    ...config,
    params: { fromDate, toDate, actionType, subsystem, keyword, page, size },
  });
  return res?.data?.data || {
    items: [],
    totalRecords: 0,
    totalPages: 1,
    currentPage: 1,
  };
}

