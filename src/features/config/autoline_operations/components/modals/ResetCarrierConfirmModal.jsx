import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import useTheme from '../../../../../hooks/useTheme';

function formatTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export default function ResetCarrierConfirmModal({
  isOpen,
  modalStep,
  onClose,
  onContinue,
  onConfirm,
  productData,
  isExecuting = false,
}) {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const auth = useSelector((state) => state.auth);
  const operatorId = auth?.cardId || auth?.username || '-';

  const scopeOptions = useMemo(() => {
    const routingSteps = productData?.routingSteps || [];
    const distinctTypes = [];
    for (const step of routingSteps) {
      if (step?.productType && !distinctTypes.includes(step.productType)) {
        distinctTypes.push(step.productType);
      }
    }
    const allLabel =
      distinctTypes.length > 0
        ? `Toàn bộ chuyền (${distinctTypes.join(' + ')} · về Step 0)`
        : 'Toàn bộ chuyền (về Step 0)';

    const options = [{ value: 'ALL', label: allLabel, targetStepText: 'Step 0' }];
    for (const typeName of distinctTypes) {
      options.push({
        value: typeName,
        label: `Chỉ công đoạn ${typeName} (về Step 0)`,
        targetStepText: `Step 0 (${typeName})`,
      });
    }
    return options;
  }, [productData?.routingSteps]);

  const [selectedScope, setSelectedScope] = useState('ALL');

  useEffect(() => {
    if (isOpen) {
      setSelectedScope('ALL');
    }
  }, [isOpen]);

  const timestamp = useMemo(() => (isOpen ? formatTimestamp(new Date()) : ''), [isOpen, modalStep]);

  if (!isOpen) return null;

  const isStep1 = modalStep === 1;
  const serialNumber = productData?.serialNumber || '-';
  const carrierCode = productData?.carrierCode || '-';
  const lineName = productData?.lineName || '-';
  const completedSteps = productData?.completedSteps ?? 0;
  const totalSteps = productData?.totalSteps ?? 0;
  const currentStepText = `Step ${completedSteps}`;
  const statusText = `Step ${completedSteps} / ${totalSteps}`;
  const productLabel =
    productData?.productName && productData?.productCategory
      ? `${productData.productName} / ${productData.productCategory}`
      : productData?.productName || productData?.productCategory || '-';

  const activeScopeObj = scopeOptions.find((o) => o.value === selectedScope) || scopeOptions[0];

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
            <p
              className={`text-[11px] font-extrabold uppercase tracking-wider ${
                isStep1
                  ? isFoxconn
                    ? 'text-rose-600'
                    : 'text-rose-400'
                  : isFoxconn
                  ? 'text-blue-600'
                  : 'text-blue-400'
              }`}
            >
              {isStep1 ? 'THAO TÁC ĐẶC BIỆT' : 'XÁC NHẬN THAO TÁC'}
            </p>
            <h3 className="mt-0.5 flex items-center gap-2 text-base font-bold">
              {isStep1 ? (
                <svg className="w-4 h-4 text-rose-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              )}
              <span>RESET Carrier (Jig)</span>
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
          {isStep1 ? (
            <>
              {/* Thông tin bước 1 */}
              <div className={`${subBoxClass} grid grid-cols-1 sm:grid-cols-2 gap-3.5`}>
                <div>
                  <div className={labelClass}>SERIAL NUMBER</div>
                  <div className={valueClass}>{serialNumber}</div>
                </div>
                <div>
                  <div className={labelClass}>CARRIER</div>
                  <div className={valueClass}>{carrierCode}</div>
                </div>
                <div>
                  <div className={labelClass}>TRẠNG THÁI</div>
                  <div className={valueClass}>{statusText}</div>
                </div>
                <div>
                  <div className={labelClass}>KỸ SƯ</div>
                  <div className={valueClass}>{operatorId}</div>
                </div>
              </div>

              {/* Phạm vi RESET */}
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>
                  Phạm vi RESET
                </label>
                <select
                  value={selectedScope}
                  onChange={(e) => setSelectedScope(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer transition-colors ${
                    isFoxconn
                      ? 'border-blue-500 bg-white text-slate-900'
                      : 'border-blue-500 bg-[#151922] text-white'
                  }`}
                >
                  {scopeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className={isFoxconn ? 'bg-white text-slate-900' : 'bg-[#151922] text-white'}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Chu kỳ hiện tại -> Sau RESET */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div className={subBoxClass}>
                  <div className={labelClass}>CHU KỲ HIỆN TẠI</div>
                  <div className={`mt-1 text-sm font-bold ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                    {currentStepText}
                  </div>
                </div>

                <div className="flex justify-center">
                  <svg className={`w-4 h-4 ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </div>

                <div className={subBoxClass}>
                  <div className={labelClass}>SAU RESET</div>
                  <div className={`mt-1 text-sm font-bold ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                    {activeScopeObj.targetStepText}
                  </div>
                </div>
              </div>

              {/* Cảnh báo đỏ */}
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                  isFoxconn
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-rose-700/60 bg-rose-950/30 text-rose-200/90'
                }`}
              >
                <svg className={`w-4 h-4 shrink-0 mt-0.5 ${isFoxconn ? 'text-rose-600' : 'text-rose-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                <span>
                  Toàn bộ kết quả sản xuất trong chu kỳ hiện tại và liên kết SN–Carrier sẽ bị xoá. Không thể khôi phục trực tiếp sau khi RESET.
                </span>
              </div>
            </>
          ) : (
            <>
              {/* Bước 2: Thông tin chi tiết (giống form Bước 2 của Undo / Đổi Carrier / Xoá UNDO) */}
              <div className={`${subBoxClass} grid grid-cols-1 sm:grid-cols-2 gap-3.5`}>
                <div>
                  <div className={labelClass}>KỸ SƯ</div>
                  <div className={valueClass}>{operatorId}</div>
                </div>
                <div>
                  <div className={labelClass}>THỜI ĐIỂM</div>
                  <div className={valueClass}>{timestamp}</div>
                </div>
                <div>
                  <div className={labelClass}>SERIAL NUMBER</div>
                  <div className={valueClass}>{serialNumber}</div>
                </div>
                <div>
                  <div className={labelClass}>CARRIER</div>
                  <div className={valueClass}>{carrierCode}</div>
                </div>
                <div>
                  <div className={labelClass}>SẢN PHẨM / LOẠI</div>
                  <div className={valueClass}>{productLabel}</div>
                </div>
                <div>
                  <div className={labelClass}>LINE</div>
                  <div className={valueClass}>{lineName}</div>
                </div>
              </div>

              {/* Trước -> Sau thao tác */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div className={subBoxClass}>
                  <div className={labelClass}>TRƯỚC THAO TÁC</div>
                  <div className={`mt-1 text-sm font-bold leading-snug ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                    Chu kỳ hiện tại: {statusText}
                  </div>
                </div>

                <div className="flex justify-center">
                  <svg className={`w-4 h-4 ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </div>

                <div className={subBoxClass}>
                  <div className={labelClass}>SAU THAO TÁC</div>
                  <div className={`mt-1 text-sm font-bold leading-snug ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                    {activeScopeObj.targetStepText} · {activeScopeObj.label}
                  </div>
                </div>
              </div>

              {/* Ảnh hưởng dự kiến */}
              <div className={subBoxClass}>
                <div className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider ${isFoxconn ? 'text-blue-700' : 'text-blue-400'}`}>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <span>ẢNH HƯỞNG DỰ KIẾN</span>
                </div>
                <ul className={`mt-2 space-y-1.5 text-xs list-disc pl-4 ${isFoxconn ? 'text-slate-600' : 'text-zinc-300'}`}>
                  <li>Chuyển toàn bộ chu kỳ hiện tại trong phạm vi đã chọn về trạng thái UNDONE (Step 0).</li>
                  <li>Đưa sản phẩm & Carrier {carrierCode} về trạng thái sẵn sàng chạy lại từ Step 1.</li>
                  <li>Ghi nhận người thao tác: {operatorId}.</li>
                </ul>
              </div>

              {/* Cảnh báo bước 2 */}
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
                <span>Xác nhận đã kiểm tra sản phẩm và Carrier (Jig) vật lý theo đúng quy trình trước khi thực hiện RESET.</span>
              </div>
            </>
          )}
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
            onClick={isStep1 ? onContinue : () => onConfirm?.({ scope: selectedScope })}
            disabled={isExecuting}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-colors shadow-md cursor-pointer disabled:opacity-50 ${
              isStep1
                ? isFoxconn
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-[#e56b73] hover:bg-[#d85861]'
                : isFoxconn
                ? 'bg-blue-600 hover:bg-blue-700'
                : 'bg-[#4f8df9] hover:bg-[#3b7de8]'
            }`}
          >
            {isStep1 ? 'Tiếp tục RESET' : isExecuting ? 'Đang thực hiện...' : 'Xác nhận thực hiện'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

