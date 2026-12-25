import { useState, useMemo, useEffect, useCallback } from 'react';

export default function useAoiDataTab({ aoiData = [], onSelectAoiItem }) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'step'
  const [selectedStepFilter, setSelectedStepFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('ALL'); // 'ALL' | 'PASS' | 'FAIL'
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadSingleSuccess, setDownloadSingleSuccess] = useState(false);

  const uniqueSteps = useMemo(() => {
    return Array.from(new Set(aoiData.map((d) => d.step)));
  }, [aoiData]);

  const filteredData = useMemo(() => {
    let list = aoiData;
    if (filterMode === 'step' && selectedStepFilter) {
      list = list.filter((d) => d.step === selectedStepFilter);
    }
    if (resultFilter === 'PASS') {
      list = list.filter((d) => String(d.result || '').toUpperCase() === 'PASS');
    } else if (resultFilter === 'FAIL') {
      list = list.filter((d) => {
        const res = String(d.result || '').toUpperCase();
        return res === 'FAIL' || res === 'NG';
      });
    }
    return list;
  }, [aoiData, filterMode, selectedStepFilter, resultFilter]);

  const [selectedItem, setSelectedItem] = useState(() => aoiData[0] || null);

  useEffect(() => {
    setFilterMode('all');
    setSelectedStepFilter('');
    setResultFilter('ALL');
  }, [aoiData]);

  useEffect(() => {
    if (filteredData.length > 0) {
      if (!selectedItem || !filteredData.some((d) => d.id === selectedItem.id)) {
        setSelectedItem(filteredData[0]);
      }
    } else {
      setSelectedItem(null);
    }
  }, [filteredData, selectedItem]);

  const handleToggleStepFilter = useCallback(() => {
    if (filterMode === 'step') {
      setFilterMode('all');
      setSelectedStepFilter('');
    } else {
      setFilterMode('step');
      if (uniqueSteps.length > 0 && !selectedStepFilter) {
        setSelectedStepFilter(uniqueSteps[0]);
      }
    }
  }, [filterMode, uniqueSteps, selectedStepFilter]);

  const handleViewAll = useCallback(() => {
    setFilterMode('all');
    setSelectedStepFilter('');
  }, []);

  const handleRowClick = useCallback(
    (item) => {
      setSelectedItem(item);
      if (onSelectAoiItem) {
        onSelectAoiItem(item);
      }
    },
    [onSelectAoiItem]
  );

  const handleDownloadAll = useCallback(() => {
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  }, []);

  const handleDownloadSingle = useCallback(() => {
    setDownloadSingleSuccess(true);
    setTimeout(() => setDownloadSingleSuccess(false), 2000);
  }, []);

  return {
    filterMode,
    selectedStepFilter,
    setSelectedStepFilter,
    resultFilter,
    setResultFilter,
    downloadSuccess,
    downloadSingleSuccess,
    uniqueSteps,
    filteredData,
    selectedItem,
    isSelectedFail: selectedItem?.result === 'FAIL' || selectedItem?.result === 'NG',
    handleToggleStepFilter,
    handleViewAll,
    handleRowClick,
    handleDownloadAll,
    handleDownloadSingle
  };
}

