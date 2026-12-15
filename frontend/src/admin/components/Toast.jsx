import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export function Toast({ type = 'success', message, onClose }) {
  const styles = {
    success: { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', icon: CheckCircle2, iconClass: 'text-emerald-500' },
    error: { bg: 'bg-rose-50 border-rose-200 text-rose-700', icon: AlertCircle, iconClass: 'text-rose-500' },
    info: { bg: 'bg-blue-50 border-blue-200 text-blue-700', icon: Info, iconClass: 'text-blue-500' },
  };

  const style = styles[type] || styles.success;
  const Icon = style.icon;

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex w-full max-w-md items-center gap-3 rounded-lg border px-4 py-3 shadow-lg ${style.bg} ${style.border.split(' ').join(' ')}`}
    >
      <Icon size={20} className={style.iconClass} />
      <p className="text-sm font-medium {style.text.split(' ').join(' ')}">{message}</p>
      <button
        onClick={onClose}
        className="ml-auto p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100 transition"
      >
        <span className="sr-only">Close</span>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
