import { cn } from '@/shared/lib/utils'

type PassoPipelineProps = {
  step: string
  title: string
  description: string
  example: string
  accent?: 'blue' | 'amber' | 'dark'
  icon: React.ReactNode
}

const ACCENT_STYLES = {
  blue: 'bg-[#e8f1fc] text-[#2353ce]',
  amber: 'bg-[#fef3c7] text-[#9a3412]',
  dark: 'bg-[#0d1b2a] text-white',
}

export function PassoPipeline({
  step,
  title,
  description,
  example,
  accent = 'blue',
  icon,
}: PassoPipelineProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className={cn('flex size-11 items-center justify-center rounded-xl', ACCENT_STYLES[accent])}>
            {icon}
          </div>
          <span className="font-mono text-xs font-semibold text-slate-400">{step}</span>
        </div>
        <h3 className="mt-5 text-lg font-bold text-[#142239]">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#47576b]">{description}</p>
      </div>
      <div className="mt-5 rounded-lg bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-[#142239]">
        {example}
      </div>
    </div>
  )
}
