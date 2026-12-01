import { reais } from '@/shared/lib/formato'

type Props = {
  precos: number[]
  observado: number
  q1: number | null
  mediana: number | null
  q3: number | null
  limite: number | null
  acima: boolean
  unitShort: string
  observadoLabel: string
}

const L = 960
const H = 216
const ESQ = 44
const DIR = 44
const EIXO = 166
const FAIXA_TOP = 64
const FAIXA_BOTTOM = 128
const FAIXA_CY = (FAIXA_TOP + FAIXA_BOTTOM) / 2

function passo(span: number) {
  for (const p of [0.1, 0.25, 0.5, 1, 2, 5, 10]) if (span / p <= 8) return p
  return 10
}

/** Régua de quartis fiel ao Figma: faixa Q1-Q3 com borda azul, mediana destacada, jitter determinístico, limite e halo no observado. */
export function Regua({
  precos,
  observado,
  q1,
  mediana,
  q3,
  limite,
  acima,
  unitShort,
  observadoLabel,
}: Props) {
  const valores = [...precos, observado, ...(limite != null ? [limite] : [])]
  const p = passo(Math.max(...valores) - Math.min(...valores) || 1)
  const min = Math.floor((Math.min(...valores) - p / 2) / p) * p
  let max = Math.ceil((Math.max(...valores) + p / 2) / p) * p
  let x = (v: number) => ESQ + ((v - min) / (max - min)) * (L - ESQ - DIR)

  const direita = limite == null || observado >= limite
  if (direita) {
    while (x(observado) + 70 > L) {
      max += p
      x = (v: number) => ESQ + ((v - min) / (max - min)) * (L - ESQ - DIR)
    }
  }

  const ticks: number[] = []
  for (let t = min; t <= max + 1e-9; t += p) ticks.push(Math.round(t * 100) / 100)

  // Jitter vertical determinístico dentro da faixa central para não depender de torres no eixo
  const r = precos.length > 60 ? 3.5 : 4.5
  const pontos = [...precos]
    .sort((a, b) => a - b)
    .map((v, idx) => {
      const jitter = ((idx * 37) % 11) - 5 // -5..+5
      const cy = FAIXA_CY + jitter * 4.2
      return { cx: x(v), cy }
    })

  const resumo =
    limite != null
      ? `${precos.length} preços de referência entre ${reais(Math.min(...precos))} e ${reais(Math.max(...precos))}. ` +
        `Limite em ${reais(limite)}. O preço desta compra, ${reais(observado)}, está ${acima ? 'acima' : 'dentro'} do limite.`
      : `${precos.length} preços de referência, abaixo do mínimo para calcular um limite.`

  return (
    <figure className="m-0">
      <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <h2 className="text-[18px] font-semibold tracking-[-0.18px] text-[#0d1c32]">
          Posição na distribuição de preços (R$/{unitShort})
        </h2>
        <span className="font-mono text-xs text-[#434654]">
          Escala: {reais(min)}/{unitShort} — {reais(max)}/{unitShort}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[42rem]">
          <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={resumo} className="h-auto w-full overflow-visible">
            {/* Caixa Q1-Q3 */}
            {q1 != null && q3 != null && (
              <rect
                x={x(q1)}
                y={FAIXA_TOP}
                width={Math.max(x(q3) - x(q1), 4)}
                height={FAIXA_BOTTOM - FAIXA_TOP}
                rx={4}
                fill="#dbeafe"
                fillOpacity={0.65}
                stroke="#2353ce"
                strokeWidth={1.5}
              />
            )}

            {/* Linha e rótulo da Mediana */}
            {mediana != null && (
              <g>
                <line
                  x1={x(mediana)}
                  x2={x(mediana)}
                  y1={FAIXA_TOP - 8}
                  y2={FAIXA_BOTTOM + 8}
                  stroke="#2353ce"
                  strokeWidth={2.5}
                />
                <text
                  x={x(mediana)}
                  y={FAIXA_TOP - 18}
                  textAnchor="middle"
                  className="fill-[#2353ce] text-[13px] font-semibold"
                >
                  Mediana {reais(mediana)}
                </text>
              </g>
            )}

            {/* Pontos das compras comparáveis */}
            {pontos.map((pt, i) => (
              <circle key={i} cx={pt.cx} cy={pt.cy} r={r} fill="#47576b" fillOpacity={0.75} />
            ))}

            {/* Eixo horizontal e ticks */}
            <line x1={ESQ} x2={L - DIR} y1={EIXO} y2={EIXO} stroke="#94a3b8" strokeWidth={1.5} />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={EIXO - 5} y2={EIXO + 5} stroke="#47576b" strokeWidth={1.25} />
                <text
                  x={x(t)}
                  y={EIXO + 24}
                  textAnchor="middle"
                  className="fill-[#434654] font-mono text-[12px]"
                >
                  {reais(t)}
                </text>
              </g>
            ))}

            {/* Limite superior */}
            {limite != null && (
              <g>
                <line
                  x1={x(limite)}
                  x2={x(limite)}
                  y1={42}
                  y2={EIXO}
                  stroke="#434654"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                />
                <text
                  x={direita ? x(limite) - 6 : x(limite) + 6}
                  y={32}
                  textAnchor={direita ? 'end' : 'start'}
                  className="fill-[#434654] text-[13px] font-semibold"
                >
                  Limite {reais(limite)}
                </text>
              </g>
            )}

            {/* Preço observado com halo e losango */}
            <g className="revelar-marca">
              <circle
                cx={x(observado)}
                cy={FAIXA_CY}
                r={17}
                fill={acima ? '#fb923c' : '#93c5fd'}
                fillOpacity={0.32}
              />
              <path
                d={`M ${x(observado)} ${FAIXA_CY - 10} l 10 10 l -10 10 l -10 -10 z`}
                fill={acima ? '#8f4e00' : '#1d4ed8'}
              />
              <text
                x={x(observado)}
                y={FAIXA_CY - 26}
                textAnchor={x(observado) > L - 90 ? 'end' : 'middle'}
                className={`text-[13px] font-bold ${acima ? 'fill-[#8f4e00]' : 'fill-[#1d4ed8]'}`}
              >
                {reais(observado)}/{unitShort}
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Legenda fiel ao Figma */}
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#434654]">
        {q1 != null && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3 w-4 rounded-xs border border-[#2353ce] bg-[#dbeafe]" aria-hidden />
            Faixa interquartil (Q1–Q3)
          </span>
        )}
        {mediana != null && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-[#2353ce]" aria-hidden />
            Mediana
          </span>
        )}
        {limite != null && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-[#434654]" aria-hidden />
            Limite superior (Q3 + 1,5 × IQR)
          </span>
        )}
        <span className="inline-flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[#47576b]" aria-hidden />
          {precos.length} compras comparáveis
        </span>
        <span className="inline-flex items-center gap-2 font-semibold text-[#142239]">
          <span
            className={`inline-block size-2.5 rotate-45 ${acima ? 'bg-[#8f4e00]' : 'bg-[#1d4ed8]'}`}
            aria-hidden
          />
          {observadoLabel}
        </span>
      </figcaption>
    </figure>
  )
}
