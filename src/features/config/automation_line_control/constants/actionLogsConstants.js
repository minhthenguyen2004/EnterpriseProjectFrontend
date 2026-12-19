/**
 * actionLogsConstants.js
 * Danh mục hằng số & Mock Data cho Tab 4: Action Logs & State Restore
 * Hệ thống tự động hóa nhà máy Foxconn / NVIDIA
 */

export const ACTION_TYPES = [
  { id: 'ALL', name: 'Tất Cả Hành Động' },
  { id: 'undo', name: 'Hoàn tác (Undo Router)' },
  { id: 'reset', name: 'Reset Chu Kỳ' },
  { id: 'transfer', name: 'Chuyển Máy (Transfer)' },
  { id: 'rework', name: 'Rework (Làm Lại)' },
  { id: 'clear_undo_rework', name: 'Giải Undo / Rework' },
  { id: 'change_keypart', name: 'Sửa Keypart' },
  { id: 'manual_insert_sn', name: 'Bù Dữ Liệu Thủ Công' },
  { id: 'restore', name: 'Phục Hồi Trạng Thái (Restore)' },
];

export const SUBSYSTEMS = [
  { id: 'ALL', name: 'Tất Cả Phân Hệ' },
  { id: 'alabel', name: 'ALabel Helpers' },
  { id: 'machine', name: 'Machine Config' },
  { id: 'general', name: 'General' },
];

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export const ACTION_BADGE_CONFIG = {
  undo: {
    label: 'UNDO',
    color: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
  },
  reset: {
    label: 'RESET',
    color: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  },
  transfer: {
    label: 'TRANSFER',
    color: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
  },
  rework: {
    label: 'REWORK',
    color: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
  clear_undo_rework: {
    label: 'GIẢI UNDO',
    color: 'bg-yellow-500/10 text-yellow-800 dark:text-yellow-300 border-yellow-500/25',
  },
  change_keypart: {
    label: 'KEYPART',
    color: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25',
  },
  manual_insert_sn: {
    label: 'BÙ DỮ LIỆU',
    color: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25',
  },
  restore: {
    label: 'RESTORE',
    color: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  },
};

export const STATUS_BADGE_CONFIG = {
  SUCCESS: {
    label: 'SUCCESS',
    color: 'bg-emerald-500/10 text-emerald-700 dark:text-[#76B900] border-emerald-500/30',
  },
  FAILED: {
    label: 'FAILED',
    color: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
  },
  WARNING: {
    label: 'WARNING',
    color: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
  },
  RESTORED: {
    label: 'RESTORED',
    color: 'bg-slate-500/10 text-slate-600 dark:text-zinc-400 line-through border-slate-500/30',
  },
};
