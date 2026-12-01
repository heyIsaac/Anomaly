'use client'

import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import type { Situacao } from '@/entities/ocorrencia'
import { FILTROS_PERIODO, FILTROS_SITUACAO, type PeriodoValor } from '../model/constants'

export function FiltrosOcorrencias({
  categoria,
  situacao,
  municipio,
  periodo,
  listaMunicipios,
}: {
  categoria: string
  situacao: Situacao | 'todas'
  municipio: string | null
  periodo: PeriodoValor
  listaMunicipios: string[]
}) {
  const router = useRouter()

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams()
    params.set('categoria', categoria)
    const nextSituacao = key === 'situacao' ? value : situacao
    const nextMunicipio = key === 'municipio' ? value : (municipio ?? '')
    const nextPeriodo = key === 'periodo' ? value : periodo

    if (nextSituacao && nextSituacao !== 'todas') params.set('situacao', nextSituacao)
    if (nextMunicipio) params.set('municipio', nextMunicipio)
    if (nextPeriodo && nextPeriodo !== 'todo') params.set('periodo', nextPeriodo)

    router.push(`/ocorrencias?${params.toString()}`)
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
      <SelectField
        id="filtro-situacao"
        label="SITUAÇÃO"
        value={situacao}
        onChange={(v) => updateParam('situacao', v)}
      >
        {FILTROS_SITUACAO.map((f) => (
          <option key={f.valor} value={f.valor}>
            {f.rotulo}
          </option>
        ))}
      </SelectField>

      <SelectField
        id="filtro-municipio"
        label="MUNICÍPIO"
        value={municipio ?? ''}
        onChange={(v) => updateParam('municipio', v)}
      >
        <option value="">Todos os municípios</option>
        {listaMunicipios.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </SelectField>

      <SelectField
        id="filtro-periodo"
        label="DATA DA COMPRA"
        value={periodo}
        onChange={(v) => updateParam('periodo', v)}
      >
        {FILTROS_PERIODO.map((p) => (
          <option key={p.valor} value={p.valor}>
            {p.rotulo}
          </option>
        ))}
      </SelectField>
    </div>
  )
}

function SelectField({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-xs font-bold uppercase tracking-[0.6px] text-[#142239]"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-3.5 pl-4 pr-10 text-sm text-[#142239] focus:border-[#1d4ed8] focus:outline-none"
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
