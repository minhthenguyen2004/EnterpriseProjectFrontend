import { useState, useCallback, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getCarriersForUnlock,
  getRecentUnlockHistory,
  unlockCarriersBatch,
} from '../services/unlockCarrierApi';

const mapHistoryLog = (log) => ({
  id: `UNL-${log.id}`,
  timestamp: log.inspectionTime ? String(log.inspectionTime).replace('T', ' ').slice(0, 19) : '-',
  employeeId: log.inspector || '-',
  carrierCode: log.carrierCode || '-',
  lineName: log.lineName || '-',
  inspectionType: (log.inspectionType || 'manual').toLowerCase(),
  resetCycleCount: (log.actionTaken || '').toUpperCase().includes('RESET'),
  previousCycles: log.cycleCountAtInspection ?? 0,
  result: log.result || 'PASS',
  note: log.note || '',
  statusAfter: log.result === 'PASS' ? 'ACTIVE' : 'LOCKED',
});

export default function useUnlockCarrier() {
  const { t } = useTranslation('carrier');

  // 1. Thông tin chung (Cột 1)
  const [generalInfo, setGeneralInfo] = useState({
    employeeId: 'V1029384',
    inspectionType: 'shift_start', // 'shift_start' | 'periodic' | 'manual'
    resetCycleCount: true,
    result: 'PASS', // 'PASS' | 'FAIL'
    note: ''
  });

  // Handler cập nhật từng trường thông tin chung
  const updateGeneralInfo = useCallback((field, value) => {
    setGeneralInfo((prev) => ({
      ...prev,
      [field]: value
    }));
  }, []);

  // Handler toggle nút switch reset chu kỳ
  const toggleResetCycleCount = useCallback(() => {
    setGeneralInfo((prev) => ({
      ...prev,
      resetCycleCount: !prev.resetCycleCount
    }));
  }, []);

  // Handler chọn nhanh tag ghi chú
  const handleQuickTagSelect = useCallback((tag) => {
    setGeneralInfo((prev) => ({
      ...prev,
      note: prev.note ? `${prev.note}. ${tag}` : tag
    }));
  }, []);

  // 2. Danh sách khay & Lịch sử mở khóa từ Backend API
  const [carriersList, setCarriersList] = useState([]);
  const [historyList, setHistoryList] = useState([]);

  const refreshUnlockData = useCallback(async (signal) => {
    try {
      const [carriers, history] = await Promise.all([
        getCarriersForUnlock({}, signal ? { signal } : {}),
        getRecentUnlockHistory(signal ? { signal } : {}),
      ]);
      setCarriersList(Array.isArray(carriers) ? carriers : []);
      setHistoryList(Array.isArray(history) ? history.map(mapHistoryLog) : []);
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
        console.error('Failed to load unlock carrier data:', err);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refreshUnlockData(controller.signal);
    return () => controller.abort();
  }, [refreshUnlockData]);

  // 3. Quản lý Tabs (Cột 3: 'single' | 'line' | 'batch')
  const [activeTab, setActiveTab] = useState('single');

  // 4. Tab 1: Quét một khay
  const [singleCarrierCode, setSingleCarrierCode] = useState('');
  const [scannedCarrier, setScannedCarrier] = useState(null);
  const [scanError, setScanError] = useState(null);

  // Tìm kiếm thông tin khay theo mã
  const handleScanCarrier = useCallback(
    (codeToScan) => {
      const code = (codeToScan || singleCarrierCode).trim().toUpperCase();
      if (!code) {
        setScanError(t('unlock.toast.errScanEmpty'));
        setScannedCarrier(null);
        return null;
      }

      setScanError(null);
      const found = carriersList.find(
        (c) =>
          (c.carrierCode || '').toUpperCase() === code ||
          (c.rfidTag || '').toUpperCase().includes(code)
      );

      if (found) {
        setScannedCarrier(found);
        setSingleCarrierCode(found.carrierCode);
        return found;
      } else {
        setScannedCarrier(null);
        setScanError(`Không tìm thấy khay có mã "${code}" trong cơ sở dữ liệu.`);
        return null;
      }
    },
    [carriersList, singleCarrierCode, t]
  );

  // Xóa mã khay đang chọn
  const handleClearSingleCarrier = useCallback(() => {
    setSingleCarrierCode('');
    setScannedCarrier(null);
    setScanError(null);
  }, []);

  // 5. Tab 2: Toàn line (Cảnh báo + 3 Dropdown: Tên SP, Loại SP, Tên Line)
  const [selectedProductName, setSelectedProductName] = useState('all');
  const [selectedProductType, setSelectedProductType] = useState('all');
  const [selectedLine, setSelectedLine] = useState('all');

  const productNameOptions = useMemo(() => {
    const set = new Set(carriersList.map((c) => c.productName).filter(Boolean));
    return Array.from(set);
  }, [carriersList]);

  const productTypeOptions = useMemo(() => {
    const set = new Set(carriersList.map((c) => c.carrierType).filter(Boolean));
    return Array.from(set);
  }, [carriersList]);

  const lineNameOptions = useMemo(() => {
    const set = new Set(carriersList.map((c) => c.lineName).filter(Boolean));
    return Array.from(set);
  }, [carriersList]);

  const lineCarriers = useMemo(() => {
    return carriersList.filter((c) => {
      if (c.status !== 'LOCKED') return false;
      if (selectedProductName !== 'all' && c.productName !== selectedProductName) return false;
      if (selectedProductType !== 'all' && c.carrierType !== selectedProductType) return false;
      if (selectedLine !== 'all' && c.lineName !== selectedLine) return false;
      return true;
    });
  }, [carriersList, selectedProductName, selectedProductType, selectedLine]);

  const [selectedLineCarrierCodes, setSelectedLineCarrierCodes] = useState([]);

  // Tự động đồng bộ các mã khay được chọn khi bộ lọc thay đổi
  const handleToggleLineCarrier = useCallback((code) => {
    setSelectedLineCarrierCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }, []);

  // Chọn tất cả khay khớp điều kiện trên line
  const handleToggleSelectAllLineCarriers = useCallback(() => {
    if (selectedLineCarrierCodes.length === lineCarriers.length) {
      setSelectedLineCarrierCodes([]);
    } else {
      setSelectedLineCarrierCodes(lineCarriers.map((c) => c.carrierCode));
    }
  }, [lineCarriers, selectedLineCarrierCodes]);

  // 6. Tab 3: Nhiều khay (Batch)
  const [batchInput, setBatchInput] = useState('');
  const [batchQueue, setBatchQueue] = useState([]);

  const handleAddBatchCarriers = useCallback(() => {
    const raw = batchInput.trim();
    if (!raw) return;

    let codes = [];

    // Thử bóc tách theo định dạng JSON nếu đầu vào bắt đầu bằng [ hoặc {
    if (raw.startsWith('[') || raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((item) => {
            if (typeof item === 'string') {
              codes.push(item);
            } else if (item && typeof item === 'object') {
              const val = item.carrierCode || item.carrier_code || item.code || item.id;
              if (val) codes.push(String(val));
            }
          });
        } else if (parsed && typeof parsed === 'object') {
          const list = parsed.carriers || parsed.carrierCodes || parsed.codes || Object.keys(parsed);
          if (Array.isArray(list)) {
            list.forEach((item) => {
              if (typeof item === 'string') codes.push(item);
              else if (item && typeof item === 'object') {
                const val = item.carrierCode || item.code || item.id;
                if (val) codes.push(String(val));
              }
            });
          }
        }
      } catch (err) {
        console.warn('JSON parse error, falling back to comma/newline split:', err);
      }
    }

    // Nếu không phải JSON hoặc JSON không ra mã, phân tách bằng dấu phẩy và xuống dòng
    if (codes.length === 0) {
      codes = raw
        .split(/[\n\r,;]+/)
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
    }

    // Chuẩn hóa chữ in hoa
    codes = codes.map((c) => c.trim().toUpperCase()).filter((c) => c.length > 0);

    const newItems = codes.map((code) => {
      const match = carriersList.find((c) => c.carrierCode.toUpperCase() === code);
      return {
        carrierCode: code,
        lineName: match ? match.lineName : 'Line01',
        currentCycles: match ? match.currentCycles : 2000,
        status: match ? match.status : 'LOCKED'
      };
    });

    setBatchQueue((prev) => {
      const existing = new Set(prev.map((i) => i.carrierCode));
      const filtered = newItems.filter((i) => !existing.has(i.carrierCode));
      return [...prev, ...filtered];
    });

    setBatchInput('');
  }, [batchInput, carriersList]);

  const handleRemoveBatchItem = useCallback((carrierCode) => {
    setBatchQueue((prev) => prev.filter((item) => item.carrierCode !== carrierCode));
  }, []);

  // 7. Modal Camera Barcode Scanner
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);

  // 8. Toast Feedback
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // 9. Nút Xác Nhận Dài Dưới Cùng (Submit gọi API lưu Backend)
  const handleConfirmUnlock = useCallback(async () => {
    // Validation
    if (!generalInfo.employeeId.trim()) {
      showToast(t('unlock.toast.errInputEmpId'), 'error');
      return false;
    }

    let targetCodes = [];

    if (activeTab === 'single') {
      const target = scannedCarrier || handleScanCarrier(singleCarrierCode);
      if (!target || !target.carrierCode) {
        showToast(t('unlock.toast.errInvalidCarrier'), 'error');
        return false;
      }
      targetCodes = [target.carrierCode];
    } else if (activeTab === 'line') {
      if (selectedLineCarrierCodes.length === 0) {
        showToast(t('unlock.toast.errNoCarrierOnLine', { line: selectedLine }), 'error');
        return false;
      }
      targetCodes = selectedLineCarrierCodes;
    } else if (activeTab === 'batch') {
      if (batchQueue.length === 0) {
        showToast(t('unlock.toast.errEmptyBatch'), 'error');
        return false;
      }
      targetCodes = batchQueue.map((item) => item.carrierCode);
    }

    try {
      const res = await unlockCarriersBatch({
        carrierCodes: targetCodes,
        employeeId: generalInfo.employeeId.trim(),
        inspectionType: generalInfo.inspectionType,
        resetCycleCount: generalInfo.resetCycleCount,
        result: generalInfo.result,
        note: generalInfo.note || t('unlock.toast.defaultNote'),
        lineName: activeTab === 'line' ? selectedLine : undefined,
      });

      const unlockedCount = res?.unlockedCount ?? targetCodes.length;
      const countStr =
        unlockedCount === 1
          ? t('unlock.toast.singleCarrierTarget', { code: targetCodes[0] })
          : t('unlock.toast.multiCarrierTarget', { count: unlockedCount });
      showToast(
        generalInfo.result === 'PASS'
          ? t('unlock.toast.successPass', { target: countStr })
          : t('unlock.toast.warningFail', { target: countStr }),
        generalInfo.result === 'PASS' ? 'success' : 'warning'
      );

      await refreshUnlockData();

      if (activeTab === 'single') {
        setSingleCarrierCode('');
        setScannedCarrier(null);
      } else if (activeTab === 'line') {
        setSelectedLineCarrierCodes([]);
      } else if (activeTab === 'batch') {
        setBatchQueue([]);
      }
      return true;
    } catch (err) {
      showToast(
        err?.response?.data?.message || err?.message || 'Không thể mở khóa khay gá.',
        'error'
      );
      return false;
    }
  }, [
    activeTab,
    batchQueue,
    generalInfo,
    handleScanCarrier,
    refreshUnlockData,
    scannedCarrier,
    selectedLine,
    selectedLineCarrierCodes,
    showToast,
    singleCarrierCode,
    t
  ]);

  return {
    // Form thông tin chung
    generalInfo,
    updateGeneralInfo,
    toggleResetCycleCount,
    handleQuickTagSelect,

    // Dữ liệu & Lịch sử
    carriersList,
    historyList,

    // Tabs
    activeTab,
    setActiveTab,

    // Tab 1: Single
    singleCarrierCode,
    setSingleCarrierCode,
    scannedCarrier,
    scanError,
    handleScanCarrier,
    handleClearSingleCarrier,

    // Tab 2: Line
    selectedProductName,
    setSelectedProductName,
    selectedProductType,
    setSelectedProductType,
    selectedLine,
    setSelectedLine,
    productNameOptions,
    productTypeOptions,
    lineNameOptions,
    lineCarriers,
    selectedLineCarrierCodes,
    handleToggleLineCarrier,
    handleToggleSelectAllLineCarriers,

    // Tab 3: Batch
    batchInput,
    setBatchInput,
    batchQueue,
    handleAddBatchCarriers,
    handleRemoveBatchItem,

    // Camera modal
    isCameraModalOpen,
    setIsCameraModalOpen,

    // Action chính
    handleConfirmUnlock,

    // Toast
    toast
  };
}

