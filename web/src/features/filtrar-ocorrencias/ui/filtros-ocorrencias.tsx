'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, Search, X } from 'lucide-react'
import type { FiltrosOpcoes, Situacao, SortOcorrencias } from '@/entities/ocorrencia'
import {
  FILTROS_PERIODO,
  FILTROS_SITUACAO,
  ORDENACOES,
  type PeriodoValor,
} from '../model/constants'

export function FiltrosOcorrencias({
  categoria,
  situacao,
  uf,
  municipio,
  uasg,
  q,
  periodo,
  sort,
  opcoes,
}: {
  categoria: string
  situacao: Situacao | 'todas'
  uf: string | null
  municipio: string | null
  uasg: string | null
  q: string | null
  periodo: PeriodoValor
  sort: SortOcorrencias
  opcoes: FiltrosOpcoes
}) {
  const router = useRouter()
  const [busca, setBusca] = useState(q ?? '')

  function navegar(overrides: Record<string, string | null>) {
    const estado: Record<string, string | null> = {
      categoria,
      situacao: situacao === 'todas' ? null : situacao,
      uf,
      municipio,
      uasg,
      q: busca.trim() || null,
      periodo: periodo === 'todo' ? null : periodo,
      sort: sort === 'desvio_desc' ? null : sort,
      ...overrides,
    }
    const params = new URLSearchParams()
    params.set('categoria', estado.categoria ?? categoria)
    for (const key of ['situacao', 'uf', 'municipio', 'uasg', 'q', 'periodo', 'sort']) {
      const val = estado[key]
      if (val && val !== 'todas' && val !== 'todo') {
        params.set(key, val)
      }
    }
    router.push(`/ocorrencias?${params.toString()}`)
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    navegar({ q: busca.trim() || null })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Busca textual + Ordenação */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_280px]">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2">
          <label
            htmlFor="filtro-busca"
            className="text-xs font-bold uppercase tracking-[0.6px] text-[#142239]"
          >
            BUSCAR ÓRGÃO, OBJETO OU UASG
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="filtro-busca"
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Ex.: Marinha, gasolina, papel reciclado, 160237..."
                className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-9 text-sm text-[#142239] placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none"
              />
              {busca && (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() => {
                    setBusca('')
                    navegar({ q: null })
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#142239] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e3252]"
            >
              Buscar
            </button>
          </div>
        </form>

        <SelectField
          id="filtro-sort"
          label="ORDENAR POR"
          value={sort}
          onChange={(v) => navegar({ sort: v === 'desvio_desc' ? null : v })}
        >
          {ORDENACOES.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </SelectField>
      </div>

      {/* Dropdowns: Situação, UF, Município, UASG, Data */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <SelectField
          id="filtro-situacao"
          label="SITUAÇÃO"
          value={situacao}
          onChange={(v) => navegar({ situacao: v === 'todas' ? null : v })}
        >
          {FILTROS_SITUACAO.map((f) => (
            <option key={f.valor} value={f.valor}>
              {f.rotulo}
            </option>
          ))}
        </SelectField>

        <SelectField
          id="filtro-uf"
          label="UF"
          value={uf ?? ''}
          onChange={(v) => navegar({ uf: v || null, municipio: null, uasg: null })}
        >
          <option value="">Todas as UFs</option>
          {opcoes.ufs.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </SelectField>

        <SelectField
          id="filtro-municipio"
          label="MUNICÍPIO"
          value={municipio ?? ''}
          onChange={(v) => navegar({ municipio: v || null })}
        >
          <option value="">Todos os municípios</option>
          {opcoes.municipios.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </SelectField>

        <SelectField
          id="filtro-uasg"
          label="UASG"
          value={uasg ?? ''}
          onChange={(v) => navegar({ uasg: v || null })}
        >
          <option value="">Todas as UASGs</option>
          {opcoes.uasgs.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectField>

        <SelectField
          id="filtro-periodo"
          label="DATA DA COMPRA"
          value={periodo}
          onChange={(v) => navegar({ periodo: v === 'todo' ? null : v })}
        >
          {FILTROS_PERIODO.map((p) => (
            <option key={p.valor} value={p.valor}>
              {p.rotulo}
            </option>
          ))}
        </SelectField>
      </div>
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
          className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-3 pl-3.5 pr-9 text-sm text-[#142239] focus:border-[#1d4ed8] focus:outline-none"
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
