function UserListPage({ isFoxconn, filteredUsers, formatRole, text, setViewUser, setEditUser, openAssignModal, handleDeleteUser }) {
    return (
        <div
        className={`overflow-x-auto border rounded-xl shadow-sm ${
          isFoxconn ? 'border-slate-200 bg-white' : 'border-zinc-800 bg-zinc-950'
        }`}
      >
        <table className={`min-w-full text-sm text-left ${isFoxconn ? 'text-slate-800' : 'text-zinc-100'}`}>
          <thead
            className={`border-b ${
              isFoxconn
                ? 'bg-slate-100 text-slate-700 border-slate-200'
                : 'bg-zinc-900 text-zinc-200 border-zinc-800'
            }`}
          >
            <tr>
              <th className="px-4 py-2.5 font-semibold">{text.cardId}</th>
              <th className="px-4 py-2.5 font-semibold">{text.fullName}</th>
              <th className="px-4 py-2.5 font-semibold">{text.department}</th>
              <th className="px-4 py-2.5 font-semibold">{text.generalRole}</th>
              <th className="px-4 py-2.5 font-semibold">{text.status}</th>
              <th className="px-4 py-2.5 font-semibold">{text.action}</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u.id} className="border-b border-slate-200 dark:border-zinc-800">
                <td className="px-4 py-2.5 font-mono">{u.cardId || u.username}</td>
                <td className="px-4 py-2.5">{u.fullName || u.username}</td>
                <td className="px-4 py-2.5">{u.department || '-'}</td>
                <td className="px-4 py-2.5">
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                    {(u.roles || []).map(formatRole).join(', ') || 'USER'}
                  </span>
                </td>
                <td className="px-4 py-2.5">{u.status}</td>
                <td className="px-4 py-2.5 flex flex-wrap gap-2">
                  <button
                    onClick={() => setViewUser(u)}
                    className="px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  >
                    {text.view}
                  </button>
                  <button
                    onClick={() => setEditUser({ ...u })}
                    className="px-2.5 py-1 text-xs rounded border border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                  >
                    {text.edit}
                  </button>
                  <button
                    onClick={() => openAssignModal(u)}
                    className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${
                      isFoxconn
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-[#76B900] hover:bg-[#68a300] text-black font-semibold'
                    }`}
                  >
                    {text.assign}
                  </button>
                  <button
                    onClick={() => handleDeleteUser(u)}
                    className="px-2.5 py-1 text-xs rounded border border-rose-300 text-rose-600 dark:border-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    {text.delete}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
}

export default UserListPage;