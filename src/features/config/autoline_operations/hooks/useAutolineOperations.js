import { useState, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { lookupAutolineOperation } from '../services/autolineOperationsApi';

const EMPTY_PRODUCT_OPERATION = {
  codeType: '',
  serialNumber: '',
  carrierCode: '',
  productName: '',
  productCategory: '',
  lineName: '',
  totalSteps: 0,
  completedSteps: 0,
  selectedStepNumber: null,
  routingSteps: [],
};

export default function useAutolineOperations() {
  const { t } = useTranslation('autoline');

  // 1. Chế độ quét & Từ khóa tìm kiếm Top Bar
  const [scanMode, setScanMode] = useState('manual'); // 'manual' | 'camera' | 'image'
  const [searchTerm, setSearchTerm] = useState('');

  // 2. Dữ liệu tra cứu sản phẩm & lộ trình
  const [productData, setProductData] = useState(EMPTY_PRODUCT_OPERATION);
  const [selectedStepNumber, setSelectedStepNumber] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const searchAbortRef = useRef(null);

  // 3. Modals state
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isChangeCarrierModalOpen, setIsChangeCarrierModalOpen] = useState(false);
  const [undoModalStep, setUndoModalStep] = useState(0); // 0: closed, 1: step 1, 2: step 2
  const [clearUndoModalStep, setClearUndoModalStep] = useState(0); // 0: closed, 1: step 1, 2: step 2
  const [resetCarrierModalStep, setResetCarrierModalStep] = useState(0); // 0: closed, 1: step 1, 2: step 2

  // 4. Toast Feedback
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Bước đang được chọn
  const selectedStep = useMemo(() => {
    const steps = productData.routingSteps || [];
    if (steps.length === 0) return null;
    return steps.find((s) => s.stepNumber === selectedStepNumber) || steps[0];
  }, [productData, selectedStepNumber]);

  // Handler tìm kiếm lịch sử tra cứu theo SN, Carrier hoặc Keypart
  const handleSearch = useCallback(
    async (termToSearch) => {
      const raw = termToSearch !== undefined ? termToSearch : searchTerm;
      const query = String(raw || '').trim();
      if (!query) {
        showToast(t('operations.toast.searchEmpty'), 'warning');
        return;
      }

      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;

      setIsSearching(true);
      setSearchError(null);
      setHasSearched(true);

      try {
        const result = await lookupAutolineOperation(query, { signal: controller.signal });
        if (result) {
          setProductData(result);
          setSelectedStepNumber(result.selectedStepNumber ?? result.routingSteps?.[0]?.stepNumber ?? null);
          showToast(t('operations.toast.searchFound', { sn: result.serialNumber }), 'success');
        }
      } catch (err) {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
          const msg = err?.response?.data?.message || err?.message || 'Không tìm thấy lịch sử tra cứu.';
          setSearchError(msg);
          setProductData(EMPTY_PRODUCT_OPERATION);
          setSelectedStepNumber(null);
          showToast(msg, 'warning');
        }
      } finally {
        if (searchAbortRef.current === controller) {
          setIsSearching(false);
        }
      }
    },
    [searchTerm, showToast, t]
  );

  // Handler chọn bước trong bảng lộ trình (chỉ cho chọn các bước đã chạy, không cho chọn bước PENDING)
  const handleSelectStep = useCallback(
    (stepNumber) => {
      const target = (productData.routingSteps || []).find((s) => s.stepNumber === stepNumber);
      if (!target || target.status === 'PENDING') return;
      setSelectedStepNumber(stepNumber);
    },
    [productData.routingSteps]
  );

  // Các thao tác đặc biệt chưa triển khai ở giai đoạn này
  const notifyNotImplemented = useCallback(() => {
    showToast('Các thao tác điều khiển chưa được triển khai trong giai đoạn này.', 'info');
  }, [showToast]);

  const handleOpenUndoModal = useCallback(() => {
    if (!productData?.serialNumber || !selectedStep) {
      showToast('Vui lòng tra cứu sản phẩm và chọn công đoạn cần UNDO.', 'warning');
      return;
    }
    setUndoModalStep(1);
  }, [productData?.serialNumber, selectedStep, showToast]);

  const handleConfirmUndo = useCallback(() => {
    setUndoModalStep(0);
    notifyNotImplemented();
  }, [notifyNotImplemented]);

  const handleOpenChangeCarrierModal = useCallback(() => {
    if (!productData?.serialNumber) {
      showToast('Vui lòng tra cứu sản phẩm trước khi đổi Carrier (Jig).', 'warning');
      return;
    }
    setIsChangeCarrierModalOpen(true);
  }, [productData?.serialNumber, showToast]);

  const handleConfirmChangeCarrier = useCallback(() => {
    setIsChangeCarrierModalOpen(false);
    notifyNotImplemented();
  }, [notifyNotImplemented]);

  const handleOpenClearUndoModal = useCallback(() => {
    if (!productData?.serialNumber) {
      showToast('Vui lòng tra cứu sản phẩm trước khi Xoá UNDO.', 'warning');
      return;
    }
    setClearUndoModalStep(1);
  }, [productData?.serialNumber, showToast]);

  const handleConfirmClearUndo = useCallback(() => {
    setClearUndoModalStep(0);
    notifyNotImplemented();
  }, [notifyNotImplemented]);

  const handleOpenResetCarrierModal = useCallback(() => {
    if (!productData?.serialNumber) {
      showToast('Vui lòng tra cứu sản phẩm trước khi RESET Carrier (Jig).', 'warning');
      return;
    }
    setResetCarrierModalStep(1);
  }, [productData?.serialNumber, showToast]);

  const handleConfirmResetCarrier = useCallback(() => {
    setResetCarrierModalStep(0);
    notifyNotImplemented();
  }, [notifyNotImplemented]);

  return {
    scanMode,
    setScanMode,
    searchTerm,
    setSearchTerm,
    handleSearch,
    isSearching,
    searchError,
    hasSearched,

    productData,
    selectedStepNumber,
    selectedStep,
    handleSelectStep,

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

    handleUndo: handleOpenUndoModal,
    handleConfirmUndo,
    handleOpenChangeCarrier: handleOpenChangeCarrierModal,
    handleChangeCarrier: handleConfirmChangeCarrier,
    handleClearUndo: handleOpenClearUndoModal,
    handleConfirmClearUndo,
    handleResetCarrier: handleOpenResetCarrierModal,
    handleConfirmResetCarrier,

    toast,
  };
}
