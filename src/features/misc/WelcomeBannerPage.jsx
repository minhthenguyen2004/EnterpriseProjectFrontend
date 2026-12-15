import { useSelector } from 'react-redux';
import useTheme from '../../hooks/useTheme';

export default function WelcomeBannerPage() {
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const auth = useSelector((state) => state.auth || {});
  const roleLabel = (auth.roles?.[0] || 'USER').replace(/^ROLE_/, '').replaceAll('_', ' ');

  return (
    <div
      className={`relative min-h-[calc(100vh-80px)] w-full flex items-center justify-center p-6 overflow-hidden ${
        isFoxconn
          ? 'bg-linear-to-br from-slate-950 via-slate-900 to-blue-950 text-slate-100'
          : 'bg-linear-to-br from-zinc-950 via-black to-zinc-900 text-zinc-100'
      }`}
    >
      <div
        className="absolute inset-0 opacity-[0.10] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, ${
            isFoxconn ? '#3b82f6' : '#76B900'
          } 1px, transparent 1px), linear-gradient(to bottom, ${
            isFoxconn ? '#3b82f6' : '#76B900'
          } 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 max-w-4xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-mono tracking-wider uppercase">
          <span className={`w-2 h-2 rounded-full ${isFoxconn ? 'bg-blue-400' : 'bg-[#76B900]'}`} />
          <span>Smart Factory &amp; Automation Line Platform</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
          Chào mừng trở lại,{' '}
          <span className={isFoxconn ? 'text-blue-400' : 'text-[#76B900]'}>
            {auth.username || auth.cardId || 'User'}
          </span>
        </h1>

        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Hệ thống giám sát, điều khiển dây chuyền tự động hóa và quản trị thiết bị sản xuất tập trung.
          Vui lòng chọn chức năng được cấp quyền từ thanh menu bên trái để bắt đầu làm việc.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-left">
          <div className="p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
            <div className="text-xs text-slate-400 uppercase font-semibold">Tài khoản</div>
            <div className="text-lg font-bold mt-1">{auth.cardId || auth.username || '-'}</div>
          </div>
          <div className="p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
            <div className="text-xs text-slate-400 uppercase font-semibold">Vai trò hiện tại</div>
            <div className={`text-lg font-bold mt-1 ${isFoxconn ? 'text-blue-400' : 'text-[#76B900]'}`}>
              {roleLabel}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
            <div className="text-xs text-slate-400 uppercase font-semibold">Trạng thái hệ thống</div>
            <div className="text-lg font-bold mt-1 text-emerald-400">Online • Ready</div>
          </div>
        </div>
      </div>
    </div>
  );
}

