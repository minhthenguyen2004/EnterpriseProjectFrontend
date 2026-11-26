import { useTranslation } from 'react-i18next';
import useTheme from '../../../../../hooks/useTheme';
import useMachineExcelImport from '../../hooks/useMachineExcelImport';

export default function MachineExcelImportModal({
  isOpen,
  onClose,
  onBulkImport
}) {
  const { t } = useTranslation('machine');
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  const {
    dragActive,
    fileName,
    previewData,
    isParsing,
    fileInputRef,
    handleDrag,
    handleDrop,
    handleFileChange,
    handleDownloadTemplate,
    handleLoadSample,
    handleProceedImport
  } = useMachineExcelImport({ onBulkImport, t });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-black/60 backdrop-blur-xs transition-opacity animate-fade-in">
      <div
        className={`w-full max-w-4xl rounded-3xl border shadow-2xl overflow-hidden my-8 transition-all ${
          isFoxconn
            ? 'bg-white border-slate-200 text-slate-800'
            : 'bg-zinc-900 border-zinc-800 text-white shadow-2xl backdrop-blur-xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-6 py-5 border-b flex items-center justify-between ${
          isFoxconn ? 'bg-slate-50 border-slate-200' : 'bg-zinc-950/70 border-zinc-800'
        }`}>
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-0.5">
              <span>{t('modals.import.tagCategory')}</span>
              <span>•</span>
              <span className={isFoxconn ? 'text-blue-700' : 'text-[#76B900]'}>
                {t('modals.import.tagMethod')}
              </span>
            </div>
            <h2 className="text-xl font-black tracking-tight">{t('modals.import.title')}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Action Row: Template & File Input */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              {t('modals.import.desc')}
            </p>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isFoxconn
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                  : 'bg-zinc-950 border-zinc-800 text-[#76B900] hover:bg-zinc-800'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>{t('modals.import.btnDownloadTemplate')}</span>
            </button>
          </div>

          {/* Drag & Drop Area */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all ${
              dragActive
                ? isFoxconn
                  ? 'border-blue-500 bg-blue-50/50'
                  : 'border-[#76B900] bg-[#76B900]/10'
                : isFoxconn
                  ? 'border-slate-300 hover:border-blue-400 bg-slate-50/50'
                  : 'border-zinc-700 hover:border-[#76B900]/60 bg-zinc-950/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="flex flex-col items-center justify-center gap-2">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isFoxconn ? 'bg-blue-100 text-blue-700' : 'bg-zinc-800 text-[#76B900]'
              }`}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>

              <div className="text-sm font-bold">
                {fileName ? (
                  <span className="text-emerald-500">{t('modals.import.fileSelected', { name: fileName })}</span>
                ) : (
                  <span>{t('modals.import.dragDropPrompt')}</span>
                )}
              </div>
              <p className="text-xs text-slate-400 dark:text-zinc-500">
                {t('modals.import.supportedFormats')}
              </p>
            </div>
          </div>

          {/* Quick Demo Button */}
          {previewData.length === 0 && (
            <div className="text-center">
              <button
                type="button"
                onClick={handleLoadSample}
                className={`text-xs font-bold underline cursor-pointer ${
                  isFoxconn ? 'text-blue-600' : 'text-[#76B900]'
                }`}
              >
                {t('modals.import.btnQuickDemo')}
              </button>
            </div>
          )}

          {/* Data Preview Table */}
          {previewData.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {t('modals.import.previewTitle', { count: previewData.length })}
                </span>
                <span className="text-[11px] text-emerald-500 font-bold">
                  {t('modals.import.allValid')}
                </span>
              </div>

              <div className={`overflow-x-auto rounded-xl border text-xs ${
                isFoxconn ? 'border-slate-200' : 'border-zinc-800'
              }`}>
                <table className="w-full text-left">
                  <thead className={`text-[10px] font-black uppercase ${
                    isFoxconn ? 'bg-slate-100 text-slate-700' : 'bg-zinc-950 text-zinc-300'
                  }`}>
                    <tr>
                      <th className="px-3 py-2">{t('modals.import.colCustomer')}</th>
                      <th className="px-3 py-2">{t('modals.import.colFactory')}</th>
                      <th className="px-3 py-2">{t('modals.import.colLine')}</th>
                      <th className="px-3 py-2">{t('modals.import.colMachine')}</th>
                      <th className="px-3 py-2">{t('modals.import.colIp')}</th>
                      <th className="px-3 py-2">{t('modals.import.colHost')}</th>
                      <th className="px-3 py-2">{t('modals.import.colTargetUph')}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isFoxconn ? 'divide-slate-200' : 'divide-zinc-800'}`}>
                    {previewData.map((row, idx) => (
                      <tr key={idx} className={isFoxconn ? 'hover:bg-slate-50' : 'hover:bg-zinc-800/40'}>
                        <td className="px-3 py-2 font-bold">{row.customer}</td>
                        <td className="px-3 py-2">{row.factory}</td>
                        <td className="px-3 py-2">{row.lineName}</td>
                        <td className="px-3 py-2 font-bold">{row.machineName}</td>
                        <td className="px-3 py-2 font-mono text-blue-600 dark:text-[#76B900]">{row.stationIp}</td>
                        <td className="px-3 py-2 font-mono text-slate-500">{row.hostName}</td>
                        <td className="px-3 py-2 font-mono">{row.targetUph}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isFoxconn
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
            }`}
          >
            {t('modals.import.btnClose')}
          </button>

          <button
            type="button"
            onClick={handleProceedImport}
            disabled={previewData.length === 0 || isParsing}
            className={`px-5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-md disabled:opacity-40 ${
              isFoxconn
                ? 'bg-[#002766] hover:bg-blue-900 text-white shadow-blue-900/20'
                : 'bg-[#76B900] hover:bg-[#86d400] text-black shadow-[#76B900]/25'
            }`}
          >
            {t('modals.import.btnProceed', { count: previewData.length })}
          </button>
        </div>
      </div>
    </div>
  );
}
