import { useTranslation } from 'react-i18next';

const LABELS = {
  vi: {
    progress: 'Tiến trình',
    stepLabel: 'Step',
    totalSteps: 'Tổng số bước',
    serialNumber: 'Serial Number',
    carrierCode: 'Carrier Code',
    line: 'Dây chuyền (Line)',
    model: 'Dòng sản phẩm',
    status: 'Trạng thái',
    mode: 'Chế độ Mode',
  },
  en: {
    progress: 'Progress',
    stepLabel: 'Step',
    totalSteps: 'Total Steps',
    serialNumber: 'Serial Number',
    carrierCode: 'Carrier Code',
    line: 'Line',
    model: 'Product Family',
    status: 'Status',
    mode: 'Mode',
  },
  zh: {
    progress: '当前进度',
    stepLabel: 'Step',
    totalSteps: '总步数',
    serialNumber: '序列号 (SN)',
    carrierCode: '载具码 (Carrier)',
    line: '产线 (Line)',
    model: '产品系列',
    status: '状态',
    mode: '模式 (Mode)',
  },
};

function ProcedureResult({ isFoxconn, processResult }) {
  const { t, i18n } = useTranslation('autoline');
  const lang = (i18n.language || 'vi').slice(0, 2);
  const lbl = LABELS[lang] || LABELS.vi;

  const totalSteps = processResult?.steps?.length || processResult?.routeHistory?.length || 0;
  const currentStep = processResult?.routerStep || '-';

  return (
    <div
      className={`p-3.5 rounded-xl border space-y-3 text-xs transition-all ${
        isFoxconn ? 'bg-slate-50/80 border-slate-200' : 'bg-zinc-950/60 border-zinc-800'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-zinc-800/80">
        <span className={`font-bold ${isFoxconn ? 'text-slate-700' : 'text-zinc-200'}`}>
          {t('control.alabel.processResultTitle')}
        </span>
        <span className={`font-semibold text-[10px] ${isFoxconn ? 'text-slate-500' : 'text-zinc-400'}`}>
          {t('control.alabel.processUpdated', { time: processResult.lastUpdated })}
        </span>
      </div>

      {/* Khung trên cùng: Tiến trình (Step hiện tại / Tổng số bước) */}
      <div
        className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
          isFoxconn
            ? 'bg-blue-50/70 border-blue-200 text-blue-800'
            : 'bg-[#76B900]/10 border-[#76B900]/30 text-[#76B900]'
        }`}
      >
        <span className="font-bold text-xs">{lbl.progress}:</span>
        <span className="font-mono font-extrabold text-xs">
          {lbl.stepLabel} {currentStep} / {totalSteps > 0 ? totalSteps : '-'}
        </span>
      </div>

      {/* Khung bên dưới: Serial Number, Carrier Code, Line, Dòng sản phẩm, Trạng thái, Chế độ Mode */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px]">
        <div>
          <span className="text-slate-400 dark:text-zinc-500 block">{lbl.serialNumber}</span>
          <span className={`font-bold font-mono ${isFoxconn ? 'text-slate-800' : 'text-white'} truncate block`}>
            {processResult.identifier || '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 dark:text-zinc-500 block">{lbl.carrierCode}</span>
          <span className={`font-bold font-mono ${isFoxconn ? 'text-slate-800' : 'text-white'} truncate block`}>
            {processResult.carrierId || '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 dark:text-zinc-500 block">{lbl.line}</span>
          <span className={`font-semibold ${isFoxconn ? 'text-slate-800' : 'text-white'} truncate block`}>
            {processResult.lineName || '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 dark:text-zinc-500 block">{lbl.model}</span>
          <span className="font-semibold text-blue-600 dark:text-[#76B900] truncate block">
            {processResult.detectedModel || processResult.modelCode || '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 dark:text-zinc-500 block">{lbl.status}</span>
          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            {processResult.wipStatus || '-'}
          </span>
        </div>
        <div>
          <span className="text-slate-400 dark:text-zinc-500 block">{lbl.mode}</span>
          <span className={`font-bold uppercase ${isFoxconn ? 'text-slate-800' : 'text-white'}`}>
            {processResult.type || '-'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default ProcedureResult;
