import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.88px] transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#d8e2ec]/80 text-[#334155]',
        alerta: 'border border-bomba/70 bg-alerta-fundo text-alerta',
        outline: 'border border-fio text-apoio',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
