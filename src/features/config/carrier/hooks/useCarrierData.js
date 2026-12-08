import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  DEFAULT_CARRIER_TYPE_LIMITS,
  DEFAULT_AUTOLOCK_POLICY,
} from '../mock/carrierMockData';
import {
  getCarrierRealtime,
  getCarrierConfigs,
  inspectCarrierApi,
  lockCarrierApi,
  unlockCarrierApi,
  createCarrierConfig,
  updateCarrierConfig,
  toggleCarrierConfigActive,
  deleteCarrierConfig,
} from '../services/carrierApi';

export default function useCarrierData() {
  // Dữ liệu thật từ Backend API
  const [carriers, setCarriers] = useState([]);
  const [carrierTypeLimits, setCarrierTypeLimits] = useState(DEFAULT_CARRIER_TYPE_LIMITS);
  const [autoLockPolicy, setAutoLockPolicy] = useState(DEFAULT_AUTOLOCK_POLICY);
  const [lifecycleConfigs, setLifecycleConfigs] = useState([]);

  // Bộ lọc
  const [searchCarrierCode, setSearchCarrierCode] = useState('');
  const [searchLineName, setSearchLineName] = useState('');
  const [searchProductName, setSearchProductName] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'WARNING' | 'INSPECTION_REQUIRED' | 'LOCKED'

  // Phân trang
  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  // Trạng thái loading / refresh / lỗi
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [error, setError] = useState(null);

  const loadAll = useCallback(async (signal) => {
    setIsRefreshing(true);
    setError(null);
    try {
      const [realtimeRes, configsRes] = await Promise.all([
        getCarrierRealtime({}, { signal }),
        getCarrierConfigs({}, { signal }),
      ]);
      setCarriers(realtimeRes?.items || []);
      setLifecycleConfigs(Array.isArray(configsRes) ? configsRes : []);
      setLastUpdated(new Date());
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
        setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu Carrier từ server.');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  // Thống kê KPI tổng quan (toàn bộ hệ thống)
  const kpiStats = useMemo(() => {
    const total = carriers.length;
    let normal = 0;
    let warning = 0;
    let inspection = 0;
    let locked = 0;

    carriers.forEach((c) => {
      if (c.status === 'ACTIVE') normal += 1;
      else if (c.status === 'WARNING') warning += 1;
      else if (c.status === 'INSPECTION_REQUIRED') inspection += 1;
      else if (c.status === 'LOCKED') locked += 1;
    });

    return { total, normal, warning, inspection, locked };
  }, [carriers]);

  // Lọc dữ liệu kết hợp
  const filteredCarriers = useMemo(() => {
    return carriers.filter((carrier) => {
      if (searchCarrierCode.trim()) {
        const query = searchCarrierCode.trim().toLowerCase();
        const codeMatch = carrier.carrierCode?.toLowerCase().includes(query);
        const rfidMatch = carrier.rfidTag?.toLowerCase().includes(query);
        if (!codeMatch && !rfidMatch) return false;
      }

      if (searchLineName.trim()) {
        const query = searchLineName.trim().toLowerCase();
        const lineMatch = carrier.lineName?.toLowerCase().includes(query);
        const stationMatch = carrier.stationName?.toLowerCase().includes(query);
        if (!lineMatch && !stationMatch) return false;
      }

      if (searchProductName.trim()) {
        const query = searchProductName.trim().toLowerCase();
        const productMatch = carrier.productName?.toLowerCase().includes(query);
        if (!productMatch) return false;
      }

      if (selectedStatus !== 'ALL' && carrier.status !== selectedStatus) {
        return false;
      }

      return true;
    });
  }, [carriers, searchCarrierCode, searchLineName, searchProductName, selectedStatus]);

  // Phân trang danh sách đã lọc
  const totalFiltered = filteredCarriers.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedCarriers = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return filteredCarriers.slice(startIndex, startIndex + pageSize);
  }, [filteredCarriers, safeCurrentPage, pageSize]);

  // Làm mới dữ liệu thời gian thực
  const refreshData = useCallback(() => {
    return loadAll();
  }, [loadAll]);

  // Đặt lại toàn bộ bộ lọc về mặc định
  const resetFilters = useCallback(() => {
    setSearchCarrierCode('');
    setSearchLineName('');
    setSearchProductName('');
    setSelectedStatus('ALL');
    setCurrentPage(1);
  }, []);

  // Thao tác Khóa khay
  const lockCarrier = useCallback(async (carrierId, reason = 'Khóa thủ công bởi Kỹ sư vận hành AutoLine.') => {
    const updated = await lockCarrierApi(carrierId, { reason });
    if (updated) {
      setCarriers((prev) => prev.map((c) => (c.id === carrierId ? updated : c)));
    }
    return updated;
  }, []);

  // Thao tác Mở khóa khay
  const unlockCarrier = useCallback(async (carrierId, reason = 'Mở khóa thủ công sau kiểm tra.') => {
    const updated = await unlockCarrierApi(carrierId, { reason });
    if (updated) {
      setCarriers((prev) => prev.map((c) => (c.id === carrierId ? updated : c)));
    }
    return updated;
  }, []);

  // Thao tác Kiểm định khay & Reset chu kỳ
  const inspectCarrier = useCallback(async (carrierId, inspectionData) => {
    const updated = await inspectCarrierApi(carrierId, inspectionData);
    if (updated) {
      setCarriers((prev) => prev.map((c) => (c.id === carrierId ? updated : c)));
    }
    return updated;
  }, []);

  const updateCarrierTypeLimits = useCallback((newLimits) => {
    setCarrierTypeLimits(newLimits);
  }, []);

  const updateAutoLockPolicy = useCallback((newPolicy) => {
    setAutoLockPolicy(newPolicy);
  }, []);

  // ---- Lifecycle Configs CRUD ----
  const refreshLifecycleConfigs = useCallback(async () => {
    const configs = await getCarrierConfigs();
    setLifecycleConfigs(Array.isArray(configs) ? configs : []);
  }, []);

  const addLifecycleConfig = useCallback(async (newConfig) => {
    const created = await createCarrierConfig(newConfig);
    if (created) {
      setLifecycleConfigs((prev) => [created, ...prev]);
    }
    return created;
  }, []);

  const updateLifecycleConfig = useCallback(async (id, updated) => {
    const saved = await updateCarrierConfig(id, updated);
    if (saved) {
      setLifecycleConfigs((prev) => prev.map((cfg) => (cfg.id === id ? saved : cfg)));
    }
    return saved;
  }, []);

  const deleteLifecycleConfig = useCallback(async (id) => {
    await deleteCarrierConfig(id);
    setLifecycleConfigs((prev) => prev.filter((cfg) => cfg.id !== id));
  }, []);

  const toggleLifecycleConfigActive = useCallback(async (id) => {
    const toggled = await toggleCarrierConfigActive(id);
    if (toggled) {
      setLifecycleConfigs((prev) => prev.map((cfg) => (cfg.id === id ? toggled : cfg)));
    }
    return toggled;
  }, []);

  return {
    carriers,
    filteredCarriers,
    paginatedCarriers,
    carrierTypeLimits,
    autoLockPolicy,
    kpiStats,
    error,

    searchCarrierCode,
    setSearchCarrierCode,
    searchLineName,
    setSearchLineName,
    searchProductName,
    setSearchProductName,
    selectedStatus,
    setSelectedStatus,
    resetFilters,

    pageSize,
    setPageSize: (size) => {
      setPageSize(size);
      setCurrentPage(1);
    },
    currentPage: safeCurrentPage,
    setCurrentPage,
    totalPages,
    totalFiltered,

    isRefreshing,
    lastUpdated,
    refreshData,

    lockCarrier,
    unlockCarrier,
    inspectCarrier,
    updateCarrierTypeLimits,
    updateAutoLockPolicy,

    lifecycleConfigs,
    addLifecycleConfig,
    updateLifecycleConfig,
    deleteLifecycleConfig,
    toggleLifecycleConfigActive,
    refreshLifecycleConfigs,
  };
}
