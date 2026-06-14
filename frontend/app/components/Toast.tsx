'use client';
import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType>({ showToast: () => {} });

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const remove = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const styles: Record<ToastType, { wrap: string; icon: React.ReactNode }> = {
    success: {
      wrap: 'bg-white border-green-200 text-slate-800 shadow-green-100',
      icon: <CheckCircle2 size={16} className="text-green-500 shrink-0 mt-0.5" />,
    },
    error: {
      wrap: 'bg-white border-red-200 text-slate-800 shadow-red-100',
      icon: <XCircle size={16} className="text-red-500 shrink-0 mt-0.5" />,
    },
    info: {
      wrap: 'bg-white border-blue-200 text-slate-800 shadow-blue-100',
      icon: <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />,
    },
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-[300] flex flex-col gap-2 w-full max-w-sm px-4 md:px-0 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm pointer-events-auto
              ${styles[toast.type].wrap}`}
          >
            {styles[toast.type].icon}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              onClick={() => remove(toast.id)}
              className="text-slate-400 hover:text-slate-600 transition shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
