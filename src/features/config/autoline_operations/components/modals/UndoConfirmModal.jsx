import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import useTheme from '../../../../../hooks/useTheme';

function formatTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatStepLabel(stepObj) {
  if (!stepObj) return 'Step -';
  const stepNum = stepObj.stepNumber ?? '-';
  if (stepObj.productType && stepObj.rawStep != null) {
    return `Step ${stepNum} (${stepObj.productType} · Step ${stepObj.rawStep})`;
  }
  return `Step ${stepNum}`;
}

export default function UndoConfirmModal({
  isOpen,
  modalStep,
  onClose,
  onContinue,
  onConfirm,
  productData,
  selectedStep,
  isExecuting = false,
}) {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const auth = useSelector((state) => state.auth);
  const operatorId = auth?.cardId || auth?.username || '-';

  const timestamp = useMemo(() => (isOpen ? formatTimestamp(new Date()) : ''), [isOpen, modalStep]);

  if (!isOpen) return null;

  const isStep1 = modalStep === 1;
  const routingSteps = productData?.routingSteps || [];
  const ranSteps = routingSteps.filter((s) => s.status && s.status !== 'PENDING');
  const lastRanStep = ranSteps.length > 0 ? ranSteps[ranSteps.length - 1] : selectedStep;

  const targetStepLabel = formatStepLabel(selectedStep);
  const targetStation = selectedStep?.groupName || selectedStep?.stationName || '';
  const targetWithStation = targetStation ? `${targetStepLabel} · ${targetStation}` : targetStepLabel;

  const lastRanStepLabel = formatStepLabel(lastRanStep);
  const lastRanStation = lastRanStep?.groupName || lastRanStep?.stationName || '';
  const lastRanWithStation = lastRanStation ? `${lastRanStepLabel} · ${lastRanStation}` : lastRanStepLabel;

  const productLabel =
    productData?.productName && productData?.productCategory
      ? `${productData.productName} / ${productData.productCategory}`
      : productData?.productName || productData?.productCategory || '-';

  const overlayClass =
    'fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150';
  const cardClass = isFoxconn
    ? 'w-full max-w-xl rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]'
    : 'w-full max-w-xl rounded-2xl border border-zinc-700/80 bg-[#1a1f29] text-zinc-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]';
  const subBoxClass = isFoxconn
    ? 'rounded-xl border border-slate-200 bg-slate-50 p-3.5'
    : 'rounded-xl border border-zinc-700/70 bg-[#151922] p-3.5';
  const labelClass = isFoxconn
    ? 'text-[11px] font-bold uppercase tracking-wider text-slate-500'
    : 'text-[11px] font-bold uppercase tracking-wider text-zinc-400';
  const valueClass = isFoxconn
    ? 'mt-0.5 text-sm font-bold font-mono text-slate-900 break-all'
    : 'mt-0.5 text-sm font-bold font-mono text-white break-all';

  return createPortal(
    <div className={overlayClass} onClick={onClose}>
      <div className={cardClass} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={`flex items-start justify-between px-5 py-4 border-b ${isFoxconn ? 'border-slate-200' : 'border-zinc-800'}`}>
          <div>
            <p className={`text-[11px] font-extrabold uppercase tracking-wider ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`}>
              {isStep1 ? 'THAO TÁC ĐẶC BIỆT' : 'XÁC NHẬN THAO TÁC'}
            </p>
            <h3 className="mt-0.5 flex items-center gap-2 text-base font-bold">
              {isStep1 ? (
                <svg className="w-4 h-4 text-zinc-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              )}
              <span>UNDO về {isStep1 ? `Step ${selectedStep?.stepNumber ?? '-'}` : targetStepLabel}</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isFoxconn
                ? 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                : 'border-zinc-700 bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700'
            }`}
            aria-label="Đóng"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 overflow-y-auto">
          {/* Thông tin đối tượng */}
          <div className={`${subBoxClass} grid grid-cols-1 sm:grid-cols-2 gap-3.5`}>
            {!isStep1 && (
              <>
                <div>
                  <div className={labelClass}>KỸ SƯ</div>
                  <div className={valueClass}>{operatorId}</div>
                </div>
                <div>
                  <div className={labelClass}>THỜI ĐIỂM</div>
                  <div className={valueClass}>{timestamp}</div>
                </div>
              </>
            )}
            <div>
              <div className={labelClass}>SERIAL NUMBER</div>
              <div className={valueClass}>{productData?.serialNumber || '-'}</div>
            </div>
            <div>
              <div className={labelClass}>CARRIER</div>
              <div className={valueClass}>{productData?.carrierCode || '-'}</div>
            </div>
            <div>
              <div className={labelClass}>SẢN PHẨM / LOẠI</div>
              <div className={valueClass}>{productLabel}</div>
            </div>
            <div>
              <div className={labelClass}>LINE</div>
              <div className={valueClass}>{productData?.lineName || '-'}</div>
            </div>
          </div>

          {/* Trước -> Sau */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
            <div className={subBoxClass}>
              <div className={labelClass}>{isStep1 ? 'TRƯỚC UNDO' : 'TRƯỚC THAO TÁC'}</div>
              <div className={`mt-1 text-sm font-bold leading-snug ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                Đã chạy tới {isStep1 ? lastRanStepLabel : lastRanWithStation}
              </div>
            </div>

            <div className="flex justify-center">
              <svg className={`w-4 h-4 ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </div>

            <div className={subBoxClass}>
              <div className={labelClass}>{isStep1 ? 'SAU UNDO' : 'SAU THAO TÁC'}</div>
              <div className={`mt-1 text-sm font-bold leading-snug ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                {targetWithStation}
              </div>
            </div>
          </div>

          {/* Ảnh hưởng dự kiến (Bước 2) */}
          {!isStep1 && (
            <div className={subBoxClass}>
              <div className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider ${isFoxconn ? 'text-blue-700' : 'text-blue-400'}`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>ẢNH HƯỞNG DỰ KIẾN</span>
              </div>
              <ul className={`mt-2 space-y-1.5 text-xs list-disc pl-4 ${isFoxconn ? 'text-slate-600' : 'text-zinc-300'}`}>
                <li>
                  Thu hồi kết quả trong chu kỳ hiện tại: {targetStepLabel}
                  {targetStation ? `: ${targetStation}` : ''}.
                </li>
                <li>Đưa sản phẩm về hàng đợi của {targetStepLabel}.</li>
                <li>Ghi nhận người thao tác: {operatorId}.</li>
              </ul>
            </div>
          )}

          {/* Cảnh báo */}
          <div
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
              isFoxconn
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-amber-700/60 bg-amber-950/30 text-amber-200/90'
            }`}
          >
            <svg className={`w-4 h-4 shrink-0 mt-0.5 ${isFoxconn ? 'text-amber-600' : 'text-amber-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <span>
              {isStep1
                ? `Kết quả từ ${targetStepLabel} đến ${lastRanStepLabel} sẽ được thu hồi khỏi chu kỳ hiện tại.`
                : `Di chuyển Carrier (Jig) vật lý về trước công đoạn ${targetStepLabel} trước khi cho chuyền tiếp tục.`}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`mt-auto flex items-center justify-end gap-2.5 px-5 py-3.5 border-t ${
            isFoxconn ? 'border-slate-200 bg-slate-50' : 'border-zinc-800 bg-[#151922]'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isExecuting}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
              isFoxconn
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={isStep1 ? onContinue : onConfirm}
            disabled={isExecuting}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-colors shadow-md cursor-pointer disabled:opacity-50 ${
              isFoxconn ? 'bg-blue-600 hover:bg-blue-700' : 'bg-[#4f8df9] hover:bg-[#3b7de8]'
            }`}
          >
            {isStep1 ? 'Tiếp tục UNDO' : isExecuting ? 'Đang thực hiện...' : 'Xác nhận thực hiện'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

