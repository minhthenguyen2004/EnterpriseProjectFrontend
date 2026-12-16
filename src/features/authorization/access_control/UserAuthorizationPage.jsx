function UserAuthorizationPage({assignUser, setAssignUser, text, isFoxconn, GENERAL_ROLES, selectedGeneralRole, handleGeneralRoleChange, visiblePermissions, selectedPerms, togglePerm, handleSaveAssign}){
    return(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div
            className={`border rounded-xl max-w-2xl w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto shadow-xl ${
                isFoxconn
                ? 'bg-white text-slate-800 border-slate-200'
                : 'bg-zinc-950 text-zinc-100 border-zinc-800'
            }`}
            >
            <h3 className="font-bold text-base">
                {text.assign}: {assignUser.cardId} - {assignUser.fullName || assignUser.username}
            </h3>

            <div>
                <div className="text-xs font-semibold mb-2">{text.selectGeneralRole}</div>
                <div className="flex flex-wrap gap-3">
                {GENERAL_ROLES.map((r) => (
                    <label
                    key={r.value}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm cursor-pointer ${
                        selectedGeneralRole === r.value
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 font-semibold'
                        : 'border-slate-300 dark:border-zinc-700'
                    }`}
                    >
                    <input
                        type="radio"
                        name="generalRole"
                        value={r.value}
                        checked={selectedGeneralRole === r.value}
                        onChange={() => handleGeneralRoleChange(r.value)}
                    />
                    <span>{r.label}</span>
                    </label>
                ))}
                </div>
            </div>

            <div>
                <div className="text-xs font-semibold mb-2">{text.detailPermissions}</div>
                {visiblePermissions.length === 0 ? (
                <p className="text-xs text-slate-500">{text.noPermissions}</p>
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border border-slate-200 dark:border-zinc-700 rounded-xl p-3">
                    {visiblePermissions.map((p) => {
                      const enabled = selectedPerms.includes(p.code);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePerm(p.code)}
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            enabled
                              ? isFoxconn
                                ? 'border-blue-300 bg-blue-50/60 text-slate-800'
                                : 'border-[#76B900]/50 bg-[#76B900]/10 text-zinc-100'
                              : isFoxconn
                                ? 'border-slate-200 bg-slate-50/50 text-slate-500'
                                : 'border-zinc-800 bg-zinc-900/50 text-zinc-400'
                          }`}
                        >
                          <span className="text-xs font-medium leading-snug">
                            {p.description || p.code}
                          </span>
                          <span
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                              enabled
                                ? isFoxconn
                                  ? 'bg-blue-600'
                                  : 'bg-[#76B900]'
                                : isFoxconn
                                  ? 'bg-slate-300'
                                  : 'bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                enabled ? 'translate-x-4.5' : 'translate-x-1'
                              }`}
                            />
                          </span>
                        </button>
                      );
                    })}
                </div>
                )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setAssignUser(null)} className="px-4 py-1.5 text-sm rounded border border-slate-300 dark:border-zinc-700">
                {text.close}
                </button>
                <button onClick={handleSaveAssign} className="px-4 py-1.5 text-sm rounded bg-blue-600 text-white hover:bg-blue-700">
                {text.save}
                </button>
            </div>
            </div>
        </div>
    )
}
export default UserAuthorizationPage