import { useTranslation } from 'react-i18next';
import { FORM_TABS } from '../constants/formModalConstants';

export default function MachineFormTopTabs({
  activeTab,
  onTabChange,
  isAutoLine = false,
  hasScrewKey = false,
  hasPressfitKey = false,
  tabCounts = {},
  isFoxconn
}) {
  const { t } = useTranslation('machine');

  const visibleTabs = FORM_TABS.filter((tab) => {
    if (tab.id === 'screw-config' && !hasScrewKey) return false;
    if (tab.id === 'pressfit-config' && !hasPressfitKey) return false;
    return true;
  });

  return (
    <div className={`border-b ${isFoxconn ? 'border-slate-200' : 'border-zinc-800'} pb-2 shrink-0`}>
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isLocked = !isAutoLine && tab.id !== 'machine-config';
          const count = tabCounts[tab.id] ?? 0;

          return (
            <button
              key={tab.id}
              type="button"
              disabled={isLocked}
              onClick={() => !isLocked && onTabChange(tab.id)}
              title={
                isLocked
                  ? 'Vui lòng bật Is Auto Line trong tab Machine Config trước khi cấu hình mục này'
                  : undefined
              }
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                isLocked
                  ? isFoxconn
                    ? 'text-slate-400 bg-slate-100/60 border border-transparent opacity-55 cursor-not-allowed'
                    : 'text-zinc-600 bg-zinc-900/50 border border-transparent opacity-50 cursor-not-allowed'
                  : isActive
                  ? isFoxconn
                    ? 'bg-blue-50 text-[#002766] border border-blue-200 shadow-xs cursor-pointer'
                    : 'bg-zinc-800 text-[#76B900] border border-[#76B900]/40 shadow-[0_0_12px_rgba(118,185,0,0.2)] cursor-pointer'
                  : isFoxconn
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent cursor-pointer'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 border border-transparent cursor-pointer'
              }`}
            >
              <span className="text-sm">{isLocked ? '🔒' : tab.icon}</span>
              <span>{tab.labelKey ? t(tab.labelKey) : tab.label}</span>
              <span
                className={`text-[10px] font-mono font-black px-1.5 py-0.2 rounded-full min-w-5 text-center ${
                  isLocked
                    ? isFoxconn
                      ? 'bg-slate-200 text-slate-500 border border-slate-300'
                      : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                    : isActive
                    ? isFoxconn
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#76B900] text-black font-black'
                    : isFoxconn
                    ? 'bg-slate-100 text-slate-700 border border-slate-200'
                    : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
