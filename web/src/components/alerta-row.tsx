import Link from 'next/link'
import { ArrowRight, FileText, Fuel } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

type AlertaRowProps = {
  icon: 'fuel' | 'paper'
  title: string
  subtitle: string
  deltaText: string
  detailText: string
  comparablesCount: number
  href: string
  bordered?: boolean
}

export function AlertaRow({
  icon,
  title,
  subtitle,
  deltaText,
  detailText,
  comparablesCount,
  href,
  bordered = false,
}: AlertaRowProps) {
  const Icon = icon === 'fuel' ? Fuel : FileText

  return (
    <div
      className={cn(
        'flex flex-col gap-5 px-6 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between',
        bordered && 'border-t border-slate-100',
      )}
    >
      <div className="flex min-w-0 items-center gap-5 lg:min-w-[320px]">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#e8f1fc] text-[#2353ce]">
          <Icon className="size-6" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h4 className="truncate text-[17px] font-bold leading-[21.25px] text-[#142239]">{title}</h4>
          <p className="truncate text-sm leading-[21px] text-[#47576b]">{subtitle}</p>
        </div>
      </div>

      <div className="hidden h-10 w-px bg-slate-200 lg:block" aria-hidden="true" />

      <div className="min-w-[240px] lg:pl-2">
        <p className="text-[18px] font-bold leading-[22.5px] text-[#925000]">{deltaText}</p>
        <p className="mt-1 text-[13px] font-medium leading-[19.5px] text-[#47576b]">{detailText}</p>
      </div>

      <div className="hidden h-10 w-px bg-slate-200 lg:block" aria-hidden="true" />

      <div className="min-w-[160px] text-base text-[#142239] lg:pl-2">
        <span className="text-[17px] font-bold">{comparablesCount}</span> comparáveis
      </div>

      <div className="hidden h-10 w-px bg-slate-200 lg:block" aria-hidden="true" />

      <div className="flex lg:min-w-[160px] lg:justify-end">
        <Link
          href={href}
          className="group inline-flex items-center gap-2 whitespace-nowrap text-[15px] font-semibold text-[#2353ce] no-underline hover:underline"
        >
          Ver comparação
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  )
}
