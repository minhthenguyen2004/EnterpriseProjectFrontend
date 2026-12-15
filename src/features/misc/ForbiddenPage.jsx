import { Link, useNavigate } from 'react-router-dom';
import useTheme from '../../hooks/useTheme';

export default function ForbiddenPage() {
  const navigate = useNavigate();
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';

  return (
    <div
      className={`relative min-h-[calc(100vh-64px)] w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden transition-colors duration-500 select-none ${
        isFoxconn
          ? 'bg-linear-to-b from-slate-950 via-slate-900 to-blue-950/80 text-slate-100'
          : 'bg-linear-to-b from-zinc-950 via-black to-zinc-900 text-zinc-100'
      }`}
    >
      <div
        className="absolute inset-0 opacity-[0.12] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, ${
            isFoxconn ? '#3b82f6' : '#76B900'
          } 1px, transparent 1px), linear-gradient(to bottom, ${
            isFoxconn ? '#3b82f6' : '#76B900'
          } 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div
        className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 sm:w-135 h-96 sm:h-135 rounded-full blur-[140px] pointer-events-none opacity-40 transition-colors duration-700 ${
          isFoxconn ? 'bg-rose-600/40' : 'bg-amber-500/25'
        }`}
      />

      <div className="relative z-10 w-full max-w-2xl mx-auto text-center px-4 py-8 sm:py-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 backdrop-blur-md mb-6 shadow-lg">
          <span className="w-2 h-2 rounded-full animate-ping bg-rose-400" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-rose-300">
            STATUS: 403_ACCESS_DENIED
          </span>
        </div>

        <div className="relative flex items-center justify-center mb-4">
          <h1
            className={`text-8xl sm:text-[140px] lg:text-[160px] font-black tracking-tighter leading-none bg-clip-text text-transparent drop-shadow-2xl ${
              isFoxconn
                ? 'bg-linear-to-r from-rose-400 via-amber-300 to-blue-400'
                : 'bg-linear-to-r from-rose-400 via-amber-300 to-[#76B900]'
            }`}
          >
            403
          </h1>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 sm:w-36 sm:h-36 rounded-full border border-dashed opacity-30 animate-spin pointer-events-none border-white" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-3">
          KHÔNG CÓ QUYỀN TRUY CẬP
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed mb-8">
          Tài khoản của bạn chưa được cấp quyền truy cập vào khu vực này. Vui lòng liên hệ quản trị viên để được phân quyền.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-white/15 bg-white/5 hover:bg-white/10 text-white transition-colors cursor-pointer"
          >
            Quay lại
          </button>
          <Link
            to="/"
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isFoxconn
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-[#76B900] hover:bg-[#68a300] text-black'
            }`}
          >
            Về trang giới thiệu
          </Link>
        </div>
      </div>
    </div>
  );
}
