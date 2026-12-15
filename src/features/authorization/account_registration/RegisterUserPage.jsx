import { useTranslation } from 'react-i18next';
import useTheme from '../../../hooks/useTheme';
import PageHeaderBar from '../../../components/common/PageHeaderBar';
import { GENERAL_ROLES, REGISTER_USER_LABELS } from '../constants/authorizationLabels';
import { useRegisterUser } from './hooks/useRegisterUser';

export default function RegisterUserPage() {
  const { i18n } = useTranslation();
  const { brand } = useTheme();
  const isFoxconn = brand === 'foxconn';
  const lang = (i18n.language || 'vi').slice(0, 2);
  const text = REGISTER_USER_LABELS[lang] || REGISTER_USER_LABELS.vi;

  const { form, setForm, submitting, feedback, resetForm, handleSubmit } = useRegisterUser(text);

  const inputClass = `w-full px-3 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
    isFoxconn
      ? 'border-slate-300 bg-slate-50 text-slate-900'
      : 'border-zinc-700 bg-zinc-900 text-zinc-100'
  }`;

  return (
    <div className="p-6 space-y-4">
      <PageHeaderBar title={text.title} subtitle={text.subtitle} />

      <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center">
        <div
          className={`w-full max-w-2xl border rounded-xl p-6 shadow-sm ${
            isFoxconn
              ? 'bg-white text-slate-800 border-slate-200'
              : 'bg-zinc-950 text-zinc-100 border-zinc-800'
          }`}
        >
          {feedback && (
            <div
              className={`mb-4 text-sm px-3 py-2 rounded border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{text.cardId} *</label>
                <input
                  required
                  value={form.cardId}
                  onChange={(e) => setForm({ ...form, cardId: e.target.value })}
                  className={inputClass}
                  placeholder="VD: CARD010"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{text.username} *</label>
                <input
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className={inputClass}
                  placeholder="VD: nguyenvana"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{text.fullName} *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{text.password} *</label>
                <input
                  required
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">{text.department}</label>
                <input
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2">{text.role} *</label>
              <div className="flex flex-wrap gap-3">
                {GENERAL_ROLES.map((r) => (
                  <label
                    key={r.value}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm cursor-pointer ${
                      form.role === r.value
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 font-semibold'
                        : 'border-slate-300 dark:border-zinc-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={form.role === r.value}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                {text.reset}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`px-4 py-2 text-sm rounded-lg font-medium disabled:opacity-50 transition-colors ${
                  isFoxconn
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-[#76B900] hover:bg-[#68a300] text-black font-semibold'
                }`}
              >
                {text.submit}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
