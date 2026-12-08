import { useTranslation } from 'react-i18next';
import { MACHINE_FLAGS_CONFIG } from '../../constants/formModalConstants';

export default function MachineFlagsList({
  formData = {},
  onChange,
  isFoxconn
}) {
  const { t } = useTranslation('machine');

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-black uppercase tracking-wider ${
            isFoxconn ? 'text-slate-700' : 'text-zinc-300'
          }`}
        >
          {t('modals.form.flags.title')}
        </span>
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
            isFoxconn
              ? 'bg-slate-100 text-slate-600 border-slate-200'
              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
          }`}
        >
          {t('modals.form.flags.badge')}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {MACHINE_FLAGS_CONFIG.map((flag) => {
          const isChecked = Boolean(formData[flag.key]);
          const isDisabled = flag.key !== 'isAutoLine' && !formData.isAutoLine;
          const flagLabel = flag.labelKey ? t(flag.labelKey) : flag.label;
          const flagDesc = flag.descKey ? t(flag.descKey) : flag.description;

          return (
            <label
              key={flag.key}
              className={`flex items-start gap-3.5 p-3 rounded-xl border transition-all select-none ${
                isDisabled
                  ? isFoxconn
                    ? 'bg-slate-50/60 border-slate-200 opacity-55 cursor-not-allowed'
                    : 'bg-zinc-900/30 border-zinc-800/70 opacity-50 cursor-not-allowed'
                  : isChecked
                  ? isFoxconn
                    ? 'bg-blue-50/70 border-blue-300 shadow-xs cursor-pointer'
                    : 'bg-zinc-800/80 border-[#76B900]/50 shadow-[0_0_12px_rgba(118,185,0,0.15)] cursor-pointer'
                  : isFoxconn
                  ? 'bg-white border-slate-200 hover:bg-slate-50/80 cursor-pointer'
                  : 'bg-zinc-900/60 border-zinc-800 hover:bg-zinc-800/40 cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                disabled={isDisabled}
                onChange={(e) => !isDisabled && onChange && onChange(flag.key, e.target.checked)}
                className={`mt-0.5 w-4 h-4 rounded transition-colors ${
                  isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                } ${
                  isFoxconn
                    ? 'accent-blue-600 border-slate-300 text-blue-600'
                    : 'accent-[#76B900] border-zinc-700 text-[#76B900]'
                }`}
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-black tracking-tight ${
                      isChecked
                        ? isFoxconn ? 'text-[#002766]' : 'text-[#76B900]'
                        : isFoxconn ? 'text-slate-800' : 'text-zinc-200'
                    }`}
                  >
                    {flagLabel}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.2 rounded ${
                      isChecked
                        ? isFoxconn
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#76B900] text-black font-black'
                        : isFoxconn
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {isChecked ? t('modals.form.flags.enabled') : t('modals.form.flags.disabled')}
                  </span>
                </div>
                <p
                  className={`text-[11px] mt-0.5 leading-relaxed ${
                    isFoxconn ? 'text-slate-600' : 'text-zinc-400'
                  }`}
                >
                  {flagDesc}
                </p>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
