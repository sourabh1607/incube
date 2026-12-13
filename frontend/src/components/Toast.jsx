import { createContext, useCallback, useContext, useState } from "react";
import { Icon } from "./icons.jsx";

const ToastContext = createContext(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-[70] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-toast-in pointer-events-auto flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lift ${
              toast.type === "error"
                ? "bg-red-600 text-white"
                : "bg-ink text-white dark:bg-slate-800 dark:ring-1 dark:ring-slate-700"
            }`}
            role="status"
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                toast.type === "error" ? "bg-white/20" : "bg-emerald-500"
              }`}
            >
              <Icon name={toast.type === "error" ? "x" : "check"} className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
