import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
  {
    variants: {
      variant: {
        default: 'bg-[#1268E8] text-white shadow-sm hover:bg-[#0e57c5]',
        outline: 'border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F7F8FA]',
        ghost: 'text-[#4B5563] hover:bg-[#F7F8FA] hover:text-[#111827]',
      },
      size: {
        default: 'h-11 px-5',
        sm: 'h-9 rounded-lg px-3',
        lg: 'h-14 px-7 text-base',
        icon: 'size-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export function Button(props: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = props.asChild ? Slot : 'button';
  const componentProps = { ...props };
  delete componentProps.asChild;
  delete componentProps.variant;
  delete componentProps.size;
  return <Comp {...componentProps} className={cn(buttonVariants({ variant: props.variant, size: props.size }), props.className)} />;
}
