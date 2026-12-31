import { useTranslation } from 'react-i18next';
import useTheme from '../../../hooks/useTheme';
import PageHeaderBar from '../../../components/common/PageHeaderBar';
import useAutolineOperations from './hooks/useAutolineOperations';
import AutolineTopScannerBar from './components/AutolineTopScannerBar';
import ProductionRoutingTable from './components/ProductionRoutingTable';
import StageDetailsSidebar from './components/StageDetailsSidebar';
import StageDetailHistoryModal from './components/modals/StageDetailHistoryModal';
import ChangeCarrierModal from './components/modals/ChangeCarrierModal';
import UndoConfirmModal from './components/modals/UndoConfirmModal';
import ClearUndoConfirmModal from './components/modals/ClearUndoConfirmModal';
import ResetCarrierConfirmModal from './components/modals/ResetCarrierConfirmModal';

export default function AutolineOperationsPage() {
  const { t } = useTranslation('autoline');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  const {
    // Top Bar
    scanMode,
    setScanMode,
    searchTerm,
    setSearchTerm,
    handleSearch,
    isSearching,
    searchError,
    hasSearched,

    // Product & Routing Data
    productData,
    selectedStepNumber,
    selectedStep,
    handleSelectStep,

    // Modals
    isDetailModalOpen,
    setIsDetailModalOpen,
    isChangeCarrierModalOpen,
    setIsChangeCarrierModalOpen,
    undoModalStep,
    setUndoModalStep,
    clearUndoModalStep,
    setClearUndoModalStep,
    resetCarrierModalStep,
    setResetCarrierModalStep,

    // Special Operations
    handleUndo,
    handleConfirmUndo,
    handleOpenChangeCarrier,
    handleChangeCarrier,
    handleClearUndo,
    handleConfirmClearUndo,
    handleResetCarrier,
    handleConfirmResetCarrier,

    // Toast
    toast
  } = useAutolineOperations();

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8 space-y-6 transition-colors duration-200 relative ${
        isFoxconn ? 'bg-slate-50 text-slate-800' : 'bg-zinc-950 text-zinc-100'
      }`}
    >
      {/* 1. Page Header Bar */}
      <PageHeaderBar
        breadcrumbs={[
          { label: t('operations.breadcrumbConfig'), isCurrent: false },
          { label: t('operations.breadcrumbOperations'), isCurrent: true }
        ]}
        title={t('operations.headerTitle')}
        badge={t('operations.headerBadge')}
        badgeType="brand"
        description={t('operations.headerDesc')}
        showFullscreen={true}
      />

      {/* 2. Top Bar: Tùy chọn quét đa phương thức + Ô input tìm kiếm + Nút Tìm kiếm */}
      <AutolineTopScannerBar
        scanMode={scanMode}
        onChangeScanMode={setScanMode}
        searchTerm={searchTerm}
        onChangeSearchTerm={setSearchTerm}
        onSearch={handleSearch}
        onOpenCamera={() => handleSearch()}
        onOpenImageUpload={() => handleSearch()}
      />

      {isSearching && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold ${
            isFoxconn
              ? 'bg-blue-50 border-blue-200 text-blue-800'
              : 'bg-zinc-900 border-zinc-700 text-zinc-200'
          }`}
        >
          Đang tra cứu lịch sử sản xuất...
        </div>
      )}

      {searchError && !isSearching && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold ${
            isFoxconn
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-amber-950/30 border-amber-500/40 text-amber-300'
          }`}
        >
          {searchError}
        </div>
      )}

      {!hasSearched && !isSearching && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-medium ${
            isFoxconn
              ? 'bg-white border-slate-200 text-slate-600'
              : 'bg-zinc-900/60 border-zinc-800 text-zinc-400'
          }`}
        >
          Nhập Serial Number, Carrier Code hoặc Keypart ở thanh phía trên để tra cứu lịch sử lộ trình sản xuất.
        </div>
      )}

      {/* 3. Không gian làm việc phân chia theo tỉ lệ 2:1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Phần 2: Cột Trái - Lộ trình sản xuất (Tỉ lệ 2) */}
        <div className="lg:col-span-2">
          <ProductionRoutingTable
            routingSteps={productData.routingSteps}
            completedSteps={productData.completedSteps}
            totalSteps={productData.totalSteps}
            selectedStepNumber={selectedStepNumber}
            lineName={productData.lineName}
            productName={productData.productName}
            productType={productData.productCategory}
            onSelectStep={handleSelectStep}
          />
        </div>

        {/* Phần 1: Cột Phải - Chi tiết công đoạn & Thao tác đặc biệt (Tỉ lệ 1) */}
        <div className="lg:col-span-1">
          <StageDetailsSidebar
            selectedStep={selectedStep}
            productData={productData}
            onOpenStageDetails={() => setIsDetailModalOpen(true)}
            onUndo={handleUndo}
            onOpenChangeCarrier={handleOpenChangeCarrier}
            onClearUndo={handleClearUndo}
            onResetCarrier={handleResetCarrier}
          />
        </div>
      </div>

      {/* 4. Modal: Chi tiết công đoạn & Lịch sử lỗi */}
      <StageDetailHistoryModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        stepData={selectedStep}
        productData={productData}
      />

      {/* 5. Modal: Đổi Carrier (Jig) */}
      <ChangeCarrierModal
        isOpen={isChangeCarrierModalOpen}
        onClose={() => setIsChangeCarrierModalOpen(false)}
        productData={productData}
        currentCarrier={productData.carrierCode}
        onConfirmChange={handleChangeCarrier}
      />

      {/* 5b. Modal: Xác nhận UNDO 2 bước */}
      <UndoConfirmModal
        isOpen={undoModalStep > 0}
        modalStep={undoModalStep}
        onClose={() => setUndoModalStep(0)}
        onContinue={() => setUndoModalStep(2)}
        onConfirm={handleConfirmUndo}
        productData={productData}
        selectedStep={selectedStep}
      />

      {/* 5c. Modal: Xác nhận Xoá UNDO 2 bước */}
      <ClearUndoConfirmModal
        isOpen={clearUndoModalStep > 0}
        modalStep={clearUndoModalStep}
        onClose={() => setClearUndoModalStep(0)}
        onContinue={() => setClearUndoModalStep(2)}
        onConfirm={handleConfirmClearUndo}
        productData={productData}
      />

      {/* 5d. Modal: Xác nhận RESET Carrier (Jig) 2 bước */}
      <ResetCarrierConfirmModal
        isOpen={resetCarrierModalStep > 0}
        modalStep={resetCarrierModalStep}
        onClose={() => setResetCarrierModalStep(0)}
        onContinue={() => setResetCarrierModalStep(2)}
        onConfirm={handleConfirmResetCarrier}
        productData={productData}
      />

      {/* 6. Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-in">
          <div
            className={`px-4 py-3 rounded-2xl border shadow-2xl flex items-center gap-2.5 text-xs font-bold ${
              toast.type === 'success'
                ? isFoxconn
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-emerald-950/90 text-emerald-300 border-emerald-700/80 backdrop-blur-md'
                : toast.type === 'warning'
                ? isFoxconn
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-amber-950/90 text-amber-300 border-amber-700/80 backdrop-blur-md'
                : isFoxconn
                ? 'bg-blue-50 text-blue-800 border-blue-300'
                : 'bg-zinc-900/90 text-zinc-100 border-zinc-700/80 backdrop-blur-md'
            }`}
          >
            <span className="text-base">
              {toast.type === 'success' ? '✅' : toast.type === 'warning' ? '⚠️' : 'ℹ️'}
            </span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

