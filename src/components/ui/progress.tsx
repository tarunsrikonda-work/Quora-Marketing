import { cn } from '@/lib/utils';

export function Progress(props: { value: number; className?: string }) {
  const value = Math.max(0, Math.min(100, props.value));
  return (
    <div className={cn('h-2 overflow-hidden rounded-full bg-[#EEF1F5]', props.className)} aria-label={`Campaign progress ${value}%`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-[#1268E8] transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}
