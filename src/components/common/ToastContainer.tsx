import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-md w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 p-4 bg-[#393646] text-[#F4EEE0] rounded-lg shadow-xl border border-[#6D5D6E]/40 transition-all transform duration-200 animate-in slide-in-from-top-2"
        >
          <div className="mt-0.5 shrink-0">
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
            {(!toast.type || toast.type === 'info') && <Info className="w-5 h-5 text-indigo-300" />}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold tracking-wide text-white">{toast.title}</h4>
            <p className="text-xs text-[#F4EEE0]/80 mt-0.5 leading-relaxed">{toast.description}</p>
          </div>
          <button
            onClick={() => dismissToast(toast.id)}
            className="text-[#F4EEE0]/60 hover:text-white transition-colors p-1"
            aria-label="Close toast"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
