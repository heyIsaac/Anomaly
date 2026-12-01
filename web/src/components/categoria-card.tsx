import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

type CategoriaCardProps = {
  variant: 'dark' | 'light'
  title: string
  subtitle: string
  ctaLabel: string
  href: string
  illustration?: React.ReactNode
  className?: string
}

export function CategoriaCard({
  variant,
  title,
  subtitle,
  ctaLabel,
  href,
  illustration,
  className,
}: CategoriaCardProps) {
  const isDark = variant === 'dark'

  return (
    <Link
      href={href}
      className={cn(
        'group relative flex min-h-[230px] items-center justify-between overflow-hidden rounded-2xl px-8 py-8 no-underline shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] transition-transform duration-200 hover:-translate-y-0.5 sm:px-10',
        isDark
          ? 'bg-[#0d1b2a] text-white'
          : 'border border-[#d5e3f2] bg-[#e1edf8] text-[#142239]',
        className,
      )}
    >
      {isDark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-[384px] w-[176px] rotate-12 bg-[#162740] opacity-40"
        />
      )}

      <div className="relative z-10 flex max-w-[300px] flex-col items-start justify-center">
        <h3
          className={cn(
            'text-[32px] font-bold leading-[40px] tracking-[-0.8px]',
            isDark ? 'text-white' : 'text-[#142239]',
          )}
        >
          {title}
        </h3>
        <p
          className={cn(
            'mt-2 text-base leading-6',
            isDark ? 'text-slate-300' : 'text-[#47576b]',
          )}
        >
          {subtitle}
        </p>
        <span
          className={cn(
            'mt-6 inline-flex items-center gap-2.5 text-[17px] font-bold leading-[25.5px]',
            isDark ? 'text-white' : 'text-[#2353ce]',
          )}
        >
          {ctaLabel}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>

      {illustration}
    </Link>
  )
}
