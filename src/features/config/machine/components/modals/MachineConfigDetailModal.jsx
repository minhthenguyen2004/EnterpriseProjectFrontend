import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';

export default function MachineConfigDetailModal({
  isOpen,
  machine,
  onClose,
  onSwitchToEdit
}) {
  const { t, i18n } = useTranslation('machine');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  if (!isOpen || !machine) return null;

  const locale = i18n.language === 'zh' ? 'zh-CN' : i18n.language === 'en' ? 'en-US' : 'vi-VN';
  const formatDate = (isoStr) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return String(isoStr);
      return d.toLocaleString(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return String(isoStr);
    }
  };

  const labelClass = `block text-[11px] font-medium mb-0.5 ${
    isFoxconn ? 'text-slate-500' : 'text-zinc-400'
  }`;
  const valueBoldClass = `font-bold ${
    isFoxconn ? 'text-slate-900' : 'text-zinc-100'
  }`;
  const valueNormalClass = `font-medium ${
    isFoxconn ? 'text-slate-800' : 'text-zinc-200'
  }`;
  const sectionTitleClass = `text-xs font-black uppercase tracking-wider ${
    isFoxconn ? 'text-slate-600' : 'text-zinc-300'
  }`;
  const cardClass = `p-4 rounded-2xl border ${
    isFoxconn ? 'bg-slate-50/80 border-slate-200' : 'bg-zinc-950/60 border-zinc-800'
  }`;

  const operationalFlags = [
    { key: 'isAutoLine', label: 'Auto Line', value: Boolean(machine.isAutoLine) },
    { key: 'isSfcPreCheck', label: 'SFC PreCheck', value: Boolean(machine.isSfcPreCheck) },
    { key: 'isSfcStation', label: 'SFC Station', value: Boolean(machine.isSfcStation) },
    { key: 'sendSfcOnPassOnly', label: 'SFC Pass Only', value: Boolean(machine.sendSfcOnPassOnly) },
    { key: 'allowFailPassThrough', label: 'Fail Pass-Through', value: Boolean(machine.allowFailPassThrough) }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-black/60 backdrop-blur-xs transition-opacity animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-3xl rounded-3xl border shadow-2xl overflow-hidden my-8 transition-all ${
          isFoxconn
            ? 'bg-white border-slate-200 text-slate-900 shadow-slate-300'
            : 'bg-zinc-900 border-zinc-800 text-zinc-100 shadow-2xl backdrop-blur-xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className={`px-6 py-5 border-b flex items-center justify-between ${
            isFoxconn
              ? 'bg-slate-50 border-slate-200'
              : 'bg-zinc-950/70 border-zinc-800'
          }`}
        >
          <div className="min-w-0 pr-4">
            <div
              className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider mb-0.5 ${
                isFoxconn ? 'text-slate-500' : 'text-zinc-400'
              }`}
            >
              <span>{t('modals.detail.category')}</span>
              <span>•</span>
              <span className={isFoxconn ? 'text-blue-700' : 'text-[#76B900]'}>
                {t('modals.detail.tagId', { id: machine.id })}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className={`text-xl font-black tracking-tight ${isFoxconn ? 'text-slate-900' : 'text-white'}`}>
                {machine.machineName || 'N/A'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
              isFoxconn
                ? 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body: Cards */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Card 1: Identification & Network Connectivity */}
          <div className={cardClass}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-2 h-2 rounded-full ${isFoxconn ? 'bg-blue-600' : 'bg-[#76B900]'}`} />
              <h4 className={sectionTitleClass}>
                {t('modals.detail.sec1Title')}
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className={labelClass}>{t('modals.detail.machineName')}</span>
                <span className={valueBoldClass}>{machine.machineName || 'N/A'}</span>
              </div>
              <div>
                <span className={labelClass}>{t('modals.detail.stationIp')}</span>
                <span className={`font-mono font-black ${isFoxconn ? 'text-blue-700' : 'text-[#76B900]'}`}>
                  {machine.stationIp || 'N/A'}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className={labelClass}>{t('modals.detail.hostName')}</span>
                <span
                  className={`font-mono truncate block ${valueNormalClass}`}
                  title={machine.hostName}
                >
                  {machine.hostName || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Physical Location & Line Assignment */}
          <div className={cardClass}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-2 h-2 rounded-full ${isFoxconn ? 'bg-blue-600' : 'bg-[#76B900]'}`} />
              <h4 className={sectionTitleClass}>
                {t('modals.detail.sec2Title')}
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className={labelClass}>{t('modals.detail.customer')}</span>
                <span className={valueBoldClass}>{machine.customer || 'N/A'}</span>
              </div>
              <div>
                <span className={labelClass}>{t('modals.detail.factory')}</span>
                <span className={valueNormalClass}>{machine.factory || 'N/A'}</span>
              </div>
              <div>
                <span className={labelClass}>{t('modals.detail.floor')}</span>
                <span className={valueBoldClass}>{machine.floor || 'N/A'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className={labelClass}>{t('modals.detail.lineName')}</span>
                <span className={valueBoldClass}>{machine.lineName || 'N/A'}</span>
              </div>
              <div>
                <span className={labelClass}>{t('modals.detail.groupName')}</span>
                <span className={valueNormalClass}>{machine.groupName || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Buttons */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-t ${
            isFoxconn ? 'border-slate-200 bg-slate-50/50' : 'border-zinc-800 bg-zinc-950/40'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isFoxconn
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700'
            }`}
          >
            {t('modals.detail.btnClose')}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchToEdit(machine);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-md flex items-center gap-2 ${
              isFoxconn
                ? 'bg-[#002766] hover:bg-blue-900 text-white shadow-blue-900/20'
                : 'bg-[#76B900] hover:bg-[#86d400] text-black shadow-[#76B900]/25'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <span>{t('modals.detail.btnSwitchEdit')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
