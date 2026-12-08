import useTheme from '../../../hooks/useTheme';
import useAutolineData from './hooks/useAutolineData';
import AutolineHeaderBar from './components/header/AutolineHeaderBar';
import LeftFilterTabHandle from './components/filter/LeftFilterTabHandle';
import AutolineFilterDrawer from './components/filter/AutolineFilterDrawer';
import ActiveFilterChipsBar from './components/filter/ActiveFilterChipsBar';
import TopKpiRow from './components/top_kpi/TopKpiRow';
import MachineFlowRow from './components/machine_flow/MachineFlowRow';
import MachineDetailModal from './components/machine_modal/MachineDetailModal';
import BottomAnalyticsRow from './components/bottom_analytics/BottomAnalyticsRow';

export default function AutomationLineManagement() {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  const {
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
  } = useAutolineData();

  return (
    <div
      className={`relative min-h-[calc(100vh-4rem)] p-5 lg:p-7 space-y-6 transition-colors duration-300 ${
        isFoxconn ? 'bg-slate-50 text-slate-800' : 'bg-zinc-950 text-white'
      }`}
    >
      {/* 1. NÚT DÀI HẸP MÉP TRÁI MÀN HÌNH */}
      <LeftFilterTabHandle
        isOpen={isFilterDrawerOpen}
        onToggle={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
        activeCount={activeFilterCount}
      />

      {/* 2. DRAWER BỘ LỌC ĐA TIÊU CHÍ (SLIDE-OVER TỪ MÉP TRÁI) */}
      <AutolineFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        filter={filter}
        filterOptions={filterOptions}
        onApplyFilter={(newFilter) => setFilter(newFilter)}
        onResetFilter={resetFilter}
      />

      {/* 3. HEADER BAR: TIÊU ĐỀ & ĐIỀU KHIỂN VẬN HÀNH */}
      <AutolineHeaderBar
        onOpenDrawer={() => setIsFilterDrawerOpen(true)}
        activeCount={activeFilterCount}
        lastUpdated={lastUpdated}
        isRefreshing={isRefreshing || isLoading}
        onRefresh={refreshData}
        isAutoRefresh={isAutoRefresh}
        setIsAutoRefresh={setIsAutoRefresh}
        refreshInterval={refreshInterval}
        setRefreshInterval={setRefreshInterval}
      />

      {/* 5. ACTIVE FILTER CHIPS (DẢI THẺ ĐANG LỌC) */}
      <ActiveFilterChipsBar
        chips={activeChips}
        onRemoveChip={removeFilterKey}
        onResetAll={resetFilter}
      />

      {error && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs font-semibold ${
            isFoxconn
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={refreshData}
            className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
              isFoxconn
                ? 'bg-white border-rose-300 text-rose-700 hover:bg-rose-100'
                : 'bg-zinc-900 border-rose-500/50 text-rose-200 hover:bg-rose-900/50'
            }`}
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 6. PHẦN TOP: 6 THẺ CHỈ SỐ VẬN HÀNH HÀNG NGANG */}
      <TopKpiRow kpi={data.kpi} />

      {/* 7. PHẦN GIỮA: CHUỖI CÁC MÁY XẾP HÀNG NGANG (MACHINE FLOW ROW) */}
      <MachineFlowRow
        machines={data.machines}
        onSelectMachine={(machine) => setSelectedMachine(machine)}
      />

      {/* 8. PHẦN BOTTOM: 3 KHỐI THÔNG TIN DÀN HÀNG NGANG */}
      <BottomAnalyticsRow
        topErrors={data.topErrors}
        hourlyTrend={data.hourlyTrend}
        runtimeOverview={data.runtimeOverview}
      />

      {/* 9. CỬA SỔ NỔI CHI TIẾT MÁY TOÀN DIỆN (FULL-SCREEN MACHINE DETAIL MODAL) */}
      {selectedMachine && (
        <MachineDetailModal
          machine={selectedMachine}
          filter={filter}
          onClose={() => setSelectedMachine(null)}
        />
      )}
    </div>
  );
}
