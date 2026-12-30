import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const STYLES = {
  success: {
    icon: CheckCircle2,
    iconColor: "text-emerald-500",
    ring: "ring-emerald-200/70",
  },
  error: {
    icon: AlertCircle,
    iconColor: "text-rose-500",
    ring: "ring-rose-200/70",
  },
  info: {
    icon: Info,
    iconColor: "text-sky-500",
    ring: "ring-sky-200/70",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, type = "info", duration = 3200) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }

      return id;
    },
    [dismiss],
  );

  const toast = useMemo(
    () => ({
      success: (msg, duration) => push(msg, "success", duration),
      error: (msg, duration) => push(msg, "error", duration),
      info: (msg, duration) => push(msg, "info", duration),
      dismiss,
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-5 top-5 z-[100] flex w-[calc(100vw-40px)] max-w-sm flex-col gap-2"
      >
        {toasts.map((t) => {
          const style = STYLES[t.type] || STYLES.info;
          const Icon = style.icon;

          return (
            <div
              key={t.id}
              className={`
                animate-toast-in
                pointer-events-auto
                flex
                items-center
                gap-2.5
                rounded-2xl
                border
                border-white/90
                bg-white/95
                px-3.5
                py-3
                shadow-[0_12px_32px_rgba(15,23,42,0.12)]
                ring-1
                backdrop-blur-xl
                ${style.ring}
              `}
            >
              <Icon size={18} strokeWidth={2} className={`shrink-0 ${style.iconColor}`} />
              <p className="min-w-0 flex-1 text-xs font-medium leading-snug text-slate-700">
                {t.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={14} strokeWidth={2} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
