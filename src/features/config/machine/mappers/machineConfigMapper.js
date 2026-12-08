/**
 * Format step as plain number string (e.g. "1", "2") for the compact Step column.
 */
export function formatStepLabel(step) {
  if (step === null || step === undefined || step === '') return '';
  return String(step).trim();
}

/**
 * Parse step input ("1", "ST01", "ST01 - Solder Paste Printing (SPP)") into an Integer or null.
 */
export function parseStepNumber(step) {
  if (step === null || step === undefined || step === '') return null;
  if (typeof step === 'number' && Number.isFinite(step)) {
    return Math.trunc(step);
  }
  const match = String(step).trim().match(/^(?:ST)?0*(\d+)/i);
  return match ? Number(match[1]) : null;
}

/**
 * Map MachineConfigSummaryDto from Backend API to the table row shape expected by MachineConfigPage.
 */
export function mapMachineSummaryFromApi(item = {}) {
  return {
    id: item.id,
    customer: item.customer || '',
    factory: item.factory || '',
    floor: item.floor || '',
    productName: item.productName || '',
    productType: item.productType || '',
    lineName: item.lineName || '',
    groupName: item.groupName || '',
    step: formatStepLabel(item.step),
    rawStep: item.step ?? null,
    keys: item.keys || '0/0',
    machineName: item.machineName || '',
    stationIp: item.stationIp || '',
    hostName: item.hostName || '',
    description: item.description || '',
    isActive: item.isActive !== false,
    isSfcStation: Boolean(item.isSfcStation),
  };
}

/**
 * Map MachineConfigDetailDto from Backend API to edit modal initialData.
 */
export function mapMachineDetailFromApi(item = {}) {
  return {
    ...mapMachineSummaryFromApi(item),
    line: item.lineName || '',
    isAutoLine: Boolean(item.isAutoLine),
    isSfcPreCheck: Boolean(item.isSfcPreCheck),
    isSfcStation: Boolean(item.isSfcStation),
    sendSfcOnPassOnly: Boolean(item.sendSfcOnPassOnly),
    allowFailPassThrough: Boolean(item.allowFailPassThrough),
    createdAt: item.createDate || item.createdAt || null,
    updatedAt: item.updateDate || item.updatedAt || null,
  };
}

/**
 * Map form modal state into Backend MachineConfigUpsertRequest JSON payload.
 */
export function mapMachineFormToRequest(formData = {}) {
  return {
    customer: formData.customer?.trim() || '',
    factory: formData.factory?.trim() || '',
    floor: formData.floor?.trim() || '',
    productName: formData.productName?.trim() || '',
    productType: formData.productType?.trim() || '',
    lineName: (formData.lineName || formData.line || '').trim(),
    groupName: formData.groupName?.trim() || '',
    step: parseStepNumber(formData.step),
    machineName: formData.machineName?.trim() || '',
    stationIp: formData.stationIp?.trim() || '',
    hostName: formData.hostName?.trim() || '',
    description: formData.description?.trim() || '',
    isActive: formData.isActive ?? true,
    isAutoLine: Boolean(formData.isAutoLine),
    isSfcPreCheck: Boolean(formData.isSfcPreCheck),
    isSfcStation: Boolean(formData.isSfcStation),
    sendSfcOnPassOnly: Boolean(formData.sendSfcOnPassOnly),
    allowFailPassThrough: Boolean(formData.allowFailPassThrough),
  };
}
