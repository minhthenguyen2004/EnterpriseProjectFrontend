import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';
import { DEFAULT_FILTERS, STATUS_FILTER_OPTIONS } from '../../constants/machineStatusConstants';

export default function MachineStatusFilterDrawer({
  isOpen,
  onClose,
  filters,
  productTypeOptions = [],
  onApplyFilters,
  onResetFilters,
  activeCount = 0,
}) {
  const { t } = useTranslation('machine');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  // Draft filters để chỉnh sửa trước khi bấm Áp Dụng
  const [draftFilters, setDraftFilters] = useState(filters);

  // Đồng bộ draftFilters khi filters từ bên ngoài thay đổi
  useEffect(() => {
    setDraftFilters(filters);
  }, [filters, isOpen]);

  const handleChange = (key, value) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApplyFilters && onApplyFilters(draftFilters);
    onClose && onClose();
  };

  const handleReset = () => {
    setDraftFilters(DEFAULT_FILTERS);
    onResetFilters && onResetFilters();
    onClose && onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 mt-0! overflow-hidden">
      {/* Backdrop mờ phía sau */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer Panel trượt ra từ lề trái */}
      <div
        className={`fixed inset-y-0 left-0 max-w-full flex pl-0 z-50 animate-slide-right ${
          isFoxconn ? 'text-slate-900' : 'text-white'
        }`}
      >
        <div
          className={`w-screen max-w-sm sm:max-w-md h-full flex flex-col shadow-2xl border-r transition-all ${
            isFoxconn
              ? 'bg-white border-slate-200'
              : 'bg-zinc-900/95 border-zinc-800 backdrop-blur-xl'
          }`}
        >
          {/* 1. Header Drawer */}
          <div
            className={`p-4 border-b flex items-center justify-between ${
              isFoxconn ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950/80 border-zinc-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                  isFoxconn ? 'bg-blue-100 text-[#002766]' : 'bg-[#76B900]/20 text-[#76B900]'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
              </div>
              <div>
                <h3 className={`text-sm font-black uppercase tracking-wider ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                  {t('statusManagement.filterDrawer.title', 'BỘ LỌC TRẠNG THÁI MÁY')}
                </h3>
                <p className={`text-[10px] ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
                  {activeCount > 0
                    ? t('statusManagement.filterDrawer.activeCount', 'Đang áp dụng {{count}} tiêu chí lọc', { count: activeCount })
                    : t('statusManagement.filterDrawer.noActiveFilter', 'Chưa áp dụng tiêu chí lọc nào')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`p-2 rounded-xl transition-all cursor-pointer border flex items-center justify-center shadow-xs ${
                isFoxconn
                  ? 'bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border-slate-200 hover:border-rose-200'
                  : 'bg-zinc-800/90 hover:bg-rose-950/60 text-zinc-300 hover:text-rose-400 border-zinc-700 hover:border-rose-500/50'
              }`}
              title={t('statusManagement.filterDrawer.closeTooltip', 'Đóng bảng lọc (ESC)')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* 2. Thân Drawer: Lọc theo Loại sản phẩm (Product Type) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            <div className="space-y-2">
              <label className={`font-bold flex items-center gap-1.5 ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>
                <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <span>{t('statusManagement.filterDrawer.productTypeLabel', 'Loại Sản Phẩm (Product Type):')}</span>
              </label>

              <select
                value={draftFilters?.productType || 'all'}
                onChange={(e) => handleChange('productType', e.target.value)}
                className={`w-full text-xs font-semibold px-3 py-2.5 rounded-xl border focus:outline-none cursor-pointer transition-all ${
                  isFoxconn
                    ? 'bg-white border-slate-300 text-slate-800 focus:ring-1 focus:ring-blue-500'
                    : 'bg-zinc-800 border-zinc-700 text-white focus:ring-1 focus:ring-[#76B900]'
                }`}
              >
                <option value="all">
                  {t('statusManagement.filterDrawer.allProductTypes', 'Tất cả loại sản phẩm')}
                </option>
                {productTypeOptions.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Lọc theo Trạng thái vận hành (Status) */}
            <div className="space-y-1.5">
              <label className={`font-bold flex items-center gap-1.5 ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>
                <svg className="w-3.5 h-3.5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>{t('statusManagement.filterDrawer.statusLabel', 'Trạng Thái Vận Hành (Status):')}</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_FILTER_OPTIONS.map((opt) => {
                  const isSelected = (draftFilters?.status || 'all') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChange('status', opt.id)}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer text-left flex items-center justify-between ${
                        isSelected
                          ? isFoxconn
                            ? 'bg-[#002766] text-white border-blue-900 shadow-xs'
                            : 'bg-[#76B900] text-black border-[#76B900] font-black shadow-[0_0_8px_rgba(118,185,0,0.3)]'
                          : isFoxconn
                            ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            : 'bg-zinc-800/80 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                      }`}
                    >
                      <span>{t(`statusManagement.filterDrawer.statusOptions.${opt.id}`, opt.label)}</span>
                      {isSelected && <span>✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Footer Drawer: Nút Đặt Lại & Nút Áp Dụng Lọc */}
          <div
            className={`p-4 border-t flex items-center justify-between gap-3 ${
              isFoxconn ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950/80 border-zinc-800'
            }`}
          >
            <button
              type="button"
              onClick={handleReset}
              className={`w-1/2 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isFoxconn
                  ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700'
              }`}
            >
              {t('statusManagement.filterDrawer.btnReset', 'Đặt Lại Mặc Định')}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className={`w-1/2 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-md ${
                isFoxconn
                  ? 'bg-[#002766] hover:bg-blue-900 text-white shadow-blue-900/20'
                  : 'bg-[#76B900] hover:bg-[#86d400] text-black shadow-[0_0_15px_rgba(118,185,0,0.35)]'
              }`}
            >
              {t('statusManagement.filterDrawer.btnApply', 'Áp Dụng Lọc')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
