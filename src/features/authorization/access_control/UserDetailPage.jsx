function UserDetailPage({text, viewUser, setViewUser, isFoxconn, formatRole}){
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            className={`border rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl ${
              isFoxconn
                ? 'bg-white text-slate-800 border-slate-200'
                : 'bg-zinc-950 text-zinc-100 border-zinc-800'
            }`}
          >
            <h3 className="font-bold text-base">{text.view}: {viewUser.cardId}</h3>
            <div className="text-sm space-y-1">
              <p><strong>{text.fullName}:</strong> {viewUser.fullName || viewUser.username}</p>
              <p><strong>{text.department}:</strong> {viewUser.department || '-'}</p>
              <p><strong>{text.generalRole}:</strong> {(viewUser.roles || []).map(formatRole).join(', ')}</p>
              <p><strong>{text.status}:</strong> {viewUser.status}</p>
            </div>
            <div className="flex justify-end pt-2">
              <button onClick={() => setViewUser(null)} className="px-4 py-1.5 text-sm rounded border border-slate-300 dark:border-zinc-700">
                {text.close}
              </button>
            </div>
          </div>
        </div>
    )
}

export default UserDetailPage