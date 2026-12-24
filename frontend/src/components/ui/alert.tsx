import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

type Tone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, { box: string; icon: typeof Info }> = {
  info: { box: 'bg-leaf-50 border-leaf-200 text-leaf-900', icon: Info },
  success: { box: 'bg-leaf-50 border-leaf-600/40 text-leaf-900', icon: CheckCircle2 },
  warning: { box: 'bg-warning-bg border-warning/30 text-warning', icon: AlertTriangle },
  danger: { box: 'bg-danger-bg border-danger/30 text-danger', icon: XCircle },
};

interface AlertProps {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Use "alert" for errors that appear after an action, so screen readers announce them. */
  role?: 'alert' | 'status';
}

export function Alert({ tone = 'info', title, children, action, className, role }: AlertProps) {
  const { box, icon: Icon } = tones[tone];
  return (
    <div
      role={role}
      className={cn('flex gap-3 rounded-brand border p-4 text-sm', box, className)}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title ? 'mt-1' : null,'text-ink/90')}>{children}</div> : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
