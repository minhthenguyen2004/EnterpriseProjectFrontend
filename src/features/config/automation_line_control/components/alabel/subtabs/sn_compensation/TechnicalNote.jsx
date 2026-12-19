import { useTranslation } from 'react-i18next';

export default function TechnicalNote({ isFoxconn }) {
  const { i18n } = useTranslation('autoline');
  const lang = (i18n.language || 'vi').slice(0, 2);

  const noteText =
    lang === 'en'
      ? 'Compensate SNDetails data from Step 1 to TargetStep via Stored Procedure [AutoLine].[Shared_ManualInsertSn].'
      : lang === 'zh'
        ? '通过存储过程 [AutoLine].[Shared_ManualInsertSn] 补录从 Step 1 到 TargetStep 的 SNDetails 数据。'
        : 'Nạp bù dữ liệu SNDetails từ Step 1 đến TargetStep qua Stored Procedure [AutoLine].[Shared_ManualInsertSn].';

  return (
    <div
      className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
        isFoxconn
          ? 'bg-amber-50/80 border-amber-300 text-amber-900 shadow-xs'
          : 'bg-amber-950/30 border-amber-800/60 text-amber-300'
      }`}
    >
      <span className="text-base shrink-0 mt-0.5 select-none">⚠️</span>
      <p className="font-semibold text-[11px] sm:text-xs leading-relaxed">
        {noteText}
      </p>
    </div>
  );
}