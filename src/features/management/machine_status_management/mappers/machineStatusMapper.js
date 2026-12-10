import { formatRelativeTime } from '../../../../utils/dateUtils';
import { MACHINE_STATUS } from '../constants/machineStatusConstants';

/**
 * Map a single MachineStatusDto from the backend to the UI card shape.
 */
export function mapMachineStatusFromApi(dto) {
  if (!dto) return null;

  const normalizedStatus = (dto.status || MACHINE_STATUS.RUN).toUpperCase();
  const code =
    dto.step !== undefined && dto.step !== null
      ? `ST-${String(dto.step).padStart(2, '0')}`
      : `MC-${dto.id}`;

  return {
    id: dto.id,
    code,
    name: dto.machineName || `Machine #${dto.id}`,
    hostName: dto.hostName || '',
    model: [dto.productName, dto.lineName || dto.groupName].filter(Boolean).join(' • '),
    productName: dto.productName || '',
    productType: dto.productType || '-',
    lineName: dto.lineName || '',
    groupName: dto.groupName || '',
    step: dto.step ?? null,
    ip: dto.ipAddress || '-',
    status: normalizedStatus,
    updateDate: dto.updateDate || null,
    lastPing: formatRelativeTime(dto.updateDate),
  };
}

/**
 * Map the full API response payload into UI-ready machines, productTypes, and summary.
 */
export function mapMachineStatusResponse(payload) {
  const data = payload?.data || {};
  const machines = Array.isArray(data.machines)
    ? data.machines.map(mapMachineStatusFromApi).filter(Boolean)
    : [];

  const productTypes = Array.isArray(data.productTypes)
    ? data.productTypes
    : Array.from(new Set(machines.map((m) => m.productType).filter((t) => t && t !== '-')));

  return {
    machines,
    productTypes,
    summary: data.summary || null,
  };
}

