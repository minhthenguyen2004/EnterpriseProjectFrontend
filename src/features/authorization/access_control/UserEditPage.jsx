function UserEditPage({text, editUser, setEditUser, isFoxconn, handleSaveEditUser}){
    return(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleSaveEditUser}
            className={`border rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl ${
              isFoxconn
                ? 'bg-white text-slate-800 border-slate-200'
                : 'bg-zinc-950 text-zinc-100 border-zinc-800'
            }`}
          >
            <h3 className="font-bold text-base">{text.edit}: {editUser.cardId}</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">{text.fullName}</label>
              <input
                value={editUser.fullName || ''}
                onChange={(e) => setEditUser({ ...editUser, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded border border-slate-300 dark:border-zinc-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{text.department}</label>
              <input
                value={editUser.department || ''}
                onChange={(e) => setEditUser({ ...editUser, department: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded border border-slate-300 dark:border-zinc-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{text.status}</label>
              <select
                value={editUser.status || 'ACTIVE'}
                onChange={(e) => setEditUser({ ...editUser, status: e.target.value })}
                className={`w-full px-3 py-2 text-sm rounded border ${
                  isFoxconn
                    ? 'border-slate-300 bg-white text-slate-900'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-100'
                }`}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="LOCKED">LOCKED</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditUser(null)} className="px-4 py-1.5 text-sm rounded border border-slate-300 dark:border-zinc-700">
                {text.close}
              </button>
              <button type="submit" className="px-4 py-1.5 text-sm rounded bg-blue-600 text-white hover:bg-blue-700">
                {text.save}
              </button>
            </div>
          </form>
        </div>
    )
}
export default UserEditPage
