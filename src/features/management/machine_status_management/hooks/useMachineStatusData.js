import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { DEFAULT_FILTERS, MACHINE_STATUS } from '../constants/machineStatusConstants';
import { fetchMachineStatuses } from '../services/machineStatusApi';
import { mapMachineStatusResponse } from '../mappers/machineStatusMapper';

export default function useMachineStatusData() {


  const [machines, setMachines] = useState([]);
  const [apiProductTypes, setApiProductTypes] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(30); // 0 (tắt), 10, 30, 60
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [sortBy, setSortBy] = useState('default'); // 'default', 'name', 'ip', 'status'
  const [selectedMachine, setSelectedMachine] = useState(null);


  const abortControllerRef = useRef(null);


  const loadMachines = useCallback(async ({ background = false } = {}) => {

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    //Hủy bỏ request cũ tránh việc ghi đè dữ liệu
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (background) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const payload = await fetchMachineStatuses({}, controller.signal);
      const mapped = mapMachineStatusResponse(payload);
      setMachines(mapped.machines);
      setApiProductTypes(mapped.productTypes);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu trạng thái máy');
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  // Fetch dữ liệu lần đầu khi mount & cleanup khi unmount
  useEffect(() => {
    loadMachines({ background: false });
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadMachines]);

  // Đếm số lượng bộ lọc đang được kích hoạt (khác 'all')
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.productType && filters.productType !== 'all') count += 1;
    if (filters.status && filters.status !== 'all') count += 1;
    return count;
  }, [filters]);

  // Danh sách các loại sản phẩm duy nhất
  const productTypeOptions = useMemo(() => {
    if (apiProductTypes.length > 0) return apiProductTypes;
    return Array.from(new Set(machines.map((m) => m.productType).filter((t) => t && t !== '-')));
  }, [apiProductTypes, machines]);

  const updateFilters = useCallback((partial) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleManualRefresh = useCallback(() => {
    loadMachines({ background: true });
  }, [loadMachines]);



  // Polling tự động làm mới thời gian thực nếu autoRefreshSeconds > 0
  useEffect(() => {
    if (!autoRefreshSeconds || autoRefreshSeconds <= 0) return;

    const interval = setInterval(() => {
      loadMachines({ background: true });
    }, autoRefreshSeconds * 1000);

    return () => clearInterval(interval);
  }, [autoRefreshSeconds, loadMachines]);



  // Lọc dữ liệu danh sách máy theo Loại sản phẩm (Product Type) & Trạng thái (Status)
  const filteredMachines = useMemo(() => {
    return machines.filter((item) => {
      if (filters.productType && filters.productType !== 'all' && item.productType !== filters.productType) {
        return false;
      }
      if (filters.status && filters.status !== 'all' && item.status !== filters.status) {
        return false;
      }
      return true;
    });
  }, [machines, filters]);



  // Sắp xếp danh sách máy đã lọc
  const sortedMachines = useMemo(() => {
    const list = [...filteredMachines];
    switch (sortBy) {
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'ip':
        return list.sort((a, b) => a.ip.localeCompare(b.ip));
      case 'status': {
        const priority = { ERROR: 1, IDLE: 2, STOP: 3, RUN: 4 };
        return list.sort((a, b) => (priority[a.status] || 99) - (priority[b.status] || 99));
      }
      default:
        return list;
    }
  }, [filteredMachines, sortBy]);

  

  // Thống kê 3 chỉ số KPI ở phần Top
  const kpiMetrics = useMemo(() => {
    const total = filteredMachines.length;
    const runningCount = filteredMachines.filter((m) => m.status === MACHINE_STATUS.RUN).length;
    const stopCount = filteredMachines.filter((m) => m.status === MACHINE_STATUS.STOP).length;
    const idleCount = filteredMachines.filter((m) => m.status === MACHINE_STATUS.IDLE).length;
    const errorCount = filteredMachines.filter((m) => m.status === MACHINE_STATUS.ERROR).length;
    const stoppedCount = total - runningCount;

    const runningPct = total > 0 ? Number(((runningCount / total) * 100).toFixed(1)) : 0;
    const stoppedPct = total > 0 ? Number(((stoppedCount / total) * 100).toFixed(1)) : 0;

    return {
      total,
      runningCount,
      runningPct,
      stoppedCount,
      stoppedPct,
      stopCount,
      idleCount,
      errorCount,
    };
  }, [filteredMachines]);

  return {
    machines: sortedMachines,
    allMachinesCount: machines.length,
    filters,
    productTypeOptions,
    activeFilterCount,
    updateFilters,
    resetFilters,
    isDrawerOpen,
    setIsDrawerOpen,
    autoRefreshSeconds,
    setAutoRefreshSeconds,
    isLoading,
    isRefreshing,
    error,
    lastUpdated,
    handleManualRefresh,
    sortBy,
    setSortBy,
    selectedMachine,
    setSelectedMachine,
    kpiMetrics,
  };
}
