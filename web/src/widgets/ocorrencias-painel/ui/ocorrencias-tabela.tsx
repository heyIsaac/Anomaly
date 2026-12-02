'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2 } from 'lucide-react'
import {
  ocorrencias,
  SeloSituacao,
  type Ocorrencia,
  type Situacao,
  type SortOcorrencias,
} from '@/entities/ocorrencia'
import { diferenca, inteiro, precoFonte, reais, unidadeCurta } from '@/shared/lib/formato'

const PAGE_SIZE = 20

export function OcorrenciasTabela({
  initialItems,
  initialTotal,
  categoria,
  situacao,
  uf,
  municipio,
  uasg,
  q,
  dataInicio,
  sort,
}: {
  initialItems: Ocorrencia[]
  initialTotal: number
  categoria: string
  situacao: Situacao | null
  uf: string | null
  municipio: string | null
  uasg: string | null
  q: string | null
  dataInicio: string | null
  sort: SortOcorrencias
}) {
  const [linhas, setLinhas] = useState<Ocorrencia[]>(initialItems)
  const [total, setTotal] = useState<number>(initialTotal)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const restantes = Math.max(0, total - linhas.length)

  async function carregarMais() {
    if (carregando || restantes === 0) return
    setCarregando(true)
    setErro(null)
    try {
      const res = await ocorrencias({
        categoria,
        situacao,
        uf,
        municipio,
        uasg,
        q,
        dataInicio,
        sort,
        limit: PAGE_SIZE,
        offset: linhas.length,
      })
      setLinhas((prev) => [...prev, ...res.items])
      setTotal(res.total)
    } catch {
      setErro('Não foi possível carregar mais ocorrências. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  if (linhas.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-[#47576b] shadow-[0_1px_3px_0_rgba(0,0,0,0.06)]">
        <p>
          Nenhuma compra encontrada com os filtros atuais{municipio ? ` em ${municipio}` : ''}.
        </p>
        <Link
          href={`/ocorrencias?categoria=${categoria}`}
          className="mt-2 inline-block font-semibold text-[#1d4ed8] no-underline hover:underline"
        >
          Limpar filtros
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_0_rgba(0,0,0,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[54rem] border-collapse text-left">
            <caption className="sr-only">Lista de ocorrências de preços em compras públicas</caption>
            <thead>
              <tr className="border-b border-slate-200 bg-[#f8fafc] text-xs font-bold uppercase tracking-[0.5px] text-[#0f172a]">
                <th scope="col" className="px-6 py-4">Compra e local</th>
                <th scope="col" className="px-6 py-4">Situação</th>
                <th scope="col" className="px-6 py-4">Preço e referência</th>
                <th scope="col" className="px-6 py-4">Comparáveis</th>
                <th scope="col" className="px-6 py-4">Ação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((o, idx) => {
                const unitShort = o.categoria === 'gasolina' ? 'L' : unidadeCurta(o.unidade_comparacao)
                const d = diferenca(o.preco_observado, o.limite)
                const isInsuficiente = o.situacao === 'referencia_insuficiente'
                const localText = [o.municipio, o.uf].filter(Boolean).join(', ')
                const subText =
                  o.categoria === 'gasolina'
                    ? localText || o.nome_orgao || '—'
                    : [o.nome_orgao, localText].filter(Boolean).join(' · ')

                return (
                  <tr
                    key={o.id_compra_item}
                    className={idx > 0 ? 'border-t border-slate-100 hover:bg-slate-50/70' : 'hover:bg-slate-50/70'}
                  >
                    <td className="max-w-[340px] px-6 py-6 align-middle">
                      <div className="text-base font-bold leading-6 text-[#0f172a]">
                        {o.nome_categoria}
                      </div>
                      <div className="mt-0.5 text-sm leading-[21px] text-slate-600">
                        {subText}
                      </div>
                    </td>

                    <td className="px-6 py-6 align-middle">
                      <SeloSituacao situacao={o.situacao} />
                    </td>

                    <td className="px-6 py-6 align-middle">
                      {isInsuficiente ? (
                        <span className="text-sm text-slate-600">Mínimo de 10 comparáveis</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <div>
                            <div className="text-[17px] font-bold leading-[21.25px] text-[#0f172a]">
                              {precoFonte(o.preco_observado)}/{unitShort}
                            </div>
                            {o.limite != null && (
                              <div className="mt-0.5 text-sm leading-[21px] text-slate-600">
                                Limite {reais(o.limite)}/{unitShort}
                              </div>
                            )}
                          </div>
                          {d != null && d > 0 && (
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#fef3c7] px-2.5 py-1 text-[13px] font-bold text-[#9a3412]">
                              <span aria-hidden="true" className="text-[10px] leading-none">▲</span>
                              +{reais(d)}/{unitShort}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-6 align-middle text-base font-medium text-[#0f172a]">
                      {o.n}
                    </td>

                    <td className="px-6 py-6 align-middle">
                      <Link
                        href={`/compras/${o.id_compra_item}`}
                        className="group inline-flex items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold text-[#1d4ed8] no-underline hover:underline"
                      >
                        {isInsuficiente ? 'Ver detalhes' : 'Ver comparação'}
                        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rodapé de paginação ("Ver mais") */}
      <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
        <p className="text-sm text-[#47576b]">
          Exibindo <span className="font-semibold text-[#142239]">{inteiro(linhas.length)}</span> de{' '}
          <span className="font-semibold text-[#142239]">{inteiro(total)}</span> ocorrências
        </p>

        {erro && <p className="text-sm text-[#925000]">{erro}</p>}

        {restantes > 0 && (
          <button
            type="button"
            onClick={carregarMais}
            disabled={carregando}
            className="inline-flex items-center gap-2 rounded-lg border border-[#cfd8e5] bg-white px-5 py-2.5 text-sm font-semibold text-[#2353ce] shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Carregando…
              </>
            ) : (
              <>Ver mais (+{inteiro(Math.min(PAGE_SIZE, restantes))})</>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
