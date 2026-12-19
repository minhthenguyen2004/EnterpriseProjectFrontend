import { useState, useCallback, useEffect } from 'react';
import {
  lookupAlabelProcess,
  searchAlabelSnDetails,
  searchAlabelErrorLogs,
} from '../services/autolineControlApi';

const EMPTY_PROCESS_RESULT = {
  identifier: '-',
  type: 'sn',
  detectedModel: '-',
  modelCode: '',
  carrierId: '-',
  carrierStatus: '-',
  currentStation: '-',
  currentStationName: '-',
  routerStep: '-',
  stepName: '-',
  wipStatus: '-',
  keypartsCount: { bound: 0, total: 0 },
  lastUpdated: '-',
  routeHistory: [],
};

/**
 * Custom Hook quản lý toàn bộ dữ liệu, state tra cứu tiến trình,
 * trạng thái 7 sub-tabs và nhật ký thực thi của phân hệ ALABEL Helper
 */
export default function useAlabelHelperData() {
  // 1. State tra cứu tiến trình (Process Tracking)
  const [searchType, setSearchType] = useState('sn'); // 'sn' | 'carrier' | 'keypart'
  const [searchQuery, setSearchQuery] = useState('');
  const [detectedModel, setDetectedModel] = useState('');
  const [manualModel, setManualModel] = useState(''); // Để trống = tự động nhận diện
  const [isModelDropdownExpanded, setIsModelDropdownExpanded] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [processResult, setProcessResult] = useState(EMPTY_PROCESS_RESULT);

  // 2. State điều phối 7 Sub-tabs
  const [activeSubTab, setActiveSubTab] = useState('undo_reset');
  const [isExecutingAction, setIsExecutingAction] = useState(null);

  // Form states cho từng sub-tab
  const [undoResetForm, setUndoResetForm] = useState({
    targetType: 'sn', // 'sn' | 'carrier'
    targetCode: 'SN8839210492-NV',
    model: 'HGX_B200_NVL',
    subMode: 'undo', // 'undo' | 'cycle_reset'
    targetStep: '020',
    sn: 'SN8839210492-NV',
    station: 'ST03-SMT-A',
  });

  const [transferForm, setTransferForm] = useState({
    sn: 'SN8839210492-NV',
    oldCarrier: 'CARRIER-RFID-8819',
    newCarrier: 'CARRIER-RFID-9920',
    model: 'HGX_B200_NVL',
    targetStep: '040',
  });

  const [clearUndoForm, setClearUndoForm] = useState({
    targetType: 'sn', // 'sn' | 'carrier'
    targetCode: 'SN8839210492-NV',
    model: 'HGX_B200_NVL',
    operatorId: 'NV-2026-08819',
    clearStep: '', // '' = Mặc định / Giữ nguyên step hiện tại
  });

  const [compensateForm, setCompensateForm] = useState({
    sn: 'SN8839210492-NV',
    carrierCode: 'CARRIER-RFID-8819',
    model: 'HGX_B200_NVL',
    line: 'LINE-01-SMT',
    targetStep: '030',
    operatorId: 'NV-2026-08819',
  });

  const [compensateRows, setCompensateRows] = useState([
    { id: 1, key: 'mac_eth0', value: '00:1B:44:11:3A:F0', type: 'VARCHAR' },
    { id: 2, key: 'vendor_pn', value: 'NV-HGX-B200-NVL-998', type: 'VARCHAR' },
  ]);

  const [changeKeypartForm, setChangeKeypartForm] = useState({
    targetType: 'sn', // 'sn' | 'carrier'
    targetCode: 'SN8839210492-NV',
    model: 'HGX_B200_NVL',
    operatorId: 'NV-2026-08819',
    selectedKeypart: 'GPU_MODULE_01',
    newKeypartValue: 'NV-B200-GPU-88921-REV2',
    // Giữ tương thích ngược:
    sn: 'SN8839210492-NV',
    keyCategory: 'GPU_MODULE_01',
    oldBarcode: 'NV-B200-GPU-88910',
    newBarcode: 'NV-B200-GPU-88921-REV2',
    reason: 'Thay thế linh kiện trạm Rework do lỗi hàn chân tiếp xúc',
  });

  const [snDetailsForm, setSnDetailsForm] = useState({
    targetType: 'sn', // 'sn' | 'carrier'
    targetCode: '',
    model: '', // '' = Tất cả dòng sản phẩm (Mặc định)
    topLimit: 100, // 50, 100, 200, 500, 1000
  });

  const [snDetailsList, setSnDetailsList] = useState([]);
  const [errorLogsForm, setErrorLogsForm] = useState({
    targetType: 'sn',
    targetCode: '',
    model: '',
    productType: '',
    line: '',
    errorSource: '',
    stage: '',
    station: '',
    topLimit: 100,
  });
  const [errorLogsList, setErrorLogsList] = useState([]);

  // 3. State quản lý Execution Logs Console
  const [executionLogs, setExecutionLogs] = useState([]);
  const [logFilterLevel, setLogFilterLevel] = useState('ALL');
  const [logKeyword, setLogKeyword] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);

  // Hàm tự động phát hiện model dựa trên giá trị query
  const autoDetectModel = useCallback((query) => {
    const q = (query || '').toUpperCase();
    if (q.includes('GB200') || q.includes('72')) {
      return 'NVIDIA GB200 NVL72 Liquid Cooled';
    }
    if (q.includes('H100')) {
      return 'NVIDIA HGX H100 SXM5 8-GPU';
    }
    if (q.includes('H200')) {
      return 'NVIDIA HGX H200 141GB HBM3e';
    }
    if (q.includes('NVLINK') || q.includes('SWITCH')) {
      return 'NVLink Switch System Tray';
    }
    return 'NVIDIA HGX B200 NVL (Blackwell)';
  }, []);

  // Đồng bộ model khi query thay đổi
  useEffect(() => {
    if (!manualModel) {
      setDetectedModel(autoDetectModel(searchQuery));
    }
  }, [searchQuery, manualModel, autoDetectModel]);

  // Handler: Tra cứu tiến trình (Process Lookup) - Kết nối API thật
  const handleProcessLookup = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);

    try {
      const data = await lookupAlabelProcess({
        searchType,
        query: searchQuery.trim(),
        model: manualModel || undefined,
      });

      const modelName = data?.detectedModel || manualModel || autoDetectModel(searchQuery);
      const newProcessResult = {
        identifier: data?.identifier || searchQuery.trim(),
        type: data?.type || searchType,
        detectedModel: modelName,
        modelCode: data?.modelCode || modelName,
        carrierId: data?.carrierId || '',
        carrierStatus: data?.carrierStatus || 'UNKNOWN',
        lineName: data?.lineName || '-',
        currentStation: data?.currentStation || '-',
        currentStationName: data?.currentStationName || '-',
        routerStep: data?.routerStep || '-',
        stepName: data?.stepName || '-',
        wipStatus: data?.wipStatus || 'IN_PROCESS',
        keypartsCount: data?.keypartsCount || { bound: 0, total: 0 },
        lastUpdated: data?.lastUpdated || new Date().toLocaleTimeString('vi-VN', { hour12: false }),
        routeHistory: data?.routeHistory || [],
        steps: data?.steps || [],
        keyparts: data?.keyparts || [],
      };

      setProcessResult(newProcessResult);
      setDetectedModel(modelName);

      // Đồng bộ vào form các sub-tab
      const resolvedModel = newProcessResult.modelCode || modelName;
      setUndoResetForm((prev) => ({
        ...prev,
        targetType: searchType === 'carrier' ? 'carrier' : 'sn',
        targetCode: searchQuery.trim(),
        sn: searchQuery.trim(),
        model: resolvedModel,
        targetStep: data?.steps?.length > 0 ? data.steps[0].step : prev.targetStep,
      }));
      setTransferForm((prev) => ({
        ...prev,
        sn: newProcessResult.identifier || searchQuery.trim(),
        oldCarrier: newProcessResult.carrierId || prev.oldCarrier,
        model: resolvedModel,
        targetStep: data?.steps?.length > 0 ? data.steps[0].step : prev.targetStep,
      }));
      setClearUndoForm((prev) => ({
        ...prev,
        targetType: searchType === 'carrier' ? 'carrier' : 'sn',
        targetCode: searchQuery.trim(),
        model: resolvedModel,
      }));
      setCompensateForm((prev) => ({
        ...prev,
        sn: newProcessResult.identifier || searchQuery.trim(),
        carrierCode: searchType === 'carrier' ? searchQuery.trim() : newProcessResult.carrierId || prev.carrierCode,
        model: resolvedModel,
        line: newProcessResult.lineName && newProcessResult.lineName !== '-' ? newProcessResult.lineName : prev.line,
        targetStep: (newProcessResult.routerStep && newProcessResult.routerStep !== '-')
          ? newProcessResult.routerStep
          : (data?.steps?.[0]?.step || prev.targetStep),
      }));
      setChangeKeypartForm((prev) => ({
        ...prev,
        targetType: searchType === 'carrier' ? 'carrier' : 'sn',
        targetCode: searchQuery.trim(),
        sn: newProcessResult.identifier || searchQuery.trim(),
        model: resolvedModel,
        selectedKeypart: data?.keyparts?.[0]?.id || prev.selectedKeypart,
        keyCategory: data?.keyparts?.[0]?.id || prev.keyCategory,
      }));
      setSnDetailsForm((prev) => ({
        ...prev,
        targetType: searchType === 'carrier' ? 'carrier' : 'sn',
        targetCode: searchQuery.trim(),
        model: resolvedModel,
      }));
      setErrorLogsForm((prev) => ({
        ...prev,
        targetType: searchType === 'carrier' ? 'carrier' : 'sn',
        targetCode: searchQuery.trim(),
        model: resolvedModel,
        station: newProcessResult.currentStation || prev.station,
      }));

      const now = new Date();
      const timeStr = now.toLocaleTimeString('vi-VN', { hour12: false }) + '.' + String(now.getMilliseconds()).padStart(3, '0');
      setExecutionLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'INFO',
          action: 'PROCESS_LOOKUP',
          target: searchQuery.trim(),
          latencyMs: 0,
          message: `[LOOKUP_OK] Tìm thấy tiến trình cho [${searchType.toUpperCase()}]: ${searchQuery.trim()} tại trạm ${newProcessResult.currentStation} (Step ${newProcessResult.routerStep}). Model: ${modelName}.`,
          payload: { searchType, query: searchQuery.trim(), model: modelName },
          response: { status: 'FOUND', station: newProcessResult.currentStation, routerStep: newProcessResult.routerStep },
        },
        ...prev,
      ]);
    } catch (err) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('vi-VN', { hour12: false }) + '.' + String(now.getMilliseconds()).padStart(3, '0');
      const errMsg = err?.response?.data?.message || err?.message || 'Không tìm thấy dữ liệu tra cứu.';
      setExecutionLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'ERROR',
          action: 'PROCESS_LOOKUP',
          target: searchQuery.trim(),
          latencyMs: 0,
          message: `[LOOKUP_ERROR] ${errMsg}`,
          payload: { searchType, query: searchQuery.trim(), model: manualModel },
          response: { status: 'NOT_FOUND', error: errMsg },
        },
        ...prev,
      ]);
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery, searchType, manualModel, autoDetectModel]);

  // Handler: Thực thi tác vụ 7 Sub-tabs
  const executeSubTabAction = useCallback(async (tabId) => {
    setIsExecutingAction(tabId);
    await new Promise((resolve) => setTimeout(resolve, 600));

    const now = new Date();
    const timeStr = now.toLocaleTimeString('vi-VN', { hour12: false }) + '.' + String(now.getMilliseconds()).padStart(3, '0');
    let newLog = null;

    switch (tabId) {
      case 'undo_reset': {
        const isUndo = (undoResetForm.subMode || 'undo') === 'undo';
        const targetDesc = undoResetForm.targetType === 'carrier' ? 'Carrier RFID' : 'SN';
        const targetVal = undoResetForm.targetCode || undoResetForm.sn || 'SN8839210492-NV';
        const operator = undoResetForm.operatorId || 'NV-2026-08819';
        const targetStep = undoResetForm.targetStep || '020';

        newLog = {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'SUCCESS',
          action: isUndo ? 'UNDO_TO_TARGET_STEP' : 'RESET_CYCLE_STEP_0',
          target: targetVal,
          latencyMs: isUndo ? 28 : 35,
          message: isUndo
            ? `[UNDO_OK] Hoàn tác đối tượng [${targetDesc}] ${targetVal} về Step ${targetStep} thành công. Nhân viên: ${operator}. Model: ${undoResetForm.model || 'HGX_B200_NVL'}.`
            : `[RESET_CYCLE_OK] Đã thực thi reset chu kỳ về Step 0 (Step 000 - Initial State) cho [${targetDesc}] ${targetVal}. Nhân viên: ${operator}. Model: ${undoResetForm.model || 'HGX_B200_NVL'}.`,
          payload: {
            targetType: undoResetForm.targetType || 'sn',
            targetCode: targetVal,
            model: undoResetForm.model || 'HGX_B200_NVL',
            operatorId: operator,
            subMode: undoResetForm.subMode || 'undo',
            targetStep: isUndo ? targetStep : '000',
          },
          response: {
            status: 'SUCCESS',
            targetStep: isUndo ? targetStep : '000',
            rollbackStation: isUndo ? 'ST02-SMT-SURFACE' : 'ST01-FEEDER',
            cycleReset: !isUndo,
          },
        };
        break;
      }
      case 'transfer': {
        const snVal = transferForm.sn || 'SN8839210492-NV';
        const oldCarrier = transferForm.oldCarrier || 'CARRIER-RFID-8819';
        const newCarrier = transferForm.newCarrier || 'CARRIER-RFID-9920';
        const modelVal = transferForm.model || 'HGX_B200_NVL';
        const operator = transferForm.operatorId || 'NV-2026-08819';
        const targetStep = transferForm.targetStep || '040';

        newLog = {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'SUCCESS',
          action: 'TRANSFER_CARRIER',
          target: `${snVal} ➔ ${newCarrier}`,
          latencyMs: 34,
          message: `[TRANSFER_OK] Đã điều chuyển thành công SN ${snVal} từ khay cũ [${oldCarrier}] sang khay mới [${newCarrier}] tại Step ${targetStep}. Model: ${modelVal}. Nhân viên: ${operator}.`,
          payload: {
            sn: snVal,
            oldCarrier,
            newCarrier,
            model: modelVal,
            operatorId: operator,
            targetStep,
          },
          response: {
            status: 'SUCCESS',
            sn: snVal,
            transferredToCarrier: newCarrier,
            targetStep,
            carrierStatus: 'ATTACHED_ON_CONVEYOR',
          },
        };
        break;
      }
      case 'clear_undo': {
        const targetType = clearUndoForm.targetType || 'sn';
        const targetDesc = targetType === 'carrier' ? 'Carrier RFID' : 'SN';
        const targetVal = clearUndoForm.targetCode || 'SN8839210492-NV';
        const modelVal = clearUndoForm.model || 'HGX_B200_NVL';
        const operator = clearUndoForm.operatorId || 'NV-2026-08819';
        const clearStep = clearUndoForm.clearStep || '';
        const stepDesc = clearStep ? `Step ${clearStep}` : 'Giữ nguyên step hiện tại (Toàn bộ chu kỳ)';

        newLog = {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'SUCCESS',
          action: 'CLEAR_UNDO_REWORK',
          target: `[${targetType.toUpperCase()}] ${targetVal}`,
          latencyMs: 26,
          message: `[CLEAR_UNDO_OK] Đã thực thi giải undo/rework (shared_clearundorework) cho [${targetDesc}] ${targetVal} (Model: ${modelVal}) tại ${stepDesc}. Nhân viên: ${operator}.`,
          payload: {
            targetType,
            targetCode: targetVal,
            model: modelVal,
            operatorId: operator,
            clearStep: clearStep || 'CURRENT',
            action: 'shared_clearundorework',
          },
          response: {
            status: 'SUCCESS',
            action: 'shared_clearundorework',
            unlocked: true,
            targetCode: targetVal,
            step: clearStep || 'CURRENT',
            latencyMs: 26,
          },
        };
        break;
      }
      case 'compensate_detail': {
        const snVal = compensateForm.sn || 'SN8839210492-NV';
        const carrierVal = compensateForm.carrierCode || 'CARRIER-RFID-8819';
        const modelVal = compensateForm.model || 'HGX_B200_NVL';
        const lineVal = compensateForm.line || 'LINE-01-SMT';
        const targetStepVal = compensateForm.targetStep || '030';
        const operator = compensateForm.operatorId || 'NV-2026-08819';

        newLog = {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'SUCCESS',
          action: 'MANUAL_INSERT_SN',
          target: `${snVal} | Khay: ${carrierVal}`,
          latencyMs: 38,
          message: `[MANUAL_INSERT_OK] Đã nạp bù dữ liệu SNDetails thành công từ Step 1 đến Step ${targetStepVal} qua SP [AutoLine].[Shared_ManualInsertSn] cho SN ${snVal} (Khay: ${carrierVal}, Chuyền: ${lineVal}, Model: ${modelVal}). Nhân viên: ${operator}.`,
          payload: {
            sn: snVal,
            carrierCode: carrierVal,
            model: modelVal,
            line: lineVal,
            targetStep: targetStepVal,
            operatorId: operator,
            spName: '[AutoLine].[Shared_ManualInsertSn]',
            action: 'Shared_ManualInsertSN',
          },
          response: {
            status: 'SUCCESS',
            sp: 'Shared_ManualInsertSN',
            sn: snVal,
            targetStep: targetStepVal,
            rowsInserted: 8,
            latencyMs: 38,
          },
        };
        // Cập nhật vào danh sách sndetails mẫu
        setSnDetailsList((prev) => [
          {
            id: Date.now(),
            key: 'manual_compensate_status',
            value: `SP_INSERTED_STEP_1_TO_${targetStepVal}`,
            station: targetStepVal,
            updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
            status: 'COMPENSATED',
          },
          ...prev,
        ]);
        break;
      }
      case 'change_keypart': {
        const targetType = changeKeypartForm.targetType || 'sn';
        const targetVal = changeKeypartForm.targetCode || changeKeypartForm.sn || 'SN8839210492-NV';
        const modelVal = changeKeypartForm.model || 'HGX_B200_NVL';
        const operator = changeKeypartForm.operatorId || 'NV-2026-08819';
        const keypart = changeKeypartForm.selectedKeypart || changeKeypartForm.keyCategory || 'GPU_MODULE_01';
        const newVal = changeKeypartForm.newKeypartValue || changeKeypartForm.newBarcode || 'NV-B200-GPU-88921-REV2';

        newLog = {
          id: `log-${Date.now()}`,
          timestamp: timeStr,
          level: 'SUCCESS',
          action: 'CHANGE_KEYPART_VALUE',
          target: `${targetType.toUpperCase()}: ${targetVal} | Key: ${keypart}`,
          latencyMs: 32,
          message: `[CHANGE_KEYPART_OK] Đã xác nhận thay đổi giá trị keypart '${keypart}' thành '${newVal}' trong bảng sndetaildatas cho ${targetType.toUpperCase()} '${targetVal}' (Model: ${modelVal}). Nhân viên: ${operator}.`,
          payload: {
            targetType,
            targetCode: targetVal,
            model: modelVal,
            operatorId: operator,
            selectedKeypart: keypart,
            newKeypartValue: newVal,
            tableName: 'sndetaildatas',
            action: 'update_keypart_sndetaildatas',
          },
          response: {
            status: 'SUCCESS',
            table: 'sndetaildatas',
            keypart,
            newValue: newVal,
            updatedRows: 1,
            auditId: `AUD-${Date.now().toString().slice(-6)}`,
            latencyMs: 32,
          },
        };

        // Cập nhật vào danh sách sndetails mẫu
        setSnDetailsList((prev) => [
          {
            id: Date.now(),
            key: `keypart_${keypart.toLowerCase()}`,
            value: newVal,
            station: 'ST03-SMT-A',
            updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
            status: 'UPDATED',
          },
          ...prev,
        ]);
        break;
      }
      case 'sndetails': {
        const targetType = snDetailsForm.targetType || 'sn';
        const targetVal = snDetailsForm.targetCode || processResult.identifier || '';
        const modelVal = snDetailsForm.model || '';
        const limitVal = snDetailsForm.topLimit || 100;

        try {
          const rows = await searchAlabelSnDetails({
            targetType,
            targetCode: targetVal || undefined,
            model: modelVal || undefined,
            topLimit: limitVal,
          });
          setSnDetailsList(rows);
          newLog = {
            id: `log-${Date.now()}`,
            timestamp: timeStr,
            level: 'INFO',
            action: 'SNDETAILS_FETCH',
            target: `${targetType.toUpperCase()}: ${targetVal || 'ALL'}`,
            latencyMs: 0,
            message: `[SNDETAILS_OK] Truy vấn thành công bảng sndetails cho ${targetType.toUpperCase()} '${targetVal}'. Đã tải ${rows.length} bản ghi (Top Limit: ${limitVal}).`,
            payload: { targetType, targetCode: targetVal, model: modelVal, topLimit: limitVal },
            response: { totalRows: rows.length, status: 'OK', topLimit: limitVal },
          };
        } catch (err) {
          newLog = {
            id: `log-${Date.now()}`,
            timestamp: timeStr,
            level: 'ERROR',
            action: 'SNDETAILS_FETCH',
            target: `${targetType.toUpperCase()}: ${targetVal}`,
            latencyMs: 0,
            message: `[SNDETAILS_ERROR] ${err?.response?.data?.message || err?.message || 'Lỗi truy vấn sndetails'}`,
            payload: { targetType, targetCode: targetVal, model: modelVal },
            response: { status: 'ERROR' },
          };
        }
        break;
      }
      case 'error_logs': {
        const targetType = errorLogsForm.targetType || 'sn';
        const targetVal = errorLogsForm.targetCode || '';
        const modelVal = errorLogsForm.model || '';
        const lineVal = errorLogsForm.line || '';
        const sourceVal = errorLogsForm.errorSource || '';
        const stationVal = errorLogsForm.station || '';
        const limitVal = errorLogsForm.topLimit || 100;

        try {
          const rows = await searchAlabelErrorLogs({
            targetType,
            targetCode: targetVal || undefined,
            model: modelVal || undefined,
            productType: errorLogsForm.productType || undefined,
            line: lineVal || undefined,
            errorSource: sourceVal || undefined,
            stage: errorLogsForm.stage || undefined,
            station: stationVal || undefined,
            topLimit: limitVal,
          });
          setErrorLogsList(rows);
          newLog = {
            id: `log-${Date.now()}`,
            timestamp: timeStr,
            level: 'WARNING',
            action: 'ERROR_LOGS_QUERY',
            target: `${targetType.toUpperCase()}: ${targetVal || 'ALL'} | Trạm: ${stationVal || 'ALL'}`,
            latencyMs: 0,
            message: `[ERROR_LOGS_OK] Truy vấn thành công bảng error_logs. Đã tải ${rows.length} bản ghi lỗi (Top Limit: ${limitVal}).`,
            payload: { targetType, targetCode: targetVal, model: modelVal, line: lineVal, station: stationVal, topLimit: limitVal },
            response: { count: rows.length, status: 'OK', topLimit: limitVal },
          };
        } catch (err) {
          newLog = {
            id: `log-${Date.now()}`,
            timestamp: timeStr,
            level: 'ERROR',
            action: 'ERROR_LOGS_QUERY',
            target: `${targetType.toUpperCase()}: ${targetVal}`,
            latencyMs: 0,
            message: `[ERROR_LOGS_ERROR] ${err?.response?.data?.message || err?.message || 'Lỗi truy vấn error_logs'}`,
            payload: { targetType, targetCode: targetVal },
            response: { status: 'ERROR' },
          };
        }
        break;
      }
      default:
        break;
    }

    if (newLog) {
      setExecutionLogs((prev) => [newLog, ...prev]);
    }
    setIsExecutingAction(null);
  }, [
    undoResetForm,
    transferForm,
    clearUndoForm,
    compensateRows,
    changeKeypartForm,
    processResult,
    snDetailsList.length,
    errorLogsList.length,
  ]);

  // Console Toolbar actions
  const handleClearLogs = useCallback(() => {
    setExecutionLogs([]);
  }, []);

  const handleExportLogs = useCallback(() => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(executionLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ALABEL_EXECUTION_LOGS_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [executionLogs]);

  // Bộ lọc logs hiển thị
  const filteredLogs = executionLogs.filter((log) => {
    const matchesLevel = logFilterLevel === 'ALL' || log.level === logFilterLevel;
    const matchesKeyword =
      !logKeyword.trim() ||
      log.action.toLowerCase().includes(logKeyword.toLowerCase()) ||
      log.target.toLowerCase().includes(logKeyword.toLowerCase()) ||
      log.message.toLowerCase().includes(logKeyword.toLowerCase());
    return matchesLevel && matchesKeyword;
  });

  return {
    // Process Lookup
    searchType,
    setSearchType,
    searchQuery,
    setSearchQuery,
    detectedModel,
    manualModel,
    setManualModel,
    isModelDropdownExpanded,
    setIsModelDropdownExpanded,
    isSearching,
    processResult,
    handleProcessLookup,

    // Sub-Tabs Management
    activeSubTab,
    setActiveSubTab,
    isExecutingAction,
    executeSubTabAction,

    // Sub-tab Form States & Handlers
    undoResetForm,
    setUndoResetForm,
    transferForm,
    setTransferForm,
    clearUndoForm,
    setClearUndoForm,
    compensateForm,
    setCompensateForm,
    compensateRows,
    setCompensateRows,
    changeKeypartForm,
    setChangeKeypartForm,
    snDetailsForm,
    setSnDetailsForm,
    snDetailsList,
    errorLogsForm,
    setErrorLogsForm,
    errorLogsList,

    // Execution Logs
    executionLogs: filteredLogs,
    rawLogsCount: executionLogs.length,
    logFilterLevel,
    setLogFilterLevel,
    logKeyword,
    setLogKeyword,
    autoScroll,
    setAutoScroll,
    handleClearLogs,
    handleExportLogs,
  };
}
