import React from 'react';
import { AlertTriangle, CloudOff, Info, RefreshCw, ShieldAlert } from 'lucide-react';
import { TerraLogo } from '@/components/brand/TerraLogo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function LoadingScreen({ label = 'Loading TerraKisanix...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F9F6] px-6">
      <div className="animate-pulse">
        <TerraLogo size="lg" showTagline />
      </div>
      <div className="mt-6 h-1.5 w-44 overflow-hidden rounded-full bg-[#DCE6DE]">
        <div className="h-full w-1/2 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-[#16A34A]" />
      </div>
      <p className="mt-3 text-sm font-medium text-[#4A5D52]">{label}</p>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        {eyebrow && (
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#15803D]">{eyebrow}</p>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0D3B26] sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-[#4A5D52]">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7D8CA] bg-white/80 px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#15803D]">
        {icon}
      </div>
      <h3 className="text-base font-bold text-[#132018]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#4A5D52]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center">
      <AlertTriangle className="mb-3 h-10 w-10 text-red-600" />
      <h3 className="text-base font-bold text-red-900">Something went wrong</h3>
      <p className="mt-1 max-w-md text-sm text-red-700">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </Button>
      )}
    </div>
  );
}

export function ConfigNotice({
  title,
  message,
  secretName,
}: {
  title: string;
  message: string;
  secretName?: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-950">
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div className="text-sm leading-relaxed">
        <p className="font-bold">{title}</p>
        <p className="mt-0.5 text-amber-900/90">{message}</p>
        {secretName && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-mono font-semibold text-amber-900">
            <Info className="h-3.5 w-3.5" /> Required backend secret: {secretName}
          </p>
        )}
      </div>
    </div>
  );
}

export function OfflineBanner() {
  const [online, setOnline] = React.useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  React.useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) return null;
  return (
    <div className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-[#0D3B26] px-4 py-2 text-xs font-semibold text-amber-200">
      <CloudOff className="h-4 w-4" />
      You are offline. The app shell works offline, but AI Saathi, Crop Scan, live weather, and expert chat require internet.
    </div>
  );
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F9F6] p-6">
          <div className="max-w-md">
            <ErrorState
              message={this.state.message}
              onRetry={() => window.location.reload()}
            />
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
