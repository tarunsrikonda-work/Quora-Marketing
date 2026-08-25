import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', {
  variants: {
    variant: {
      default: 'bg-blue-50 text-[#1268E8]',
      success: 'bg-emerald-50 text-emerald-700',
      neutral: 'bg-[#F3F4F6] text-[#4B5563]',
      warning: 'bg-amber-50 text-amber-700',
    },
  },
  defaultVariants: { variant: 'default' },
});

export function Badge(props: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span {...props} className={cn(badgeVariants({ variant: props.variant }), props.className)} />;
}
