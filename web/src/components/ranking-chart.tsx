'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

export type RankingPoint = {
  id: string
  label: string
  preco: number
  precoText: string
  tipo: 'observado' | 'mediana' | 'comparavel'
}

const chartConfig = {
  preco: {
    label: 'Preço',
    color: '#9fb3c8',
  },
} satisfies ChartConfig

const BAR_COLORS: Record<RankingPoint['tipo'], string> = {
  observado: '#8f4e00',
  mediana: '#1d4ed8',
  comparavel: '#a6b5c8',
}

export function RankingChart({
  title,
  subtitle,
  data,
  limite,
  limiteText,
  observadoLabel,
}: {
  title: string
  subtitle: string
  data: RankingPoint[]
  limite: number | null
  limiteText: string | null
  observadoLabel: string
}) {
  if (data.length === 0) return null

  const chartHeight = Math.max(220, data.length * 32 + 40)

  return (
    <div className="rounded-lg bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <h3 className="text-[18px] font-semibold text-[#0d1c32]">{title}</h3>
        <span className="text-xs text-[#47576b]">{subtitle}</span>
      </div>

      <div className="mt-6">
        <ChartContainer config={chartConfig} className="w-full" style={{ height: chartHeight }}>
          <BarChart
            accessibilityLayer
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 80, left: 8, bottom: 20 }}
          >
            <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis type="number" hide domain={[0, 'dataMax + 0.8']} />
            <YAxis
              type="category"
              dataKey="label"
              width={175}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              className="text-xs font-medium fill-[#0d1c32]"
            />
            <ChartTooltip
              cursor={{ fill: 'rgba(226, 232, 240, 0.35)' }}
              content={
                <ChartTooltipContent
                  formatter={(_value, _name, item) => {
                    const p = item.payload as RankingPoint
                    return (
                      <span className="font-mono font-semibold text-[#142239]">
                        {p.precoText}
                      </span>
                    )
                  }}
                />
              }
            />
            <Bar dataKey="preco" radius={[0, 3, 3, 0]} barSize={20}>
              {data.map((entry) => (
                <Cell key={entry.id} fill={BAR_COLORS[entry.tipo]} />
              ))}
              <LabelList
                dataKey="precoText"
                position="right"
                offset={8}
                className="font-mono text-xs font-medium fill-[#142239]"
              />
            </Bar>
            {limite != null && limiteText && (
              <ReferenceLine
                x={limite}
                stroke="#47576b"
                strokeDasharray="4 4"
                label={{
                  value: `Limite ${limiteText}`,
                  position: 'bottom',
                  fill: '#47576b',
                  fontSize: 11,
                }}
              />
            )}
          </BarChart>
        </ChartContainer>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#47576b]">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#8f4e00]" />
          {observadoLabel}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#a6b5c8]" />
          Compras comparáveis
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#1d4ed8]" />
          Mediana do grupo
        </span>
        {limite != null && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#47576b]" />
            Limite superior
          </span>
        )}
      </div>
    </div>
  )
}
