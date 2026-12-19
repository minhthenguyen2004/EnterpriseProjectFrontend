import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function SnDetailsTable({
  isFoxconn,
  detailsList = [],
  isExecuting,
}) {
  const { t, i18n } = useTranslation('autoline');
  const lang = (i18n.language || 'vi').slice(0, 2);
  const cols = {
    vi: ['ID', 'Thời gian', 'Dòng sản phẩm', 'Loại sản phẩm', 'Chuyền', 'Step', 'Trạm', 'Serial Number', 'Carrier Code', 'Sản lượng (P:G:F)', 'Trạng thái', 'Mã nhân viên', 'IP / Máy'],
    en: ['ID', 'Time', 'Product Family', 'Product Type', 'Line', 'Step', 'Station', 'Serial Number', 'Carrier Code', 'Yield (P:G:F)', 'Status', 'Operator ID', 'IP / Machine'],
    zh: ['ID', '时间', '产品系列', '产品类型', '产线', 'Step', '工位', '序列号', '载具码', '产量 (P:G:F)', '状态', '员工号', 'IP / 机台'],
  }[lang] || ['ID', 'Thời gian', 'Dòng sản phẩm', 'Loại sản phẩm', 'Chuyền', 'Step', 'Trạm', 'Serial Number', 'Carrier Code', 'Sản lượng (P:G:F)', 'Trạng thái', 'Mã nhân viên', 'IP / Máy'];
  const [filterTerm, setFilterTerm] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);

  const handleCopy = (key, val) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const filtered = detailsList.filter((d) => {
    const q = filterTerm.toLowerCase();
    return (
      (d.serialNumber || '').toLowerCase().includes(q) ||
      (d.carrierCode || '').toLowerCase().includes(q) ||
      (d.key || '').toLowerCase().includes(q) ||
      (d.value || '').toLowerCase().includes(q) ||
      (d.station || '').toLowerCase().includes(q) ||
      (d.status || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-2.5 pt-2">
      {/* Thanh công cụ lọc & bộ đếm */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-50">
          <input
            type="text"
            value={filterTerm}
            onChange={(e) => setFilterTerm(e.target.value)}
            placeholder={t('control.alabel.logs.searchPlaceholder')}
            className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
              isFoxconn
                ? 'bg-slate-50 border-slate-300 text-slate-800'
                : 'bg-zinc-950/60 border-zinc-700 text-zinc-100'
            }`}
          />
          <svg
            className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400 dark:text-zinc-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
          {t('control.alabel.logs.eventsCount', { filtered: filtered.length, total: detailsList.length })}
        </span>
      </div>

      {/* Bảng dữ liệu đa cột */}
      <div
        className={`overflow-x-auto rounded-xl border max-h-64 ${
          isFoxconn ? 'border-slate-200 bg-white' : 'border-zinc-800 bg-zinc-950/50'
        }`}
      >
        <table className="w-full text-left text-[11px] border-collapse">
          <thead>
            <tr
              className={`border-b font-bold uppercase tracking-wider sticky top-0 z-10 ${
                isFoxconn
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
              }`}
            >
              {cols.map((col) => (
                <th key={col} className="py-2.5 px-3 whitespace-nowrap">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 font-mono">
            {isExecuting ? (
              <tr>
                <td colSpan={13} className="py-8 text-center text-slate-400 dark:text-zinc-500 font-sans text-xs">
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 animate-spin text-blue-600 dark:text-[#76B900]" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span>{t('control.alabel.forms.btnExecutingSearch')}</span>
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={13} className="py-6 text-center text-slate-400 dark:text-zinc-500 font-sans text-xs">
                  {t('control.alabel.forms.noSnDetails')}
                </td>
              </tr>
            ) : (
              filtered.map((item, index) => (
                <tr
                  key={item.id || index}
                  className={`transition-colors ${
                    isFoxconn ? 'hover:bg-slate-50' : 'hover:bg-zinc-800/40'
                  }`}
                >
                  <td className="py-2 px-3 text-slate-400 font-sans">{item.id || index + 1}</td>
                  <td className="py-2 px-3 whitespace-nowrap text-[11px]">{item.updatedAt || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.productName || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.productType || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.lineName || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.step ?? '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap font-semibold text-blue-600 dark:text-[#76B900]">
                    {item.station || '-'}
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.serialNumber || item.value || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.carrierCode || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.yieldDisplay || '0:0:0'}</td>
                  <td className="py-2 px-3 whitespace-nowrap text-center">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        item.status === 'PASS' || item.status === 'ACTIVE'
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : item.status === 'FAIL'
                          ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      }`}
                    >
                      {item.status || '-'}
                    </span>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.empNo || '-'}</td>
                  <td className="py-2 px-3 whitespace-nowrap">{item.ipAddress || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
