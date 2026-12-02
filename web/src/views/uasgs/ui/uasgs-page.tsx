import Link from 'next/link'
import { Suspense } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { lotesAtuais } from '@/entities/lote'
import { uasgsResumo } from '@/entities/ocorrencia'
import { inteiro } from '@/shared/lib/formato'
import { cn } from '@/shared/lib/utils'

export type UasgsSearchParams = Promise<{ [k: string]: string | string[] | undefined }>

export function UasgsPage({ searchParams }: { searchParams: UasgsSearchParams }) {
  return (
    <Suspense fallback={<p className="py-16 text-apoio">Carregando histórico por UASG…</p>}>
      <UasgsContent searchParams={searchParams} />
    </Suspense>
  )
}

async function UasgsContent({ searchParams }: { searchParams: UasgsSearchParams }) {
  const busca = await searchParams
  const lotes = await lotesAtuais()

  const catParam = typeof busca.categoria === 'string' ? busca.categoria : 'todas'
  const categoria =
    catParam === 'todas' || lotes.some((l) => l.categoria === catParam) ? catParam : 'todas'
  const q = typeof busca.q === 'string' && busca.q.trim() ? busca.q.trim() : null

  const uasgs = await uasgsResumo(categoria, null, q)

  const tabs = [
    { slug: 'todas', label: 'Todas' },
    ...lotes.map((l) => ({ slug: l.categoria, label: l.nome_categoria })),
  ]

  return (
    <div className="flex flex-col gap-6 pt-10 sm:pt-12">
      <div className="flex flex-col gap-2.5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
          <Link href="/" className="text-slate-500 no-underline hover:text-[#142239]">
            Explorar
          </Link>
          <span className="text-slate-400" aria-hidden="true">/</span>
          <span className="font-semibold text-[#142239]">Histórico por UASG</span>
        </nav>
        <h1 className="text-4xl font-extrabold leading-none tracking-[-1.2px] text-[#142239] sm:text-[48px]">
          Alertas por órgão (UASG)
        </h1>
        <p className="max-w-3xl text-lg text-[#47576b]">
          Alertas exibidos junto ao total de itens com referência calculável no período — para distinguir recorrência
          de volume de compras.
        </p>
      </div>

      {/* Abas de categoria */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300">
        <nav aria-label="Categoria" className="flex items-center gap-8">
          {tabs.map((tab) => {
            const ativo = tab.slug === categoria
            return (
              <Link
                key={tab.slug}
                href={`/uasgs?categoria=${tab.slug}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
                aria-current={ativo ? 'page' : undefined}
                className={cn(
                  '-mb-px border-b-[3px] pb-3.5 pt-3 text-base no-underline transition-colors',
                  ativo
                    ? 'border-[#1d4ed8] font-bold text-[#1d4ed8]'
                    : 'border-transparent font-medium text-slate-700 hover:text-[#142239]',
                )}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>
        <span className="pb-2 text-sm text-slate-600">
          {inteiro(uasgs.length)} unidades compradoras
        </span>
      </div>

      {/* Busca por órgão ou código UASG */}
      <form action="/uasgs" method="get" className="flex max-w-xl gap-2">
        <input type="hidden" name="categoria" value={categoria} />
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={q ?? ''}
            placeholder="Buscar órgão, município ou código UASG..."
            className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-[#142239] placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#142239] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1e3252]"
        >
          Filtrar
        </button>
      </form>

      {/* Tabela por UASG */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_0_rgba(0,0,0,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left">
            <caption className="sr-only">Histórico de alertas e volume de compras por UASG</caption>
            <thead>
              <tr className="border-b border-slate-200 bg-[#f8fafc] text-xs font-bold uppercase tracking-[0.5px] text-[#0f172a]">
                <th scope="col" className="px-6 py-4">Órgão / UASG</th>
                <th scope="col" className="px-6 py-4">Local</th>
                <th scope="col" className="px-6 py-4">Alertas / Com referência</th>
                <th scope="col" className="px-6 py-4">Total avaliado</th>
                <th scope="col" className="px-6 py-4">Ação</th>
              </tr>
            </thead>
            <tbody>
              {uasgs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[#47576b]">
                    Nenhuma UASG encontrada com os filtros atuais.
                  </td>
                </tr>
              ) : (
                uasgs.map((u, idx) => (
                  <tr
                    key={u.codigo_uasg}
                    className={idx > 0 ? 'border-t border-slate-100 hover:bg-slate-50/70' : 'hover:bg-slate-50/70'}
                  >
                    <td className="max-w-[360px] px-6 py-5 align-middle">
                      <div className="text-base font-bold text-[#0f172a]">
                        {u.nome_orgao ?? 'Órgão não informado'}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-slate-500">
                        UASG {u.codigo_uasg}
                      </div>
                    </td>

                    <td className="px-6 py-5 align-middle text-sm text-slate-600">
                      {[u.municipio, u.uf].filter(Boolean).join(', ') || '—'}
                    </td>

                    <td className="px-6 py-5 align-middle">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base font-bold text-[#142239]">
                          <span className={u.acima_da_referencia > 0 ? 'text-[#925000]' : ''}>
                            {inteiro(u.acima_da_referencia)}
                          </span>{' '}
                          <span className="font-normal text-slate-500">
                            de {inteiro(u.total_com_referencia)} com ref.
                          </span>
                        </span>
                        {u.acima_da_referencia > 0 && (
                          <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 font-mono text-xs font-bold text-[#9a3412]">
                            {u.taxa_alerta_pct.toFixed(1).replace('.', ',')}%
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-5 align-middle text-sm text-slate-600">
                      {inteiro(u.total_avaliados)}{' '}
                      {u.referencia_insuficiente > 0 && (
                        <span className="text-xs text-slate-500">
                          ({u.referencia_insuficiente} sem ref.)
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-5 align-middle">
                      <Link
                        href={`/ocorrencias?categoria=${categoria}&uasg=${encodeURIComponent(u.codigo_uasg)}`}
                        className="group inline-flex items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold text-[#1d4ed8] no-underline hover:underline"
                      >
                        Ver compras
                        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
