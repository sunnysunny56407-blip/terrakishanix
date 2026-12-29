import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]',
  {
    variants: {
      variant: {
        primary: 'bg-[#0D3B26] text-white hover:bg-[#114B30] shadow-sm shadow-[#0D3B26]/15',
        emerald: 'bg-[#15803D] text-white hover:bg-[#166534] shadow-sm',
        harvest: 'bg-[#EAB308] text-[#132018] hover:bg-[#D9A006] shadow-sm font-bold',
        outline: 'border border-[#DCE6DE] bg-white text-[#132018] hover:bg-[#F1F6F2] hover:border-[#B6CCB9]',
        ghost: 'text-[#132018] hover:bg-[#EEF4EF]',
        danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
        dangerOutline: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs rounded-lg',
        md: 'h-10.5 px-4.5 py-2',
        lg: 'h-12 px-6 text-base rounded-xl',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';
