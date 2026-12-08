import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getAutolineFilters,
  getAutolineOverview,
} from '../services/autolineApi';

const EMPTY_DATA = {
  kpi: {
    input: { value: 0, target: 0, unit: 'pcs', diff: '' },
    output: { value: 0, target: 0, unit: 'pcs', ngCount: 0 },
    yieldRate: { value: 0, target: 98.5, unit: '%', status: 'success' },
    uph: { value: 0, target: 120, unit: 'pcs/h', diff: '' },
    cycleTime: { value: 0, standard: 30, unit: 's', diff: '' },
    performance: { value: 0, target: 90, unit: '%', status: 'success' },
  },
  machines: [],
  topErrors: [],
  hourlyTrend: [],
  runtimeOverview: {
    totalHours: 0,
    runPct: 0,
    idlePct: 0,
    stopPct: 0,
    errorPct: 0,
    runHours: '0h',
    idleHours: '0h',
    stopHours: '0h',
    errorHours: '0h',
    machineDetails: [],
  },
};

const getDefaultDates = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const toLocalIso = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const start = new Date(now.getTime() - 8 * 3600 * 1000);
  return {
    startDate: toLocalIso(start),
    endDate: toLocalIso(now),
  };
};

const createInitialFilter = () => {
  const { startDate, endDate } = getDefaultDates();
  return {
    enableDateTime: false,
    startDate,
    endDate,
    lineId: '',
    productTypeId: 'all',
    productName: '',
  };
};

export function useAutolineData() {
  const { t } = useTranslation('autoline');
  const [filter, setFilter] = useState(createInitialFilter);
  const [filterOptions, setFilterOptions] = useState({
    lines: [],
    productTypes: [{ id: 'all', name: 'All Product Types' }],
    productSuggestions: [],
  });
  const [defaultLineId, setDefaultLineId] = useState('');
  const [data, setData] = useState(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [selectedMachine, setSelectedMachine] = useState(null);

  const overviewAbortRef = useRef(null);

  // Load dynamic filter options once on mount
  useEffect(() => {
    const controller = new AbortController();
    getAutolineFilters({ signal: controller.signal })
      .then((opts) => {
        setFilterOptions(opts);
        const firstLine = opts?.lines?.[0]?.id || '';
        setDefaultLineId(firstLine);
        setFilter((prev) => (prev.lineId ? prev : { ...prev, lineId: firstLine }));
      })
      .catch((err) => {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
          console.error('Failed to load autoline filters:', err);
        }
      });

    return () => controller.abort();
  }, []);

  const fetchOverview = useCallback(async (currentFilter, { silent = false } = {}) => {
    if (overviewAbortRef.current) {
      overviewAbortRef.current.abort();
    }
    const controller = new AbortController();
    overviewAbortRef.current = controller;

    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const params = {
        lineName: currentFilter.lineId || undefined,
        productType: currentFilter.productTypeId || 'all',
        productName: currentFilter.productName?.trim() || undefined,
        startDate: currentFilter.enableDateTime ? currentFilter.startDate : undefined,
        endDate: currentFilter.enableDateTime ? currentFilter.endDate : undefined,
      };
      const overview = await getAutolineOverview(params, { signal: controller.signal });
      if (overview) {
        setData(overview);
        setLastUpdated(new Date());
      }
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu dây chuyền.');
    } finally {
      if (overviewAbortRef.current === controller) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  const refreshData = useCallback(() => {
    fetchOverview(filter, { silent: true });
  }, [fetchOverview, filter]);

  useEffect(() => {
    fetchOverview(filter);
    return () => {
      if (overviewAbortRef.current) {
        overviewAbortRef.current.abort();
      }
    };
  }, [fetchOverview, filter]);

  // Auto-refresh timer
  useEffect(() => {
    if (!isAutoRefresh || refreshInterval <= 0) return;

    const timer = setInterval(() => {
      fetchOverview(filter, { silent: true });
    }, refreshInterval * 1000);

    return () => clearInterval(timer);
  }, [isAutoRefresh, refreshInterval, filter, fetchOverview]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filter.lineId && defaultLineId && filter.lineId !== defaultLineId) count++;
    if (filter.productTypeId && filter.productTypeId !== 'all') count++;
    if (filter.productName && filter.productName.trim() !== '') count++;
    if (filter.enableDateTime) count++;
    return count;
  }, [filter, defaultLineId]);

  const activeChips = useMemo(() => {
    const chips = [];
    const currentLine = filterOptions.lines?.find((l) => l.id === filter.lineId);
    if (currentLine || filter.lineId) {
      chips.push({
        key: 'lineId',
        label: `${t('management.activeChips.linePrefix')} ${currentLine ? currentLine.name : filter.lineId}`,
      });
    }

    if (filter.productTypeId && filter.productTypeId !== 'all') {
      const currentType = filterOptions.productTypes?.find((pt) => pt.id === filter.productTypeId);
      chips.push({
        key: 'productTypeId',
        label: `${t('management.activeChips.typePrefix')} ${currentType ? currentType.name : filter.productTypeId}`,
      });
    }

    if (filter.productName && filter.productName.trim() !== '') {
      chips.push({
        key: 'productName',
        label: `${t('management.activeChips.productPrefix')} ${filter.productName.trim()}`,
      });
    }

    if (filter.enableDateTime) {
      const start = filter.startDate?.replace('T', ' ') || '';
      const end = filter.endDate?.replace('T', ' ') || '';
      chips.push({
        key: 'dateTime',
        label: `${t('management.activeChips.timePrefix')} ${start} → ${end}`,
      });
    }

    return chips;
  }, [filter, filterOptions, t]);

  const removeFilterKey = useCallback((key) => {
    setFilter((prev) => {
      const next = { ...prev };
      if (key === 'lineId') next.lineId = defaultLineId;
      if (key === 'productTypeId') next.productTypeId = 'all';
      if (key === 'productName') next.productName = '';
      if (key === 'dateTime') next.enableDateTime = false;
      return next;
    });
  }, [defaultLineId]);

  const resetFilter = useCallback(() => {
    setFilter({
      ...createInitialFilter(),
      lineId: defaultLineId,
    });
  }, [defaultLineId]);

  return {
    filter,
    setFilter,
    filterOptions,
    data,
    isLoading,
    error,
    isFilterDrawerOpen,
    setIsFilterDrawerOpen,
    isAutoRefresh,
    setIsAutoRefresh,
    refreshInterval,
    setRefreshInterval,
    isRefreshing,
    lastUpdated,
    selectedMachine,
    setSelectedMachine,
    activeFilterCount,
    activeChips,
    refreshData,
    removeFilterKey,
    resetFilter,
  };
}

export default useAutolineData;
