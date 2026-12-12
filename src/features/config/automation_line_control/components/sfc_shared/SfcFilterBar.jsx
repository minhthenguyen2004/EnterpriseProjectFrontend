import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';

/**
 * Thanh lọc 5 trường xếp hàng ngang:
 * 1. Tìm theo trường text nhưng có thể tìm theo SN/Carrier
 * 2. Dòng sản phẩm (Dropdown menu)
 * 3. Trạm / Group (Dropdown menu)
 * 4. Host (Trường text)
 * 5. Station IP (Trường text)
 */
export default function SfcFilterBar({
  filters,
  options,
  onFilterChange,
  onResetFilters,
  onSearch,
}) {
  const { t } = useTranslation('autoline');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const modelOptions = options?.models || [];
  const allStationOptions = options?.stations || [];
  const selectedProductName = (filters.productFamily || '').split('::')[0].trim().toUpperCase();
  const stationOptions = allStationOptions.filter(
    (s) =>
      !s.productName ||
      !selectedProductName ||
      s.productName.trim().toUpperCase() === selectedProductName
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      onSearch?.();
    }
  };

  return (
    <div
      className={`p-4 rounded-xl border transition-all ${
        isFoxconn
          ? 'bg-slate-50/80 border-slate-200/80 text-slate-800'
          : 'bg-zinc-950/60 border-zinc-800 text-zinc-100'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
          <span className={`text-xs font-bold uppercase tracking-wider ${ isFoxconn ? "text-slate-600" : "text-white"}`}>
            {t('control.sfc.filter.title')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetFilters}
            className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
              isFoxconn
                ? 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            {t('control.sfc.filter.btnReset')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Trường 1: Tìm theo SN / Carrier */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 flex items-center justify-between">
            <span>{t('control.sfc.filter.searchLabel')}</span>
            <span className="text-[10px] text-blue-500 font-mono">{t('control.sfc.filter.searchBadge')}</span>
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={filters.searchTerm}
                onChange={(e) => onFilterChange('searchTerm', e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('control.sfc.filter.searchPlaceholder')}
                className={`w-full pl-8 pr-3 py-2 text-xs rounded-xl font-mono border transition-all outline-none ${
                  isFoxconn
                    ? 'bg-white border-slate-300 text-slate-800 focus:ring-1 focus:ring-blue-500'
                    : 'bg-zinc-900 border-zinc-700 text-white focus:ring-1 focus:ring-[#76B900]'
                }`}
              />
              <svg
                className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <button
              type="button"
              onClick={() => onSearch?.()}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                isFoxconn
                  ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                  : 'bg-[#76B900] hover:bg-[#86D400] text-black font-black shadow-xs'
              }`}
              title="Tìm kiếm theo SN / Carrier Code"
            >
              Tìm
            </button>
          </div>
        </div>

        {/* Trường 2: Serial Number đi với Carrier (Chỉ đọc) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            Serial Number
          </label>
          <input
            type="text"
            value={filters.serialNumber || ''}
            readOnly
            placeholder="-"
            className={`w-full px-3 py-2 text-xs rounded-xl font-mono border transition-all outline-none cursor-not-allowed opacity-85 ${
              isFoxconn
                ? 'bg-slate-100 border-slate-300 text-slate-700'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
            }`}
          />
        </div>

        {/* Trường 3: Dòng sản phẩm (Không cho phép chọn) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            {t('control.sfc.filter.productFamily')}
          </label>
          <select
            value={filters.productFamily}
            disabled
            className={`w-full px-3 py-2 text-xs rounded-xl border transition-all outline-none font-medium cursor-not-allowed opacity-85 ${
              isFoxconn
                ? 'bg-slate-100 border-slate-300 text-slate-700'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
            }`}
          >
            {modelOptions.map((model) => (
              <option key={model.id} value={model.id} className="dark:bg-zinc-900">
                {model.productType ? `${model.name} (${model.productType})` : model.name}
              </option>
            ))}
          </select>
        </div>

        {/* Trường 3: Trạm (Group) (Dropdown) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            {t('control.sfc.filter.stationGroup')}
          </label>
          <select
            value={filters.stationGroup}
            onChange={(e) => onFilterChange('stationGroup', e.target.value)}
            className={`w-full px-3 py-2 text-xs rounded-xl border transition-all outline-none font-medium cursor-pointer ${
              isFoxconn
                ? 'bg-white border-slate-300 text-slate-800'
                : 'bg-zinc-900 border-zinc-700 text-white'
            }`}
          >
            {stationOptions.map((group) => (
              <option key={`${group.productName || ''}-${group.id}`} value={group.id} className="dark:bg-zinc-900">
                {group.name}
              </option>
            ))}
          </select>
        </div>

        {/* Trường 4: Host (Trường text) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            {t('control.sfc.filter.host')}
          </label>
          <input
            type="text"
            value={filters.host}
            readOnly
            placeholder={t('control.sfc.filter.hostPlaceholder')}
            className={`w-full px-3 py-2 text-xs rounded-xl font-mono border transition-all outline-none cursor-not-allowed opacity-85 ${
              isFoxconn
                ? 'bg-slate-100 border-slate-300 text-slate-700'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
            }`}
          />
        </div>

        {/* Trường 5: Station IP (Trường text) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            {t('control.sfc.filter.stationIp')}
          </label>
          <input
            type="text"
            value={filters.stationIp}
            readOnly
            placeholder={t('control.sfc.filter.stationIpPlaceholder')}
            className={`w-full px-3 py-2 text-xs rounded-xl font-mono border transition-all outline-none cursor-not-allowed opacity-85 ${
              isFoxconn
                ? 'bg-slate-100 border-slate-300 text-slate-700'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
