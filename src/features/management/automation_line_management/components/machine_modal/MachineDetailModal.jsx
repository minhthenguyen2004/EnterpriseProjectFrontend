import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';
import {
  getAutolineMachineDetail,
  getMachineTelemetry,
  getSnTelemetry,
} from '../../services/autolineApi';
import MachineInfoCard from './left_column/MachineInfoCard';
import MachineRuntimeCard from './left_column/MachineRuntimeCard';
import SerialNumberTable from './left_column/SerialNumberTable';
import MachineHourlyYieldChart from './right_analytics/MachineHourlyYieldChart';
import MachineHourlyErrorCodeChart from './right_analytics/MachineHourlyErrorCodeChart';
import MachineDetailTabsContainer from './right_tabs/MachineDetailTabsContainer';
import MachineStatusBadge from '../machine_flow/MachineStatusBadge';

export default function MachineDetailModal({ machine, filter = {}, onClose }) {
  const { t } = useTranslation('autoline');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [selectedSerial, setSelectedSerial] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isTelemetryLoading, setIsTelemetryLoading] = useState(false);
  const [telemetryError, setTelemetryError] = useState(null);
  const telemetryAbortRef = useRef(null);

  useEffect(() => {
    if (!machine?.ip) return;
    const controller = new AbortController();
    telemetryAbortRef.current?.abort();
    setIsLoading(true);
    setError(null);
    setSelectedSerial(null);
    setIsTelemetryLoading(false);
    setTelemetryError(null);

    getAutolineMachineDetail(
      machine.ip,
      {
        lineName: machine.lineName || filter.lineId || undefined,
        step: machine.step ?? undefined,
        productType: filter.productTypeId || undefined,
        productName: filter.productName?.trim() || undefined,
        startDate: filter.enableDateTime ? filter.startDate : undefined,
        endDate: filter.enableDateTime ? filter.endDate : undefined,
      },
      { signal: controller.signal }
    )
      .then((detail) => {
        setModalData(detail);
        setSelectedSerial(detail?.serialNumbers?.[0] || null);
      })
      .catch((err) => {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
          setError(err?.response?.data?.message || err?.message || 'Không thể tải chi tiết trạm máy.');
        }
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [
    machine,
    filter.lineId,
    filter.productTypeId,
    filter.productName,
    filter.enableDateTime,
    filter.startDate,
    filter.endDate,
  ]);

  const handleSelectSerial = useCallback(
    async (sn) => {
      // Bấm lại dòng đang chọn (hoặc truyền null) sẽ quay về lọc toàn bộ theo IP máy
      const isClearing =
        !sn ||
        (selectedSerial &&
          (selectedSerial.id != null && sn.id != null
            ? selectedSerial.id === sn.id
            : selectedSerial.serialNumber === sn.serialNumber));

      telemetryAbortRef.current?.abort();
      const controller = new AbortController();
      telemetryAbortRef.current = controller;

      setSelectedSerial(isClearing ? null : sn);
      setIsTelemetryLoading(true);
      setTelemetryError(null);

      try {
        const telemetry = isClearing
          ? await getMachineTelemetry(
              machine.ip,
              {
                startDate: filter.enableDateTime ? filter.startDate : undefined,
                endDate: filter.enableDateTime ? filter.endDate : undefined,
              },
              { signal: controller.signal }
            )
          : await getSnTelemetry(
              sn.id,
              { ipAddress: machine.ip },
              { signal: controller.signal }
            );

        if (telemetry) {
          setModalData((prev) =>
            prev
              ? {
                  ...prev,
                  keyParts: telemetry.keyParts || [],
                  aoiData: telemetry.aoiData || [],
                  screwData: telemetry.screwData || [],
                  pressFitData: telemetry.pressFitData || [],
                  vibrationData: telemetry.vibrationData || [],
                }
              : prev
          );
        }
      } catch (err) {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
          console.error('Failed to load telemetry:', err);
          setTelemetryError(
            err?.response?.data?.message || err?.message || 'Không thể lọc dữ liệu theo SN.'
          );
        }
      } finally {
        if (telemetryAbortRef.current === controller) {
          setIsTelemetryLoading(false);
        }
      }
    },
    [selectedSerial, machine?.ip, filter.enableDateTime, filter.startDate, filter.endDate]
  );

  // Lắng nghe phím ESC để đóng modal
  useEffect(() => {
    if (!machine) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [machine, onClose]);

  // Ngăn chặn cuộn trang body khi modal đang mở
  useEffect(() => {
    if (!machine) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [machine]);

  if (!machine) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
      />

      <div
        className={`relative z-10 w-[96vw] max-w-[1760px] rounded-3xl border shadow-2xl flex flex-col transition-all duration-300 overflow-hidden ${
          isFullscreen ? 'h-[98vh] max-h-none' : 'h-[92vh] max-h-240'
        } ${
          isFoxconn
            ? 'bg-slate-100 border-slate-300 text-slate-800'
            : 'bg-zinc-950/95 border-zinc-800 text-white shadow-[0_0_50px_rgba(0,0,0,0.8)]'
        }`}
      >
        {/* 1. HEADER MODAL */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 select-none ${
            isFoxconn
              ? 'bg-white border-slate-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-1 rounded-xl text-xs font-mono font-black ${
                isFoxconn ? 'bg-blue-100 text-[#002766]' : 'bg-[#76B900]/20 text-[#76B900]'
              }`}
            >
              {machine.stationNo || 'OP-10'}
            </span>

            <div>
              <div className="flex items-center gap-2">
                <h2
                  className={`text-base font-black tracking-tight ${
                    isFoxconn ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {machine.name || machine.machineName}
                </h2>
                <MachineStatusBadge status={machine.status} />
              </div>
              <p
                className={`text-[11px] font-medium leading-tight ${
                  isFoxconn ? 'text-slate-500' : 'text-zinc-400'
                }`}
              >
                {machine.model} • {modalData?.info?.lineName || machine.lineName || ''} • IP: {machine.ip}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className={`p-2 rounded-xl text-xs transition-all cursor-pointer ${
                isFoxconn
                  ? 'hover:bg-slate-100 text-slate-600'
                  : 'hover:bg-zinc-800 text-zinc-300'
              }`}
              title={isFullscreen ? t('management.machineModal.shrinkTitle') : t('management.machineModal.fullscreenTitle')}
            >
              {isFullscreen ? '🗗' : '🗖'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`p-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isFoxconn
                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-white'
              }`}
              title={t('management.machineModal.closeTooltip')}
            >
              {t('management.machineModal.closeBtn')}
            </button>
          </div>
        </div>

        {/* 2. BODY */}
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-sm font-semibold opacity-75">
            Đang tải chi tiết trạm máy...
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div
              className={`px-5 py-4 rounded-2xl border text-xs font-semibold ${
                isFoxconn
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}
            >
              {error}
            </div>
          </div>
        ) : modalData ? (
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-7">
            <div className="lg:col-span-4 flex flex-col gap-4 min-w-0">
              <MachineInfoCard
                info={
                  selectedSerial
                    ? {
                        ...modalData.info,
                        serialNumber: selectedSerial.serialNumber || modalData.info?.serialNumber,
                      }
                    : modalData.info
                }
              />
              <MachineRuntimeCard runtime={modalData.runtime} />
              <SerialNumberTable
                serialNumbers={modalData.serialNumbers || []}
                selectedSerial={selectedSerial}
                onSelectSerial={handleSelectSerial}
              />
            </div>

            <div className="lg:col-span-8 flex flex-col gap-3 min-w-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
                <MachineHourlyYieldChart data={modalData.hourlyYieldData || []} />
                <MachineHourlyErrorCodeChart data={modalData.hourlyErrorCodeData || []} />
              </div>

              <div className="flex-1 flex flex-col min-h-0 gap-2">
                {(selectedSerial || isTelemetryLoading || telemetryError) && (
                  <div
                    className={`px-3 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                      telemetryError
                        ? isFoxconn
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                        : isFoxconn
                          ? 'bg-blue-50/80 border-blue-200 text-blue-800'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                    }`}
                  >
                    <span className="font-semibold truncate">
                      {telemetryError
                        ? telemetryError
                        : isTelemetryLoading
                          ? 'Đang lọc dữ liệu Key Parts / AOI / Screw...'
                          : `Đang lọc theo SN: ${selectedSerial?.serialNumber}`}
                    </span>
                    {selectedSerial && !isTelemetryLoading && (
                      <button
                        type="button"
                        onClick={() => handleSelectSerial(null)}
                        className="shrink-0 font-bold underline cursor-pointer"
                      >
                        Xem theo IP máy
                      </button>
                    )}
                  </div>
                )}
                <MachineDetailTabsContainer
                  keyParts={modalData.keyParts || []}
                  aoiData={modalData.aoiData || []}
                  screwData={modalData.screwData || []}
                  pressFitData={modalData.pressFitData || []}
                  vibrationData={modalData.vibrationData || []}
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
