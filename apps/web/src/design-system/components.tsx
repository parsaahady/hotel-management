import React, { useEffect, useState, createContext, useContext } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: Array<string | undefined | null | false>) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none';
  const variants = {
    primary: 'bg-slate-900 text-white hover:bg-slate-800 focus:ring-slate-500',
    secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200 focus:ring-slate-400',
    outline: 'border border-slate-300 bg-transparent text-slate-800 hover:bg-slate-50 focus:ring-slate-400',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 focus:ring-slate-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    gold: 'bg-[#B8924A] text-[#1C1917] font-semibold hover:bg-[#a6823e] focus:ring-[#B8924A]',
  };
  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[32px]',
    md: 'text-sm px-4 py-2 min-h-[40px]',
    lg: 'text-base px-5 py-2.5 min-h-[46px]',
  };
  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className, onClick }) => (
  <div
    onClick={onClick}
    className={cn(
      'rounded-xl border border-slate-200/80 bg-white shadow-sm',
      onClick && 'cursor-pointer hover:shadow-md transition-shadow',
      className,
    )}
  >
    {children}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold' | 'teal' | 'indigo' | 'dark';
  className?: string;
}> = ({ children, tone = 'neutral', className }) => {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-800 border-red-200',
    info: 'bg-blue-50 text-blue-800 border-blue-200',
    gold: 'bg-[#B8924A]/15 text-[#7A5D24] border-[#B8924A]/40',
    teal: 'bg-teal-50 text-teal-800 border-teal-200',
    indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dark: 'bg-slate-800 text-slate-100 border-slate-700',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  dark?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'md', dark = false, children }) => {
  const reduce = useReducedMotion();
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-xs"
          />
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'relative z-10 w-full rounded-xl shadow-2xl border max-h-[90vh] flex flex-col overflow-hidden',
              widths[size],
              dark ? 'bg-[#131822] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900',
            )}
          >
            <div className={cn('flex items-start justify-between gap-4 px-5 py-4 border-b', dark ? 'border-slate-800' : 'border-slate-100')}>
              <div>
                <h3 className="text-lg font-semibold leading-tight">{title}</h3>
                {subtitle && <p className={cn('text-xs mt-0.5', dark ? 'text-slate-400' : 'text-slate-500')}>{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className={cn('p-1.5 rounded-lg transition-colors cursor-pointer', dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500')}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  dark?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, dark = false, children }) => {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />
          <motion.div
            initial={reduce ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className={cn(
              'relative z-10 h-full w-full max-w-lg shadow-2xl border-s flex flex-col',
              dark ? 'bg-[#131822] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900',
            )}
          >
            <div className={cn('flex items-start justify-between gap-4 px-5 py-4 border-b', dark ? 'border-slate-800' : 'border-slate-100')}>
              <div>
                <h3 className="text-lg font-semibold">{title}</h3>
                {subtitle && <p className={cn('text-xs mt-0.5', dark ? 'text-slate-400' : 'text-slate-500')}>{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className={cn('p-1.5 rounded-lg cursor-pointer', dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500')}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label?: string }> = ({
  label,
  className,
  ...rest
}) => (
  <label className="block w-full">
    {label && <span className="block text-xs font-medium text-slate-600 mb-1.5">{label}</span>}
    <input
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-200 min-h-[40px]',
        className,
      )}
      {...rest}
    />
  </label>
);

export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }
> = ({ label, className, children, ...rest }) => (
  <label className="block w-full">
    {label && <span className="block text-xs font-medium text-slate-600 mb-1.5">{label}</span>}
    <select
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-200 min-h-[40px]',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  </label>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('rounded-lg skeleton-shimmer h-12 w-full', className)} />
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-xl border border-dashed border-slate-300/80 bg-slate-50/50">
    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
      {icon || <Inbox className="w-6 h-6" />}
    </div>
    <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
    {description && <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
    <div className="flex items-center gap-2">
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    )}
  </div>
);

export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedCounter: React.FC<{ value: number; prefix?: string; suffix?: string; decimals?: number }> = ({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}) => {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    const duration = 450;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(start + diff * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
};

export const StatusStepper: React.FC<{
  steps: string[];
  current: string;
  accentColor?: string;
}> = ({ steps, current, accentColor = '#0F766E' }) => {
  const idx = steps.indexOf(current);
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto py-1">
      {steps.map((step, i) => {
        const done = idx >= i && idx !== -1;
        const active = idx === i;
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center shrink-0 min-w-[64px]">
              <div
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all',
                  done ? 'text-white shadow-xs' : 'bg-slate-200 text-slate-500',
                  active && 'ring-2 ring-offset-2 ring-slate-300',
                )}
                style={done ? { backgroundColor: accentColor } : undefined}
              >
                {i + 1}
              </div>
              <span className={cn('text-[10px] mt-1 text-center leading-tight', active ? 'font-semibold text-slate-900' : 'text-slate-500')}>
                {step.replace(/_/g, ' ')}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn('h-0.5 flex-1 min-w-[14px] -mt-4', i < idx ? '' : 'bg-slate-200')}
                style={i < idx ? { backgroundColor: accentColor } : undefined}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Toast System
interface ToastMsg {
  id: string;
  title: string;
  body?: string;
  tone?: 'success' | 'error' | 'info' | 'warning';
}
const ToastContext = createContext<{ push: (t: Omit<ToastMsg, 'id'>) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const push = (t: Omit<ToastMsg, 'id'>) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3800);
  };

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-16 end-4 z-[60] flex flex-col gap-2 w-80 max-w-[92vw] pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.tone === 'success'
                ? CheckCircle2
                : t.tone === 'error'
                  ? AlertCircle
                  : t.tone === 'warning'
                    ? AlertTriangle
                    : Info;
            const ring =
              t.tone === 'success'
                ? 'border-emerald-200 bg-white text-emerald-900'
                : t.tone === 'error'
                  ? 'border-red-200 bg-white text-red-900'
                  : t.tone === 'warning'
                    ? 'border-amber-200 bg-white text-amber-900'
                    : 'border-slate-200 bg-white text-slate-900';
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                className={cn('pointer-events-auto rounded-lg border shadow-lg px-3.5 py-3 flex gap-2.5 items-start', ring)}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold leading-snug">{t.title}</p>
                  {t.body && <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{t.body}</p>}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
