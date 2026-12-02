import Link from 'next/link'
import { Suspense } from 'react'
import { CoberturaUfPainel } from '@/components/cobertura-uf-painel'
import { lotesAtuais } from '@/entities/lote'
import {
  coberturaPorUf,
  filtrosOpcoes,
  ocorrencias,
  type Situacao,
  type SortOcorrencias,
} from '@/entities/ocorrencia'
import { CategoriaTabs } from '@/features/trocar-categoria'
import {
  FILTROS_PERIODO,
  FILTROS_SITUACAO,
  FiltrosOcorrencias,
  ORDENACOES,
  type PeriodoValor,
} from '@/features/filtrar-ocorrencias'
import { OcorrenciasTabela } from '@/widgets/ocorrencias-painel'

export type OcorrenciasSearchParams = Promise<{ [k: string]: string | string[] | undefined }>

export function HomePage({ searchParams }: { searchParams: OcorrenciasSearchParams }) {
  return (
    <Suspense fallback={<p className="py-16 text-apoio">Carregando as ocorrências…</p>}>
      <Lista searchParams={searchParams} />
    </Suspense>
  )
}

function calcularDataInicio(baseIso: string, periodo: PeriodoValor): string | null {
  if (periodo === 'todo') return null
  const dias = periodo === '30d' ? 30 : periodo === '90d' ? 90 : 365
  const base = new Date(`${baseIso.slice(0, 10)}T00:00:00Z`)
  base.setUTCDate(base.getUTCDate() - dias)
  return base.toISOString().slice(0, 10)
}

async function Lista({ searchParams }: { searchParams: OcorrenciasSearchParams }) {
  const busca = await searchParams
  const lotes = await lotesAtuais()
  if (lotes.length === 0) {
    return (
      <p className="py-10 text-apoio">
        Nenhuma carga analisada ainda. Rode o importador com <code>uv run anomaly-import</code> e recarregue a página.
      </p>
    )
  }

  const catParam = typeof busca.categoria === 'string' ? busca.categoria : 'todas'
  const categoria =
    catParam === 'todas' || lotes.some((l) => l.categoria === catParam) ? catParam : 'todas'

  const sitParam = typeof busca.situacao === 'string' ? busca.situacao : 'todas'
  const situacao = FILTROS_SITUACAO.some((f) => f.valor === sitParam)
    ? (sitParam as Situacao | 'todas')
    : 'todas'

  const uf = typeof busca.uf === 'string' && busca.uf ? busca.uf.toUpperCase() : null
  const municipio = typeof busca.municipio === 'string' && busca.municipio ? busca.municipio : null
  const uasg = typeof busca.uasg === 'string' && busca.uasg ? busca.uasg : null
  const q = typeof busca.q === 'string' && busca.q.trim() ? busca.q.trim() : null

  const perParam = typeof busca.periodo === 'string' ? busca.periodo : 'todo'
  const periodo = FILTROS_PERIODO.some((p) => p.valor === perParam)
    ? (perParam as PeriodoValor)
    : 'todo'

  const sortParam = typeof busca.sort === 'string' ? busca.sort : 'desvio_desc'
  const sort = ORDENACOES.some((o) => o.valor === sortParam)
    ? (sortParam as SortOcorrencias)
    : 'desvio_desc'

  const lotesAtivos =
    categoria === 'todas' ? lotes : lotes.filter((l) => l.categoria === categoria)
  const dataRef = lotesAtivos[0]?.extraido_em ?? new Date().toISOString().slice(0, 10)
  const dataInicio = calcularDataInicio(dataRef, periodo)
  const situacaoFiltro = situacao === 'todas' ? null : situacao

  const [{ items: linhas, total }, opcoes, cobertura] = await Promise.all([
    ocorrencias({
      categoria,
      situacao: situacaoFiltro,
      uf,
      municipio,
      uasg,
      q,
      dataInicio,
      sort,
      limit: 20,
      offset: 0,
    }),
    filtrosOpcoes(categoria, uf),
    coberturaPorUf(categoria),
  ])

  const tableKey = `${categoria}|${situacao}|${uf ?? ''}|${municipio ?? ''}|${uasg ?? ''}|${q ?? ''}|${periodo}|${sort}`

  return (
    <div className="flex flex-col gap-6 pt-10 sm:pt-12">
      {/* Breadcrumb & Heading */}
      <div className="flex flex-col gap-2.5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
          <Link href="/" className="text-slate-500 no-underline hover:text-[#142239]">
            Explorar
          </Link>
          <span className="text-slate-400" aria-hidden="true">/</span>
          <span className="font-semibold text-[#142239]">Ocorrências</span>
        </nav>
        <h1 className="text-4xl font-extrabold leading-none tracking-[-1.2px] text-[#142239] sm:text-[48px]">
          Ocorrências
        </h1>
        <p className="text-lg text-[#47576b]">
          Compare preços de compras públicas com busca, filtros por UF/município/UASG e ordenação explícita.
        </p>
      </div>

      {/* Category Tabs */}
      <CategoriaTabs lotes={lotes} categoriaAtual={categoria} />

      {/* Cobertura por Categoria e UF */}
      <CoberturaUfPainel items={cobertura} />

      {/* Filter Dropdowns + Busca + Ordenação */}
      <FiltrosOcorrencias
        categoria={categoria}
        situacao={situacao}
        uf={uf}
        municipio={municipio}
        uasg={uasg}
        q={q}
        periodo={periodo}
        sort={sort}
        opcoes={opcoes}
      />

      {/* Data Table */}
      <OcorrenciasTabela
        key={tableKey}
        initialItems={linhas}
        initialTotal={total}
        categoria={categoria}
        situacao={situacaoFiltro}
        uf={uf}
        municipio={municipio}
        uasg={uasg}
        q={q}
        dataInicio={dataInicio}
        sort={sort}
      />
    </div>
  )
}
