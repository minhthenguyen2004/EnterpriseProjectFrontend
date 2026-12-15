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
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 border border-slate-200 dark:border-zinc-700 rounded-lg p-3">
                    {visiblePermissions.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.code)}
                        onChange={() => togglePerm(p.code)}
                        />
                        <span>{p.code}</span>
                    </label>
                    ))}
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