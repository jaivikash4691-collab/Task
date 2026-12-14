import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'success', duration = 3600) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 4800),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => {
            const isError = item.type === 'error';
            const isInfo = item.type === 'info';
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="pointer-events-auto flex items-start gap-3 border px-4 py-3 shadow-2xl backdrop-blur-xl"
                style={{
                  backgroundColor: 'var(--bg-glass)',
                  borderColor: isError
                    ? 'var(--accent-coral)'
                    : isInfo
                      ? 'var(--accent-lavender)'
                      : 'var(--accent-lime)',
                  color: 'var(--text-primary)',
                }}
              >
                <span className="mt-0.5 shrink-0">
                  {isError ? (
                    <AlertTriangle className="h-4 w-4 text-[#FF796C]" />
                  ) : isInfo ? (
                    <Info className="h-4 w-4 text-[#A78BFA]" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-[#C5FF4A]" />
                  )}
                </span>
                <p className="flex-1 text-sm leading-snug font-medium">{item.message}</p>
                <button
                  type="button"
                  onClick={() => removeToast(item.id)}
                  className="shrink-0 opacity-60 transition hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
