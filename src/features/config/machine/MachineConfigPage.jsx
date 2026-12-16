import { useTranslation } from 'react-i18next';
import { showCenterNotify } from '../../../components/common/CenterNotification';
import useTheme from '../../../hooks/useTheme';
import { usePermission } from '../../../hooks/usePermission';
import useMachineConfigData from './hooks/useMachineConfigData';
import MachineConfigHeaderBar from './components/header/MachineConfigHeaderBar';
import MachineConfigToolbar from './components/toolbar/MachineConfigToolbar';
import MachineConfigTable from './components/table/MachineConfigTable';
import Pagination from '../../../components/common/Pagination';
import MachineConfigFormModal from './components/modals/MachineConfigFormModal';
import MachineConfigDetailModal from './components/modals/MachineConfigDetailModal';
import MachineDeleteConfirmModal from './components/modals/MachineDeleteConfirmModal';
import MachineExcelImportModal from './components/modals/MachineExcelImportModal';

export default function MachineConfigPage() {
  const { t } = useTranslation('machine');
  const { brand } = useTheme();
  const { hasPermission } = usePermission();
  const isFoxconn = brand === 'foxconn';

  const {
    // Data & Counts
    isLoading,
    isSubmitting,
    error,
    reloadMachines,
    paginatedMachines,
    totalItems,
    totalPages,
    safeCurrentPage,
    pageSize,
    startIndex,
    endIndex,
    allCount,
    activeCount,
    standbyCount,

    // Filters & Search
    searchQuery,
    setSearchQuery,
    columnFilters,
    setColumnFilter,
    clearColumnFilter,
    resetAllFilters,
    activeFilterCount,
    actionFilter,
    setActionFilter,
    getUniqueValuesForColumn,

    // Sorting
    sortConfig,
    handleSort,

    // Pagination
    handlePageChange,
    handlePageSizeChange,

    // Modals & Handlers
    isFormModalOpen,
    setIsFormModalOpen,
    formModalMode,
    formInitialData,
    handleOpenCreateModal: rawOpenCreateModal,
    handleOpenEditModal: rawOpenEditModal,
    handleCreateMachine,
    handleUpdateMachine,

    isDetailModalOpen,
    setIsDetailModalOpen,
    selectedDetailMachine,
    handleOpenDetailModal,

    isDeleteModalOpen,
    setIsDeleteModalOpen,
    selectedDeleteMachine,
    handleOpenDeleteModal: rawOpenDeleteModal,
    handleDeleteMachine,

    isExcelModalOpen,
    setIsExcelModalOpen,
    handleBulkImport,
    handleExportCsv
  } = useMachineConfigData();

  const handleOpenCreateModal = (...args) => {
    if (!hasPermission('MACHINE_CONFIG:CREATE')) {
      showCenterNotify({ type: 'fail', message: 'Bạn không có quyền thêm mới cấu hình máy' });
      return;
    }
    rawOpenCreateModal(...args);
  };

  const handleOpenEditModal = (...args) => {
    if (!hasPermission('MACHINE_CONFIG:UPDATE')) {
      showCenterNotify({ type: 'fail', message: 'Bạn không có quyền chỉnh sửa cấu hình máy' });
      return;
    }
    rawOpenEditModal(...args);
  };

  const handleOpenDeleteModal = (...args) => {
    if (!hasPermission('MACHINE_CONFIG:DELETE')) {
      showCenterNotify({ type: 'fail', message: 'Bạn không có quyền xóa cấu hình máy' });
      return;
    }
    rawOpenDeleteModal(...args);
  };

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8 space-y-5 transition-colors duration-300 relative ${
        isFoxconn ? 'bg-slate-50 text-slate-900' : 'bg-zinc-950 text-white'
      }`}
    >
      {/* 1. Top Header Bar with Breadcrumb, Titles and KPI Badges */}
      <MachineConfigHeaderBar
        allCount={allCount}
        activeCount={activeCount}
        standbyCount={standbyCount}
        filteredCount={totalItems}
        activeFilterCount={activeFilterCount}
        onResetFilters={resetAllFilters}
      />

      {/* 2. Top Toolbar with Instant Search, Excel Import/Export and Create Button */}
      <MachineConfigToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCreateModal={handleOpenCreateModal}
        onOpenExcelModal={() => setIsExcelModalOpen(true)}
        onExportCsv={handleExportCsv}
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
            onClick={reloadMachines}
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

      {/* 3. Master Configuration Table with 13 Columns & Interactive Button Headers */}
      {isLoading && allCount === 0 ? (
        <div
          className={`p-10 rounded-2xl border text-center text-xs font-semibold ${
            isFoxconn
              ? 'bg-white border-slate-200 text-slate-500'
              : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'
          }`}
        >
          Đang tải danh sách cấu hình máy...
        </div>
      ) : (
        <MachineConfigTable
          machines={paginatedMachines}
          totalItems={totalItems}
          allCount={allCount}
          columnFilters={columnFilters}
          setColumnFilter={setColumnFilter}
          clearColumnFilter={clearColumnFilter}
          resetAllFilters={resetAllFilters}
          activeFilterCount={activeFilterCount}
          actionFilter={actionFilter}
          setActionFilter={setActionFilter}
          sortConfig={sortConfig}
          onSort={handleSort}
          getUniqueValuesForColumn={getUniqueValuesForColumn}
          onOpenDetail={handleOpenDetailModal}
          onOpenEdit={handleOpenEditModal}
          onOpenDelete={handleOpenDeleteModal}
        />
      )}

      {/* 4. Footer Pagination with Record Range, Page Size Selector & Controls */}
      <Pagination
        currentPage={safeCurrentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalItems={totalItems}
        startIndex={startIndex}
        endIndex={endIndex}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />

      {/* 5. Modals */}
      {/* Modal: Create & Edit Machine */}
      <MachineConfigFormModal
        isOpen={isFormModalOpen}
        mode={formModalMode}
        title={
          formModalMode === 'create'
            ? t('modals.form.createTitle')
            : t('modals.form.editTitle', { name: formInitialData?.machineName || '' })
        }
        submitButtonText={formModalMode === 'create' ? t('modals.form.btnCreate') : t('modals.form.btnUpdate')}
        initialData={formInitialData}
        isSubmitting={isSubmitting}
        onRefreshMachines={reloadMachines}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={formModalMode === 'create' ? handleCreateMachine : handleUpdateMachine}
      />

      {/* Modal: View Full Details */}
      <MachineConfigDetailModal
        isOpen={isDetailModalOpen}
        machine={selectedDetailMachine}
        onClose={() => setIsDetailModalOpen(false)}
        onSwitchToEdit={handleOpenEditModal}
      />

      {/* Modal: Confirm Delete */}
      <MachineDeleteConfirmModal
        isOpen={isDeleteModalOpen}
        machine={selectedDeleteMachine}
        isSubmitting={isSubmitting}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirmDelete={handleDeleteMachine}
      />

      {/* Modal: Import Excel / CSV */}
      <MachineExcelImportModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        onBulkImport={handleBulkImport}
      />
    </div>
  );
}
