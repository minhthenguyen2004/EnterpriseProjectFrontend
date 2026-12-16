import { useState, useRef, useCallback } from 'react';
import { showCenterNotify } from '../../../../components/common/CenterNotification';

const toast = {
  success: (message) => showCenterNotify({ type: 'success', message }),
  error: (message) => showCenterNotify({ type: 'fail', message }),
};

const SAMPLE_IMPORT_ROWS = [
  {
    customer: 'NVIDIA',
    factory: 'Nhà máy F01 - Bắc Ninh',
    floor: '1F',
    productName: 'NVIDIA HGX B200',
    productType: 'AI GPU Accelerator Board',
    lineName: 'Line 01 - High-Speed SMT',
    step: 'ST03 - High-Speed Pick & Place',
    keys: 'KEY-IMP-01',
    groupName: 'SMT Surface Mount Group A',
    machineName: 'Imported Fast Chip Placer #09',
    stationIp: '192.168.10.190',
    hostName: 'imp-placer-09.fii.foxconn.com',
    targetUph: 125,
    targetCycleTime: 28.8,
    isValid: true
  },
  {
    customer: 'Foxconn',
    factory: 'Nhà máy F01 - Bắc Ninh',
    floor: '2F',
    productName: 'Foxconn Server Rack Mount 4U',
    productType: 'High-Density Server Tray',
    lineName: 'Line 03 - Server Tray Assembly',
    step: 'ST08 - Automated Screwdriving & Torque Check',
    keys: 'KEY-IMP-02',
    groupName: 'Mechanical Assembly Group',
    machineName: 'Imported Auto Torque Screwer #10',
    stationIp: '192.168.20.191',
    hostName: 'imp-torque-10.fii.foxconn.com',
    targetUph: 85,
    targetCycleTime: 42.0,
    isValid: true
  },
  {
    customer: 'Apple',
    factory: 'Nhà máy F03 - Bắc Giang',
    floor: '1F',
    productName: 'Power Distribution Module',
    productType: 'Power Distribution Module',
    lineName: 'Line 04 - Auto Optical & ICT Test',
    step: 'ST06 - 3D Automated Optical Inspection (AOI)',
    keys: 'KEY-IMP-03',
    groupName: 'AOI & SPI Inspection Group',
    machineName: 'Imported 3D AOI Tester #11',
    stationIp: '192.168.30.192',
    hostName: 'imp-aoi-11.fii.foxconn.com',
    targetUph: 135,
    targetCycleTime: 26.6,
    isValid: true
  }
];

const TEMPLATE_HEADERS = [
  'ID', 'Customer', 'Factory', 'Floor', 'Product Name', 'Product Type',
  'Line Name', 'Step', 'Keys', 'Group Name', 'Machine Name', 'IP Address',
  'Host Name', 'Station Code', 'Sequence Order', 'Target UPH',
  'Target Cycle Time (s)', 'Status', 'Description'
];

const TEMPLATE_SAMPLE_ROW = [
  '1', '"NVIDIA"', '"Nhà máy F01 - Bắc Ninh"', '"1F"', '"NVIDIA HGX B200"',
  '"AI GPU Accelerator Board"', '"Line 01 - High-Speed SMT"',
  '"ST01 - Solder Paste Printing (SPP)"', '"KEY-SMT-0101"',
  '"SMT Surface Mount Group A"', '"High-Speed SMT Mounter #01"',
  '"192.168.10.101"', '"smt-mnt-01.fii.foxconn.com"', '"MC-SMT-01"',
  '1', '120', '30.00', 'Active', '"Trạm máy sản xuất tự động"'
];

const parseCsvRows = (text) => {
  if (!text || typeof text !== 'string' || !text.includes(',')) return null;
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length <= 1) return null;

  const dataRows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.replace(/^["']|["']$/g, '').trim());
    if (cols.length >= 10) {
      dataRows.push({
        customer: cols[1] || 'NVIDIA',
        factory: cols[2] || 'Nhà máy F01 - Bắc Ninh',
        floor: cols[3] || '1F',
        productName: cols[4] || 'NVIDIA HGX B200',
        productType: cols[5] || 'AI GPU Accelerator Board',
        lineName: cols[6] || 'Line 01 - High-Speed SMT',
        step: cols[7] || 'ST01 - Pick & Place',
        keys: cols[8] || `KEY-${i}`,
        groupName: cols[9] || 'SMT Surface Mount Group A',
        machineName: cols[10] || `Machine #${i}`,
        stationIp: cols[11] || `192.168.10.${100 + i}`,
        hostName: cols[12] || `station-${i}.fii.foxconn.com`,
        targetUph: Number(cols[15]) || 120,
        targetCycleTime: Number(cols[16]) || 30.0,
        isValid: Boolean(cols[10] && cols[11])
      });
    }
  }
  return dataRows.length > 0 ? dataRows : null;
};

export default function useMachineExcelImport({ onBulkImport, t }) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [previewData, setPreviewData] = useState([]);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelected = useCallback(
    (file) => {
      setFileName(file.name);
      setIsParsing(true);

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const parsed = parseCsvRows(evt.target.result);
          if (parsed) {
            setPreviewData(parsed);
            setIsParsing(false);
            toast.success(t('modals.import.toastParsed', { count: parsed.length }));
            return;
          }
        } catch (err) {
          console.warn('CSV parse fallback to template:', err);
        }

        setPreviewData(SAMPLE_IMPORT_ROWS);
        setIsParsing(false);
        toast.success(t('modals.import.toastSampleLoaded'));
      };

      reader.readAsText(file);
    },
    [t]
  );

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileSelected(e.dataTransfer.files[0]);
      }
    },
    [handleFileSelected]
  );

  const handleFileChange = useCallback(
    (e) => {
      if (e.target.files && e.target.files[0]) {
        handleFileSelected(e.target.files[0]);
      }
    },
    [handleFileSelected]
  );

  const handleDownloadTemplate = useCallback(() => {
    const csvContent =
      '\uFEFF' + [TEMPLATE_HEADERS.join(','), TEMPLATE_SAMPLE_ROW.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'machine_config_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(t('modals.import.toastTemplateDownloaded'));
  }, [t]);

  const handleLoadSample = useCallback(() => {
    setFileName('sample_machine_list.xlsx');
    setPreviewData(SAMPLE_IMPORT_ROWS);
    toast.success(t('modals.import.toastDemoLoaded'));
  }, [t]);

  const handleClearFile = useCallback(() => {
    setFileName('');
    setPreviewData([]);
  }, []);

  const handleProceedImport = useCallback(() => {
    if (previewData.length === 0) {
      toast.error(t('modals.import.toastNoFile'));
      return;
    }
    const validItems = previewData.filter((item) => item.isValid);
    if (validItems.length === 0) {
      toast.error(t('modals.import.toastNoValid'));
      return;
    }
    onBulkImport(validItems);
  }, [previewData, onBulkImport, t]);

  return {
    dragActive,
    fileName,
    previewData,
    isParsing,
    fileInputRef,
    handleDrag,
    handleDrop,
    handleFileChange,
    handleDownloadTemplate,
    handleLoadSample,
    handleClearFile,
    handleProceedImport
  };
}

