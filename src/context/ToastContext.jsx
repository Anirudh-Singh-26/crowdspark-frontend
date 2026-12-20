import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ToastContext = createContext(null);

const TYPE_STYLES = {
  success: {
    accent: "bg-green-600",
    iconColor: "text-green-600",
    role: "status",
    path: "M5 13l4 4L19 7",
  },
  error: {
    accent: "bg-red-600",
    iconColor: "text-red-600",
    role: "alert",
    path: "M6 18L18 6M6 6l12 12",
  },
  warning: {
    accent: "bg-amber-500",
    iconColor: "text-amber-600",
    role: "status",
    path: "M12 9v4m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z",
  },
  info: {
    accent: "bg-gray-700",
    iconColor: "text-gray-700",
    role: "status",
    path: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const nextIdRef = useRef(1);

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, message, options = {}) => {
      if (!message) return null;
      const id = nextIdRef.current++;
      const duration =
        typeof options.duration === "number"
          ? options.duration
          : type === "error"
          ? 6000
          : 4200;

      setToasts((prev) => {
        const trimmed = prev.length >= 4 ? prev.slice(prev.length - 3) : prev;
        return [...trimmed, { id, type, message: String(message) }];
      });

      if (duration > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    []
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  const toast = useMemo(
    () => ({
      success: (msg, opts) => push("success", msg, opts),
      error: (msg, opts) => push("error", msg, opts),
      warning: (msg, opts) => push("warning", msg, opts),
      info: (msg, opts) => push("info", msg, opts),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-relevant="additions text"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-96 z-[100] flex flex-col gap-2.5 pointer-events-none"
        >
          {toasts.map((item) => {
            const style = TYPE_STYLES[item.type] || TYPE_STYLES.info;
            return (
              <div
                key={item.id}
                role={style.role}
                className="pointer-events-auto relative overflow-hidden bg-white border border-gray-200 rounded-xl shadow-lg shadow-gray-900/10 flex items-start gap-3 pl-4 pr-3 py-3 animate-fade-in-up"
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-0 bottom-0 w-1 ${style.accent}`}
                />
                <svg
                  className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconColor}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    d={style.path}
                  />
                </svg>
                <p className="flex-1 text-sm font-medium text-gray-900 leading-snug break-words">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="p-0.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0 cursor-pointer"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

