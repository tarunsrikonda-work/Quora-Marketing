import * as React from 'react';

import { cn } from '@/lib/utils';

export function Input(props: React.ComponentProps<'input'>) {
  return (
    <input
      {...props}
      className={cn(
        'h-12 w-full min-w-0 rounded-xl border border-[#E5E7EB] bg-white px-4 text-[15px] text-[#111827] shadow-sm outline-none transition placeholder:text-[#9CA3AF] focus:border-[#1268E8] focus:ring-4 focus:ring-blue-50 disabled:opacity-50',
        props.className,
      )}
    />
  );
}
