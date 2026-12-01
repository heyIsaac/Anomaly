'use client'

import { useState } from 'react'
import { ShieldCheck, Zap } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const BASE_PRECOS = [5.85, 5.95, 6.05, 6.12, 6.20, 6.28, 6.35, 6.45, 6.55, 6.65, 6.75]

function brl(v: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v)
}

function calcMedia(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

function calcMediana(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid]
}

export function ComparadorMediaIqr() {
  const [comOutlier, setComOutlier] = useState(false)

  const lista = comOutlier ? [...BASE_PRECOS, 48.0] : BASE_PRECOS
  const media = calcMedia(lista)
  const mediana = calcMediana(lista)

  return (
    <div className="rounded-2xl border border-[#cfd8e5] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-xl font-bold text-[#142239]">
            Por que Mediana + IQR, e não Média?
          </h3>
          <p className="mt-1 text-sm text-[#47576b]">
            Em dados públicos, um único erro de digitação (ex.: R$ 48,00/L) puxa a média para cima e esconde anomalias reais.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComOutlier((v) => !v)}
          className={cn(
            'inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors',
            comOutlier
              ? 'bg-[#925000] text-white hover:bg-[#7c4300]'
              : 'bg-[#2353ce] text-white hover:bg-[#1d4ed8]',
          )}
        >
          <Zap className="size-4" />
          {comOutlier ? 'Remover erro de R$ 48,00/L' : 'Injetar 1 erro de R$ 48,00/L'}
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div
          className={cn(
            'rounded-xl border p-5 transition-colors',
            comOutlier ? 'border-amber-300 bg-[#fff8eb]' : 'border-slate-200 bg-slate-50',
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#47576b]">
              Média aritmética
            </span>
            {comOutlier && (
              <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11px] font-bold text-[#9a3412]">
                Distorcida!
              </span>
            )}
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#142239]">{brl(media)}/L</p>
          <p className="mt-1 text-xs text-[#47576b]">
            {comOutlier
              ? 'Subiu mais de R$ 3,40 por causa de 1 único registro errado!'
              : 'Sensível a qualquer valor extremo na amostra.'}
          </p>
        </div>

        <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2353ce]">
              Mediana (usada no ANOMALY)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#2353ce]">
              <ShieldCheck className="size-3.5" />
              Imune a extremos
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#142239]">{brl(mediana)}/L</p>
          <p className="mt-1 text-xs text-[#47576b]">
            {comOutlier
              ? 'Praticamente não se mexeu — continua representando o centro real.'
              : 'Olha para o meio da fila ordenada, ignorando pontas absurdas.'}
          </p>
        </div>
      </div>
    </div>
  )
}
