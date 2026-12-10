import useTheme from '../../../../../../hooks/useTheme';

export default function VibrationDataTab({ vibrationData = [] }) {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  return (
    <div
      className="overflow-y-auto max-h-56 sm:max-h-68 lg:max-h-76 xl:max-h-84 rounded-xl border border-slate-200/70 dark:border-zinc-800"
      style={{ scrollbarWidth: 'thin' }}
    >
      <table className="w-full text-xs text-left border-collapse">
        <thead
          className={`sticky top-0 z-10 text-[10px] font-black uppercase tracking-wider ${
            isFoxconn ? 'bg-slate-100 text-slate-600' : 'bg-zinc-950 text-zinc-400'
          }`}
        >
          <tr>
            <th className="py-2.5 px-2.5 text-center w-10">#</th>
            <th className="py-2.5 px-2.5">Step</th>
            <th className="py-2.5 px-2.5">Controller</th>
            <th className="py-2.5 px-2.5">Position</th>
            <th className="py-2.5 px-2.5">Action</th>
            <th className="py-2.5 px-2.5 text-right">Voltage</th>
            <th className="py-2.5 px-2.5 text-right">Pressure</th>
            <th className="py-2.5 px-2.5 text-right">Time</th>
            <th className="py-2.5 px-2.5 text-center">Result</th>
            <th className="py-2.5 px-2.5 text-center">Error</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-[11px]">
          {vibrationData.length === 0 ? (
            <tr>
              <td colSpan="10" className="py-8 text-center text-slate-400 dark:text-zinc-500 font-sans">
                Chưa có dữ liệu Vibration cho trạm / SN này.
              </td>
            </tr>
          ) : (
            vibrationData.map((item, idx) => {
              const isFail = item.result === 'FAIL' || item.result === 'NG';
              return (
                <tr
                  key={item.id ?? `${item.position}-${idx}`}
                  className={`transition-colors ${
                    isFoxconn
                      ? 'hover:bg-blue-50/40 text-slate-700'
                      : 'hover:bg-zinc-800/40 text-zinc-200'
                  }`}
                >
                  <td className="py-2 px-2.5 text-center font-bold text-slate-400">{idx + 1}</td>
                  <td className="py-2 px-2.5 font-medium">{item.step || '-'}</td>
                  <td className="py-2 px-2.5 font-medium">{item.controller || '-'}</td>
                  <td className="py-2 px-2.5 font-bold">{item.position || '-'}</td>
                  <td className="py-2 px-2.5">{item.action || '-'}</td>
                  <td className="py-2 px-2.5 text-right font-mono">{item.voltage || '-'}</td>
                  <td className="py-2 px-2.5 text-right font-mono">{item.pressure || '-'}</td>
                  <td className="py-2 px-2.5 text-right font-mono">
                    {item.time || '-'} {item.unit ? item.unit : ''}
                  </td>
                  <td className="py-2 px-2.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-black inline-block ${
                        isFail
                          ? 'bg-rose-500/20 text-rose-500 border border-rose-500/30'
                          : 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                      }`}
                    >
                      {item.result || 'PASS'}
                    </span>
                  </td>
                  <td className="py-2 px-2.5 text-center font-mono text-rose-500">
                    {item.errorCode || '-'}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

