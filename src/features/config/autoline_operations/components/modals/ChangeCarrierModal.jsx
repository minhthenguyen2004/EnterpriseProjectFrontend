import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import useTheme from '../../../../../hooks/useTheme';

function formatTimestamp(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export default function ChangeCarrierModal({
  isOpen,
  onClose,
  productData,
  currentCarrier,
  onConfirmChange,
  isExecuting = false,
}) {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const auth = useSelector((state) => state.auth);
  const operatorId = auth?.cardId || auth?.username || '-';

  const [modalStep, setModalStep] = useState(1);
  const [newCarrierCode, setNewCarrierCode] = useState('');
  const [targetLine, setTargetLine] = useState('');

  useEffect(() => {
    if (isOpen) {
      setModalStep(1);
      setNewCarrierCode('');
      setTargetLine('');
    }
  }, [isOpen]);

  const timestamp = useMemo(() => (isOpen ? formatTimestamp(new Date()) : ''), [isOpen, modalStep]);

  if (!isOpen) return null;

  const isStep1 = modalStep === 1;
  const serialNumber = productData?.serialNumber || '-';
  const activeCarrier = currentCarrier || productData?.carrierCode || '-';
  const currentLine = productData?.lineName || '-';
  const trimmedNewCarrier = newCarrierCode.trim();
  const trimmedTargetLine = targetLine.trim();
  const finalLine = trimmedTargetLine || currentLine;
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

  const handleContinue = () => {
    if (!trimmedNewCarrier) return;
    setModalStep(2);
  };

  const handleConfirm = async () => {
    if (!trimmedNewCarrier) return;
    await onConfirmChange?.({
      newCarrierCode: trimmedNewCarrier,
      targetLine: trimmedTargetLine || undefined,
    });
  };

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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              )}
              <span>Đổi Carrier (Jig)</span>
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
              {/* Thông tin hiện tại */}
              <div className={`${subBoxClass} grid grid-cols-1 sm:grid-cols-2 gap-3.5`}>
                <div>
                  <div className={labelClass}>SERIAL NUMBER</div>
                  <div className={valueClass}>{serialNumber}</div>
                </div>
                <div>
                  <div className={labelClass}>CARRIER HIỆN TẠI</div>
                  <div className={valueClass}>{activeCarrier}</div>
                </div>
                <div>
                  <div className={labelClass}>LINE HIỆN TẠI</div>
                  <div className={valueClass}>{currentLine}</div>
                </div>
              </div>

              {/* Carrier mới */}
              <div className={subBoxClass}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className={`text-sm font-bold ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>Carrier mới</div>
                    <p className={`text-xs mt-0.5 ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Nhập bằng bàn phím, súng quét USB hoặc camera.
                    </p>
                  </div>
                  <svg className={`w-4 h-4 shrink-0 mt-0.5 ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>

                <div
                  className={`mt-2.5 flex items-center rounded-xl border overflow-hidden ${
                    isFoxconn ? 'border-slate-300 bg-white' : 'border-zinc-700 bg-[#1a1f29]'
                  }`}
                >
                  <span className={`pl-3 pr-2 ${isFoxconn ? 'text-slate-400' : 'text-zinc-500'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h1v12H4V6zm3 0h2v12H7V6zm4 0h1v12h-1V6zm3 0h2v12h-2V6zm4 0h2v12h-2V6z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    value={newCarrierCode}
                    onChange={(e) => setNewCarrierCode(e.target.value)}
                    placeholder="Quét hoặc nhập mã Carrier"
                    autoFocus
                    className={`flex-1 py-2.5 pr-2 text-xs font-mono outline-none bg-transparent ${
                      isFoxconn ? 'text-slate-900 placeholder:text-slate-400' : 'text-white placeholder:text-zinc-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => document.getElementById('change-carrier-camera-hint')?.focus()}
                    className={`px-3.5 py-2.5 text-xs font-bold border-l flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isFoxconn
                        ? 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        : 'border-zinc-700 bg-zinc-800/80 text-zinc-200 hover:bg-zinc-700'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>Quét camera</span>
                  </button>
                </div>
              </div>

              {/* Đổi Line đích (tùy chọn) */}
              <div className={subBoxClass}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className={`text-sm font-bold ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>Đổi Line đích (tùy chọn)</div>
                    <p className={`text-xs mt-0.5 ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Để mặc định nếu chỉ đổi Carrier và giữ nguyên Line hiện tại.
                    </p>
                  </div>
                  <svg className={`w-4 h-4 shrink-0 mt-0.5 ${isFoxconn ? 'text-blue-600' : 'text-blue-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h4v4H4V6zm12 0h4v4h-4V6zM10 14h4v4h-4v-4zM6 10v2a2 2 0 002 2h2m8-4v2a2 2 0 01-2 2h-2" />
                  </svg>
                </div>

                <div
                  className={`mt-2.5 flex items-center rounded-xl border overflow-hidden ${
                    isFoxconn ? 'border-slate-300 bg-white' : 'border-zinc-700 bg-[#1a1f29]'
                  }`}
                >
                  <span className={`pl-3 pr-2 ${isFoxconn ? 'text-slate-400' : 'text-zinc-500'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 3v12m0 0a3 3 0 103 3H6m0-3a3 3 0 110 6m12-12a3 3 0 10-3-3v6a3 3 0 01-3 3H9" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    value={targetLine}
                    onChange={(e) => setTargetLine(e.target.value)}
                    placeholder={`Để trống để giữ nguyên Line (${currentLine})`}
                    className={`flex-1 py-2.5 pr-3 text-xs font-mono outline-none bg-transparent ${
                      isFoxconn ? 'text-slate-900 placeholder:text-slate-400' : 'text-white placeholder:text-zinc-500'
                    }`}
                  />
                </div>
              </div>

              {/* Lưu ý */}
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                  isFoxconn
                    ? 'border-slate-200 bg-slate-50 text-slate-600'
                    : 'border-zinc-700/70 bg-[#151922] text-zinc-300'
                }`}
              >
                <svg className={`w-4 h-4 shrink-0 mt-0.5 ${isFoxconn ? 'text-amber-600' : 'text-amber-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>
                  Toàn bộ dữ liệu của chu kỳ hiện tại sẽ được chuyển sang Carrier mới. Carrier hiện tại chỉ được giải phóng sau khi hệ thống xác nhận thành công.
                </span>
              </div>
            </>
          ) : (
            <>
              {/* Bước 2: Thông tin chi tiết */}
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
                  <div className={valueClass}>{activeCarrier}</div>
                </div>
                <div>
                  <div className={labelClass}>SẢN PHẨM / LOẠI</div>
                  <div className={valueClass}>{productLabel}</div>
                </div>
                <div>
                  <div className={labelClass}>LINE</div>
                  <div className={valueClass}>{finalLine}</div>
                </div>
              </div>

              {/* Trước -> Sau thao tác */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div className={subBoxClass}>
                  <div className={labelClass}>TRƯỚC THAO TÁC</div>
                  <div className={`mt-1 text-sm font-bold leading-snug ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                    Carrier hiện tại: {activeCarrier}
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
                    Carrier mới: {trimmedNewCarrier} · Toàn bộ chu kỳ hiện tại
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
                  <li>Chuyển toàn bộ dữ liệu của chu kỳ hiện tại sang Carrier {trimmedNewCarrier}.</li>
                  <li>Liên kết Serial Number {serialNumber} với Carrier mới.</li>
                  <li>Giải phóng Carrier hiện tại {activeCarrier}.</li>
                  <li>Giữ nguyên tiến trình sản xuất hiện tại và ghi nhận người thao tác {operatorId}.</li>
                </ul>
              </div>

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
                <span>Xác nhận sản phẩm đã được đặt đúng vào Carrier (Jig) mới trước khi thực hiện.</span>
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
            onClick={isStep1 ? handleContinue : handleConfirm}
            disabled={isExecuting || (isStep1 && !trimmedNewCarrier)}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-colors shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isFoxconn ? 'bg-blue-600 hover:bg-blue-700' : 'bg-[#4f8df9] hover:bg-[#3b7de8]'
            }`}
          >
            {isStep1 ? 'Tiếp tục đổi Carrier' : isExecuting ? 'Đang thực hiện...' : 'Xác nhận thực hiện'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
