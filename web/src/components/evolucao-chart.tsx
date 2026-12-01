'use client'

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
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

export type EvolucaoPoint = {
  mesLabel: string
  faixa: [number, number]
  mediana: number
  q1: number
  q3: number
  n: number
}

const chartConfig = {
  faixa: {
    label: 'Faixa Q1–Q3',
    color: '#c7d2fe',
  },
  mediana: {
    label: 'Mediana mensal',
    color: '#2353ce',
  },
} satisfies ChartConfig

function formatBRL(v: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v)
}

export function EvolucaoChart({
  data,
  unitShort,
  totalComparaveis,
  limite,
  observado,
  observadoLabel,
}: {
  data: EvolucaoPoint[]
  unitShort: string
  totalComparaveis: number
  limite: number | null
  observado: number
  observadoLabel: string
}) {
  if (data.length === 0) return null

  const allValues = [
    ...data.flatMap((d) => [d.q1, d.q3, d.mediana]),
    observado,
    ...(limite != null ? [limite] : []),
  ]
  const minVal = Math.min(...allValues)
  const maxVal = Math.max(...allValues)
  const pad = Math.max((maxVal - minVal) * 0.12, 0.2)

  return (
    <div className="rounded-lg bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <h3 className="text-[18px] font-semibold text-[#0d1c32]">
          Evolução do preço de referência (R$/{unitShort})
        </h3>
        <span className="text-xs text-[#47576b]">
          Mediana mensal e faixa Q1–Q3 · {totalComparaveis} compras comparáveis
        </span>
      </div>

      <div className="mt-6">
        <ChartContainer config={chartConfig} className="h-[280px] w-full">
          <ComposedChart data={data} margin={{ top: 18, right: 20, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="mesLabel"
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              className="font-mono text-xs fill-[#47576b]"
            />
            <YAxis
              domain={[Math.max(0, minVal - pad), maxVal + pad]}
              tickLine={false}
              axisLine={false}
              width={66}
              tickFormatter={(v) => formatBRL(Number(v))}
              className="font-mono text-xs fill-[#47576b]"
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(_value, name, item) => {
                    const p = item.payload as EvolucaoPoint
                    if (name === 'faixa') {
                      return (
                        <span className="text-xs text-[#47576b]">
                          Q1–Q3: {formatBRL(p.q1)} a {formatBRL(p.q3)} ({p.n} compras)
                        </span>
                      )
                    }
                    return (
                      <span className="font-semibold text-[#2353ce]">
                        Mediana: {formatBRL(p.mediana)}
                      </span>
                    )
                  }}
                />
              }
            />
            <Area
              type="monotone"
              dataKey="faixa"
              fill="#dbeafe"
              stroke="none"
              fillOpacity={0.7}
            />
            <Line
              type="monotone"
              dataKey="mediana"
              stroke="#2353ce"
              strokeWidth={2}
              dot={{ r: 3.5, fill: '#2353ce' }}
              activeDot={{ r: 5 }}
            />
            {limite != null && (
              <ReferenceLine
                y={limite}
                stroke="#47576b"
                strokeDasharray="4 4"
                label={{
                  value: `Limite ${formatBRL(limite)}`,
                  position: 'insideTopLeft',
                  fill: '#47576b',
                  fontSize: 12,
                }}
              />
            )}
            <ReferenceLine
              y={observado}
              stroke="#925000"
              strokeWidth={1.5}
              label={{
                value: `${observadoLabel} ${formatBRL(observado)}/${unitShort}`,
                position: 'insideTopRight',
                fill: '#925000',
                fontSize: 12,
              }}
            />
          </ComposedChart>
        </ChartContainer>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#47576b]">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#dbeafe]" />
          Faixa interquartil mensal (Q1–Q3)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-0.5 w-4 bg-[#2353ce]" />
          Mediana mensal
        </span>
        {limite != null && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#47576b]" />
            Limite superior
          </span>
        )}
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-0.5 w-4 bg-[#925000]" />
          {observadoLabel}
        </span>
      </div>
    </div>
  )
}
