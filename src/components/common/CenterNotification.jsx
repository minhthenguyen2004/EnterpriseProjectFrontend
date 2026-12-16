import { useEffect, useState } from 'react';
import useTheme from '../../hooks/useTheme';

const listeners = new Set();

/**
 * Gọi thông báo giữa màn hình từ bất kỳ đâu (API interceptor, Redux action, component...).
 * @param {{ type?: 'success'|'fail'|'error'|'warning'|'info', title?: string, message: string, autoCloseMs?: number }} options
 */
export function showCenterNotify(options) {
  const payload = typeof options === 'string' ? { message: options, type: 'info' } : options;
  listeners.forEach((fn) => fn({ ...payload, open: true, _ts: Date.now() }));
}

export default function CenterNotification({
  open = false,
  type = 'info',
  title,
  message,
  onClose,
  autoCloseMs = 2800,
}) {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    const raf = requestAnimationFrame(() => setEntered(true));
    if (!autoCloseMs) return () => cancelAnimationFrame(raf);
    const timer = setTimeout(() => {
      onClose?.();
    }, autoCloseMs);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [open, autoCloseMs, onClose]);

  if (!open || !message) return null;

  const isSuccess = type === 'success';
  const isFail = type === 'fail' || type === 'error';

  const defaultTitle = isSuccess
    ? 'Thành công'
    : isFail
      ? 'Thất bại'
      : type === 'warning'
        ? 'Cảnh báo'
        : 'Thông báo';

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 transition-opacity duration-300 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative overflow-hidden w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl space-y-4 transform transition-all duration-300 ease-out ${
          entered ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-3'
        } ${
          isFoxconn
            ? 'bg-white text-slate-800 border-slate-200'
            : 'bg-zinc-950 text-zinc-100 border-zinc-800'
        }`}
      >
        <div className="flex justify-center">
          {isSuccess ? (
            <div className="relative w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center animate-bounce">
              <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
              <svg className="relative w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          ) : isFail ? (
            <div className="relative w-14 h-14 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center animate-pulse">
              <span className="absolute inset-0 rounded-full bg-rose-500/20 animate-ping" />
              <svg className="relative w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          ) : (
            <div className="relative w-14 h-14 rounded-full bg-blue-500/15 text-blue-500 flex items-center justify-center animate-pulse">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-bold">{title || defaultTitle}</h3>
          <p className={`text-sm ${isFoxconn ? 'text-slate-600' : 'text-zinc-400'}`}>{message}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            isSuccess
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : isFail
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : isFoxconn
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-[#76B900] hover:bg-[#68a300] text-black'
          }`}
        >
          Đóng
        </button>
      </div>
    </div>
  );
}

export function CenterNotificationHost() {
  const [state, setState] = useState({ open: false, type: 'info', title: '', message: '' });

  useEffect(() => {
    listeners.add(setState);
    return () => listeners.delete(setState);
  }, []);

  return (
    <CenterNotification
      open={state.open}
      type={state.type}
      title={state.title}
      message={state.message}
      autoCloseMs={state.autoCloseMs}
      onClose={() => setState((prev) => ({ ...prev, open: false }))}
    />
  );
}

