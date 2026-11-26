import { useTranslation } from 'react-i18next';
import NewScrewPositionConfigCard from './NewScrewPositionConfigCard';
import ScrewPositionsTable from './ScrewPositionsTable';
import ScrewValidationExplanation from './ScrewValidationExplanation';
import useScrewConfigTab from './useScrewConfigTab';

/**
 * Tab 5: Screw Config (Cấu hình Tiêu chuẩn & Dung sai Vị trí Vít)
 */
export default function MachineScrewConfigTab({
  formData = {},
  onChange,
  isFoxconn = false
}) {
  const { t } = useTranslation('machine');
  const {
    screwConfigs,
    screwForm,
    editingId,
    formErrors,
    feedbackToast,
    dismissToast,
    handleFieldChange,
    handleParamChange,
    handleCancel,
    handleSave,
    handleEdit,
    handleDelete,
    handleToggleActive
  } = useScrewConfigTab({ formData, onChange, t });

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar my-2 space-y-3 pr-1 pb-10">
      {/* Toast thông báo phản hồi thao tác */}
      {feedbackToast && (
        <div
          role="status"
          aria-live="polite"
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 shadow-lg transition-all ${
            feedbackToast.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
              : feedbackToast.type === 'info'
              ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/80 dark:border-amber-800 dark:text-amber-200'
              : isFoxconn
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-zinc-900 border-[#76B900] text-[#76B900]'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>{feedbackToast.type === 'error' ? '⚠️' : '✓'}</span>
            <span>{feedbackToast.message}</span>
          </span>
          <button
            type="button"
            onClick={dismissToast}
            className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Khung 1: New Screw Position Config Workspace */}
      <NewScrewPositionConfigCard
        screwForm={screwForm}
        formErrors={formErrors}
        editingId={editingId}
        isFoxconn={isFoxconn}
        onFieldChange={handleFieldChange}
        onParamChange={handleParamChange}
        onCancel={handleCancel}
        onSave={handleSave}
      />

      {/* Khung 2: Bảng danh sách cấu hình vị trí ốc */}
      <ScrewPositionsTable
        screwConfigs={screwConfigs}
        editingId={editingId}
        isFoxconn={isFoxconn}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleActive={handleToggleActive}
      />

      {/* Khung 3: Khung giải nghĩa trực quan quy chuẩn thẩm định */}
      <ScrewValidationExplanation isFoxconn={isFoxconn} />
    </div>
  );
}
