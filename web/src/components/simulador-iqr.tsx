'use client'

import { useState } from 'react'
import { AlertTriangle, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

const PRESETS = [
  { label: 'Preço típico', preco: 6.18 },
  { label: 'Na mediana', preco: 6.28 },
  { label: 'No limite exato', preco: 7.75 },
  { label: 'Alerta (Mangaratiba)', preco: 7.99 },
  { label: 'Desvio alto', preco: 8.65 },
]

// Amostra ilustrativa fixa baseada no caso real de gasolina no RJ
const COMPARAVEIS = [5.72, 5.83, 5.89, 5.98, 6.04, 6.11, 6.18, 6.22, 6.28, 6.35, 6.42, 6.49, 6.58, 6.67, 6.79, 6.95, 7.15, 7.36]
const Q1 = 5.95
const MEDIANA = 6.28
const Q3 = 6.67
const IQR = 0.72
const LIMITE = 7.75 // 6.67 + 1.5 * 0.72

function brl(v: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v)
}

export function SimuladorIqr() {
  const [preco, setPreco] = useState(7.99)
  const [poucasCompras, setPoucasCompras] = useState(false)

  const minEscala = 5.4
  const maxEscala = 9.0
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - minEscala) / (maxEscala - minEscala)) * 100))

  const acima = !poucasCompras && preco > LIMITE
  const insuficiente = poucasCompras
  const diff = preco - LIMITE

  const pontosVisiveis = poucasCompras ? COMPARAVEIS.slice(0, 6) : COMPARAVEIS

  return (
    <div className="overflow-hidden rounded-2xl border border-[#cfd8e5] bg-white shadow-[0_2px_8px_0_rgba(20,34,57,0.04)]">
      {/* Barra superior lúdica */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-[#f8fafc] px-6 py-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#e6eeff] text-[#2353ce]">
            <Sparkles className="size-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-[#142239]">Simulador interativo da regra IQR</h3>
            <p className="text-xs text-[#47576b]">Arraste o preço observado e veja como o algoritmo decide</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPoucasCompras((v) => !v)}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
            poucasCompras
              ? 'border-[#142239] bg-[#142239] text-white'
              : 'border-slate-300 bg-white text-[#47576b] hover:border-[#142239] hover:text-[#142239]',
          )}
        >
          {poucasCompras ? 'Simulando: só 6 compras (n < 10)' : 'Simular amostra pequena (n < 10)'}
        </button>
      </div>

      <div className="p-6 sm:p-8">
        {/* Status dinâmico + Preço */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors',
                insuficiente
                  ? 'bg-slate-100 text-slate-600'
                  : acima
                    ? 'bg-[#fef3c7] text-[#9a3412]'
                    : 'bg-[#eef2ff] text-[#1e40af]',
              )}
            >
              {insuficiente ? (
                <HelpCircle className="size-6" />
              ) : acima ? (
                <AlertTriangle className="size-6" />
              ) : (
                <CheckCircle2 className="size-6" />
              )}
            </div>
            <div>
              <span
                className={cn(
                  'inline-block rounded-full px-3 py-0.5 text-xs font-bold',
                  insuficiente
                    ? 'bg-slate-200/80 text-slate-700'
                    : acima
                      ? 'bg-[#fef3c7] text-[#9a3412]'
                      : 'bg-[#eef2ff] text-[#1e40af]',
                )}
              >
                {insuficiente
                  ? 'Referência insuficiente'
                  : acima
                    ? 'Acima da referência'
                    : 'Sem alerta'}
              </span>
              <p className="mt-1.5 text-sm text-[#47576b]">
                {insuficiente
                  ? 'Com menos de 10 compras comparáveis no estado, a regra não arrisca calcular um limite.'
                  : acima
                    ? `${brl(preco)}/L passou do limite de ${brl(LIMITE)}/L (+${brl(diff)}). Acende o sinal de investigação.`
                    : preco === LIMITE
                      ? `${brl(preco)}/L igualou o limite exato (${brl(LIMITE)}/L). Igualar o limite não gera alerta.`
                      : `${brl(preco)}/L está ${brl(Math.abs(diff))} abaixo do limite de ${brl(LIMITE)}/L.`}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-left lg:text-right">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#47576b]">
              Preço simulado
            </span>
            <p className="font-mono text-3xl font-bold text-[#142239]">{brl(preco)}/L</p>
          </div>
        </div>

        {/* Régua visual animada */}
        <div className="relative mt-10 mb-6 select-none pt-8 pb-8">
          {/* Faixa Q1-Q3 */}
          {!insuficiente && (
            <div
              className="absolute top-6 h-12 rounded border border-[#2353ce] bg-[#dbeafe]/70 transition-all duration-200"
              style={{
                left: `${pct(Q1)}%`,
                width: `${pct(Q3) - pct(Q1)}%`,
              }}
            >
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-[#2353ce]">
                50% centrais (Q1–Q3)
              </span>
            </div>
          )}

          {/* Mediana */}
          {!insuficiente && (
            <div
              className="absolute top-5 h-14 w-0.5 bg-[#2353ce]"
              style={{ left: `${pct(MEDIANA)}%` }}
            />
          )}

          {/* Limite */}
          {!insuficiente && (
            <div
              className="absolute top-3 h-16 border-l-2 border-dashed border-[#434654]"
              style={{ left: `${pct(LIMITE)}%` }}
            >
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-semibold text-[#434654]">
                Limite {brl(LIMITE)}
              </span>
            </div>
          )}

          {/* Linha base */}
          <div className="relative h-12">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2 bg-slate-300" />
            {pontosVisiveis.map((v, i) => (
              <span
                key={i}
                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#47576b]/75"
                style={{ left: `${pct(v)}%` }}
              />
            ))}

            {/* Marcador observado */}
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
              style={{ left: `${pct(preco)}%` }}
            >
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-full transition-colors',
                  insuficiente
                    ? 'bg-slate-400/30'
                    : acima
                      ? 'bg-[#fb923c]/35'
                      : 'bg-[#93c5fd]/40',
                )}
              >
                <span
                  className={cn(
                    'size-4 rotate-45 rounded-[2px] transition-colors',
                    insuficiente ? 'bg-slate-600' : acima ? 'bg-[#8f4e00]' : 'bg-[#1d4ed8]',
                  )}
                />
              </span>
            </div>
          </div>

          {/* Ticks */}
          <div className="mt-2 flex justify-between font-mono text-[11px] text-[#47576b]">
            <span>R$ 5,40</span>
            <span>R$ 6,30</span>
            <span>R$ 7,20</span>
            <span>R$ 8,10</span>
            <span>R$ 9,00</span>
          </div>
        </div>

        {/* Controle deslizante + presets */}
        <div className="rounded-xl bg-slate-50 p-4">
          <input
            type="range"
            aria-label="Simular preço por litro"
            min={5.5}
            max={8.9}
            step={0.01}
            value={preco}
            onChange={(e) => setPreco(Number(e.target.value))}
            className="w-full cursor-pointer accent-[#2353ce]"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setPoucasCompras(false)
                  setPreco(p.preco)
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  Math.abs(preco - p.preco) < 0.005 && !poucasCompras
                    ? 'border-[#2353ce] bg-[#e6eeff] text-[#2353ce]'
                    : 'border-slate-200 bg-white text-[#47576b] hover:border-slate-400',
                )}
              >
                {p.label} ({brl(p.preco)})
              </button>
            ))}
          </div>
        </div>

        {/* Fórmula resumida */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#47576b]">
          <span>
            Fórmula: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[#142239]">Limite = Q3 + 1,5 × (Q3 − Q1)</code>
          </span>
          <span className="font-mono">
            {brl(Q3)} + 1,5 × {brl(IQR)} = <strong className="text-[#142239]">{brl(LIMITE)}</strong>
          </span>
        </div>
      </div>
    </div>
  )
}
