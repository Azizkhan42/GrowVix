import { X, AlertTriangle } from 'lucide-react';

export function ConfirmDialog({ open, title, message, onConfirm, onClose, destructive = false }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-lg w-full max-w-md p-6">
        <div className="flex items-start gap-3 mb-6">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            destructive ? 'bg-rose-50 text-rose-600' : 'bg-violet-50 text-violet-600'
          }`}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-500">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
          >
            <X size={16} /> Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition ${
              destructive
                ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'
                : 'bg-violet-600 text-white hover:bg-violet-700 shadow-sm'
            }`}
          >
            {destructive ? 'Delete' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
