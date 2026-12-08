import { useTranslation } from 'react-i18next';
import useUphTaktTimeForm from './useUphTaktTimeForm';

/**
 * Khung cấu hình UPH & TAKT TIME CONFIGURATION (Card 1 của Tab 4)
 */
export default function UphTaktTimeCard({
  uphConfig = {},
  onSave,
  isFoxconn = false
}) {
  const { t } = useTranslation('machine');
  const {
    formState,
    errors,
    isEnabled,
    handleUphChange,
    handleCycleTimeChange,
    handleToleranceChange,
    handleToggleMonitoring,
    handleSave
  } = useUphTaktTimeForm({ uphConfig, onSave, t });

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 shadow-sm transition-all ${
        isFoxconn
          ? 'bg-white border-slate-200'
          : 'bg-zinc-950/80 border-zinc-800'
      }`}
    >
      {/* Tiêu đề Khung cấu hình */}
      <div className={`flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b ${
        isFoxconn ? 'border-slate-200/80' : 'border-zinc-800'
      }`}>
        <div className="flex items-center gap-2">
          <span className="text-lg">⏱️</span>
          <h3
            className={`text-xs font-black uppercase tracking-wider ${
              isFoxconn ? 'text-slate-900' : 'text-zinc-100'
            }`}
          >
            {t('modals.form.uphConfig.title')}
          </h3>
        </div>
        <div
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            isFoxconn
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : 'bg-zinc-900 text-[#76B900] border-[#76B900]/40'
          }`}
        >
          {t('modals.form.uphConfig.autoFormula')}
        </div>
      </div>

      {/* Hàng 1: 3 trường nhập số xếp theo hàng ngang */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5 mb-5">
        {/* Trường 1: Target UPH (p/h) */}
        <div>
          <label
            htmlFor="targetUphInput"
            className={`block text-xs font-bold mb-1.5 ${
              isFoxconn ? 'text-slate-700' : 'text-zinc-300'
            }`}
          >
            {t('modals.form.uphConfig.lblTargetUph')} <span className="text-rose-500 font-black">*</span>
          </label>
          <div className="relative">
            <input
              id="targetUphInput"
              type="number"
              min="1"
              step="1"
              placeholder={t('modals.form.uphConfig.placeholderUph')}
              value={formState.targetUph}
              onChange={handleUphChange}
              className={`w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border transition-all outline-none ${
                errors.targetUph
                  ? 'border-rose-500 bg-rose-50/40 text-rose-700'
                  : isFoxconn
                  ? 'border-slate-200 bg-slate-50 text-blue-700 hover:bg-slate-100/80'
                  : 'border-zinc-800 bg-zinc-900 text-[#76B900] placeholder:text-zinc-500 hover:bg-zinc-800/80'
              }`}
            />
            <span
              className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold pointer-events-none select-none ${
                isFoxconn ? 'text-slate-400' : 'text-zinc-500'
              }`}
            >
              {t('modals.form.uphConfig.unitUph')}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1 ${
              errors.targetUph
                ? 'text-rose-500 font-medium'
                : isFoxconn
                ? 'text-slate-500'
                : 'text-zinc-400'
            }`}
          >
            {errors.targetUph || t('modals.form.uphConfig.descUph')}
          </p>
        </div>

        {/* Trường 2: Target Cycle Time (sec) */}
        <div>
          <label
            htmlFor="targetCycleTimeInput"
            className={`block text-xs font-bold mb-1.5 ${
              isFoxconn ? 'text-slate-700' : 'text-zinc-300'
            }`}
          >
            {t('modals.form.uphConfig.lblTargetCycle')}
          </label>
          <div className="relative">
            <input
              id="targetCycleTimeInput"
              type="number"
              min="0.01"
              step="0.01"
              placeholder={t('modals.form.uphConfig.placeholderCycle')}
              value={formState.targetCycleTime}
              onChange={handleCycleTimeChange}
              className={`w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border transition-all outline-none ${
                errors.targetCycleTime
                  ? 'border-rose-500 bg-rose-50/40 text-rose-700'
                  : isFoxconn
                  ? 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100/80'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-100 hover:bg-zinc-850'
              }`}
            />
            <span
              className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold pointer-events-none select-none ${
                isFoxconn ? 'text-slate-400' : 'text-zinc-500'
              }`}
            >
              {t('modals.form.uphConfig.unitCycle')}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1 ${
              errors.targetCycleTime
                ? 'text-rose-500 font-medium'
                : isFoxconn
                ? 'text-slate-500'
                : 'text-zinc-400'
            }`}
          >
            {errors.targetCycleTime || t('modals.form.uphConfig.descCycle')}
          </p>
        </div>

        {/* Trường 3: Warning Tolerance (%) */}
        <div>
          <label
            htmlFor="warningToleranceInput"
            className={`block text-xs font-bold mb-1.5 ${
              isFoxconn ? 'text-slate-700' : 'text-zinc-300'
            }`}
          >
            {t('modals.form.uphConfig.lblWarningTolerance')}
          </label>
          <div className="relative">
            <input
              id="warningToleranceInput"
              type="number"
              min="0"
              max="100"
              step="0.5"
              placeholder={t('modals.form.uphConfig.placeholderTolerance')}
              value={formState.warningTolerance}
              onChange={handleToleranceChange}
              className={`w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border transition-all outline-none ${
                errors.warningTolerance
                  ? 'border-rose-500 bg-rose-50/40 text-rose-700'
                  : isFoxconn
                  ? 'border-slate-200 bg-slate-50 text-amber-700 hover:bg-slate-100/80'
                  : 'border-zinc-800 bg-zinc-900 text-amber-400 hover:bg-zinc-850'
              }`}
            />
            <span
              className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold pointer-events-none select-none ${
                isFoxconn ? 'text-slate-400' : 'text-zinc-500'
              }`}
            >
              {t('modals.form.uphConfig.unitPercent')}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1 ${
              errors.warningTolerance
                ? 'text-rose-500 font-medium'
                : isFoxconn
                ? 'text-slate-500'
                : 'text-zinc-400'
            }`}
          >
            {errors.warningTolerance || t('modals.form.uphConfig.descTolerance')}
          </p>
        </div>
      </div>

      {/* Hàng 2: Hàng điều khiển bên dưới 3 ô nhập */}
      <div className={`flex flex-wrap items-center justify-between gap-4 pt-4 border-t ${
        isFoxconn ? 'border-slate-200/80' : 'border-zinc-800'
      }`}>
        {/* Nút hình viên thuốc Enable UPH Monitoring nằm bên trái */}
        <button
          type="button"
          onClick={handleToggleMonitoring}
          aria-pressed={isEnabled}
          className={`rounded-full px-4 py-2 border select-none transition-all cursor-pointer flex items-center gap-2.5 text-xs font-bold ${
            isEnabled
              ? isFoxconn
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-xs hover:bg-emerald-100/80'
                : 'bg-zinc-900 text-[#76B900] border-[#76B900]/60 shadow-[0_0_12px_rgba(118,185,0,0.25)] hover:bg-zinc-850'
              : isFoxconn
              ? 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200/70'
              : 'bg-zinc-900/60 text-zinc-500 border-zinc-800 hover:bg-zinc-850'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full transition-all ${
              isEnabled
                ? 'bg-emerald-500 animate-pulse ring-2 ring-emerald-400/40'
                : isFoxconn ? 'bg-slate-400' : 'bg-zinc-600'
            }`}
          />
          <span className="font-semibold text-[11px] opacity-80">
            {isEnabled ? t('modals.form.uphConfig.statusEnabled') : t('modals.form.uphConfig.statusDisabled')}
          </span>
          <span>{t('modals.form.uphConfig.toggleMonitoring')}</span>
        </button>

        {/* Nút Save UPH Config ở bên phải */}
        <button
          type="button"
          onClick={handleSave}
          className={`rounded-xl px-5 py-2.5 text-xs font-bold shadow-md cursor-pointer flex items-center gap-2 transition-all active:scale-[0.98] ${
            isFoxconn
              ? 'bg-[#002766] text-white hover:bg-blue-900 shadow-blue-900/20'
              : 'bg-[#76B900] text-black hover:bg-[#86D400] font-black shadow-[#76B900]/20'
          }`}
        >
          <span>💾</span>
          <span>{t('modals.form.uphConfig.btnSave')}</span>
        </button>
      </div>
    </div>
  );
}
