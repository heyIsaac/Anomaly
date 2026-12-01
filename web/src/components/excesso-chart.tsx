'use client'

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

export type ExcessoChartItem = {
  id: string
  label: string
  percent: number
  percentText: string
  detailText: string
}

const chartConfig = {
  percent: {
    label: 'Excesso sobre o limite (%)',
    color: '#8f4e00',
  },
} satisfies ChartConfig

export function ExcessoChart({ items }: { items: ExcessoChartItem[] }) {
  if (items.length === 0) return null

  const chartHeight = Math.max(140, items.length * 52 + 36)

  return (
    <div className="rounded-lg bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <h3 className="text-[18px] font-semibold text-[#0d1c32]">
          Quanto cada alerta excede o limite (%)
        </h3>
        <span className="font-mono text-xs text-[#434654]">
          desvio = (preço − limite) ÷ limite
        </span>
      </div>

      <div className="mt-6">
        <ChartContainer config={chartConfig} className="w-full" style={{ height: chartHeight }}>
          <BarChart
            accessibilityLayer
            data={items}
            layout="vertical"
            margin={{ top: 4, right: 90, left: 8, bottom: 4 }}
          >
            <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}%`}
              className="font-mono text-xs fill-[#434654]"
            />
            <YAxis
              type="category"
              dataKey="label"
              width={185}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              className="text-xs font-medium fill-[#0d1c32]"
            />
            <ChartTooltip
              cursor={{ fill: 'rgba(226, 232, 240, 0.35)' }}
              content={
                <ChartTooltipContent
                  formatter={(_value, _name, item) => {
                    const payload = item.payload as ExcessoChartItem
                    return (
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono font-semibold text-[#8f4e00]">
                          {payload.percentText}
                        </span>
                        <span className="text-xs text-[#47576b]">{payload.detailText}</span>
                      </div>
                    )
                  }}
                />
              }
            />
            <Bar dataKey="percent" fill="var(--color-percent)" radius={[0, 4, 4, 0]} barSize={30}>
              <LabelList
                dataKey="percentText"
                position="right"
                offset={8}
                className="font-mono text-[13px] font-medium fill-[#8f4e00]"
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>

      <p className="mt-4 text-[13px] text-[#434654]">
        Acima da referência é um convite à investigação: o desvio percentual ajuda a priorizar, mas não comprova irregularidade.
      </p>
    </div>
  )
}
