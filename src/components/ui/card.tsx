import * as React from 'react';

import { cn } from '@/lib/utils';

export function Card(props: React.ComponentProps<'section'>) {
  return <section {...props} className={cn('rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]', props.className)} />;
}

export function CardHeader(props: React.ComponentProps<'div'>) {
  return <div {...props} className={cn('flex items-center justify-between gap-4 border-b border-[#EEF0F3] px-5 py-4', props.className)} />;
}

export function CardContent(props: React.ComponentProps<'div'>) {
  return <div {...props} className={cn('p-5', props.className)} />;
}
