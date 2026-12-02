import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { SeloSituacao } from '@/entities/ocorrencia'
import { compraDetalhe, Origem, Regua } from '@/entities/compra'
import { AcoesDossie } from '@/components/acoes-dossie'
import { EvolucaoChart, type EvolucaoPoint } from '@/components/evolucao-chart'
import { RankingChart, type RankingPoint } from '@/components/ranking-chart'
import { AvisoAlcance } from '@/components/aviso-alcance'
import { ComparaveisTabela } from '@/widgets/compra-evidencia'
import { API_ENDPOINTS } from '@/shared/config/contracts'
import { data, inteiro, linkPncp, precoFonte, quantidadeComprada, reais, unidadeCurta } from '@/shared/lib/formato'

export type CompraParams = Promise<{ id: string }>

const MESES_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function formatarMesLabel(ym: string) {
  const [ano, mes] = ym.split('-')
  const idx = Number(mes) - 1
  const nome = MESES_PT[idx] ?? mes
  return `${nome}/${ano.slice(2)}`
}

export function CompraDetalhePage({ params }: { params: CompraParams }) {
  return (
    <div className="pt-8">
      <div className="print:hidden">
        <Link
          href="/ocorrencias"
          className="inline-flex items-center gap-2 rounded-lg border border-[#cfd8e5] bg-white px-4 py-2.5 text-sm font-medium text-[#2353ce] no-underline hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" />
          Voltar às ocorrências
        </Link>
      </div>
      <Suspense fallback={<p className="py-10 text-apoio">Carregando a compra…</p>}>
        <Conteudo params={params} />
      </Suspense>
    </div>
  )
}

function veredito(
  precoText: string,
  limiteText: string | null,
  diff: number | null,
  unitShort: string,
  sit: string,
  n: number,
  minimo: number,
  motivo: string | null,
) {
  if (sit === 'acima_da_referencia' && limiteText != null && diff != null) {
    return `${precoText}/${unitShort} está ${reais(diff)}/${unitShort} acima do limite de ${limiteText}/${unitShort}.`
  }
  if (sit === 'sem_alerta' && limiteText != null && diff != null) {
    return `${precoText}/${unitShort} está ${reais(Math.abs(diff))}/${unitShort} abaixo do limite de ${limiteText}/${unitShort}.`
  }
  return motivo?.startsWith('IQR')
    ? 'As compras de referência têm todas o mesmo preço, então não há dispersão para calcular um limite.'
    : n === 0
      ? `Nenhuma compra do mesmo estado no período; a regra pede pelo menos ${minimo}.`
      : `Só ${inteiro(n)} ${n === 1 ? 'compra' : 'compras'} do mesmo estado no período; a regra pede pelo menos ${minimo}.`
}

async function Conteudo({ params }: { params: CompraParams }) {
  const { id } = await params
  const res = await compraDetalhe(id)
  if (!res) notFound()
  const { detalhe: d, lote, comparaveis: refs, serie_mensal: serieMensal } = res

  const unidade = lote.unidade_comparacao
  const unitShort = lote.categoria === 'gasolina' ? 'L' : unidadeCurta(unidade)
  const capacidade = d.capacidade && d.capacidade > 0 ? d.capacidade : null
  const preco = Number(d.preco_observado)
  const limite = d.limite != null ? Number(d.limite) : null
  const diff = limite != null ? preco - limite : null
  const acima = d.situacao === 'acima_da_referencia'
  const [, uf] = d.grupo.split(':')
  const localTitulo = d.municipio ?? d.nome_orgao ?? uf ?? 'RJ'
  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000'
  const csvHref = `${apiBase}${API_ENDPOINTS['compra-comparaveis-csv'](d.id_compra_item)}`
  const pncpUrl = d.origem_status === 'confirmada' && d.numero_controle_pncp ? linkPncp(d.numero_controle_pncp) : null

  const evolucaoData: EvolucaoPoint[] = serieMensal.map((s) => ({
    mesLabel: formatarMesLabel(s.mes),
    faixa: [s.q1, s.q3],
    mediana: s.mediana,
    q1: s.q1,
    q3: s.q3,
    n: s.n,
  }))

  const rankingItems: RankingPoint[] = []
  if (refs.length > 0) {
    const topRefs = refs.slice(0, 8)
    rankingItems.push({
      id: `obs-${d.id_compra_item}`,
      label: d.municipio ?? 'Observado',
      preco,
      precoText: precoFonte(d.preco_observado),
      tipo: 'observado',
    })
    for (const r of topRefs) {
      rankingItems.push({
        id: r.id_compra_item,
        label: r.municipio ?? r.nome_orgao ?? 'Comparável',
        preco: Number(r.preco_unitario),
        precoText: precoFonte(r.preco_unitario),
        tipo: 'comparavel',
      })
    }
    if (d.mediana != null) {
      rankingItems.push({
        id: 'mediana-grupo',
        label: 'Mediana do grupo',
        preco: Number(d.mediana),
        precoText: reais(d.mediana),
        tipo: 'mediana',
      })
    }
    rankingItems.sort((a, b) => b.preco - a.preco)
  }

  return (
    <article className="mt-8 flex flex-col gap-10">
      {/* Título, localização e ações de dossiê */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold leading-tight text-[#142239] sm:text-[32px] sm:leading-[40px]">
            {lote.nome_categoria} em {localTitulo}
          </h1>
          <p className="mt-1.5 text-base text-[#47576b]">
            {[d.municipio, d.uf ?? uf].filter(Boolean).join('/')} · preço por {unidade} · compra de {data(d.data_compra)} (
            {quantidadeComprada(lote.categoria, Number(d.quantidade), capacidade)})
          </p>
        </div>
        <AcoesDossie csvHref={csvHref} hasComparaveis={refs.length > 0} />
      </header>

      {/* Ficha técnica do dossiê (visível na tela e na versão imprimível) */}
      <section aria-label="Metadados do dossiê" className="rounded-lg border border-slate-200 bg-[#f8fafc] px-5 py-4 text-xs">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#47576b]">Lote</dt>
            <dd className="mt-0.5 font-mono font-medium text-[#142239]">#{lote.id} ({data(lote.extraido_em)})</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#47576b]">Regra</dt>
            <dd className="mt-0.5 font-mono font-medium text-[#142239]">{d.versao_regra}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#47576b]">Unidade</dt>
            <dd className="mt-0.5 font-medium text-[#142239]">{unidade}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#47576b]">Janela (365d)</dt>
            <dd className="mt-0.5 font-mono font-medium text-[#142239]">{data(d.janela_inicio)} a {data(d.janela_fim)}</dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#47576b]">Limite</dt>
            <dd className="mt-0.5 font-mono font-medium text-[#142239]">
              {limite != null ? `${reais(limite)}/${unitShort}` : 'sem limite'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold uppercase tracking-wider text-[#47576b]">UASG / PNCP</dt>
            <dd className="mt-0.5 font-mono font-medium text-[#142239]">
              <Link href={`/ocorrencias?uasg=${encodeURIComponent(d.codigo_uasg)}`} className="text-[#2353ce] no-underline hover:underline">
                {d.codigo_uasg}
              </Link>
              {pncpUrl && (
                <span className="block truncate text-[11px] text-[#47576b]">{pncpUrl}</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Resumo da comparação */}
      <section className="flex flex-col gap-6 rounded border border-[#cfd8e5] bg-white p-6 sm:p-8">
        <div>
          <SeloSituacao situacao={d.situacao} />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-8">
          <div>
            <p className="text-[13px] uppercase tracking-wide text-[#47576b]">PREÇO OBSERVADO</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight text-[#142239] sm:text-[48px] sm:leading-[56px]">
              {precoFonte(d.preco_observado)}
            </p>
            <p className="mt-1 text-sm text-[#47576b]">por {unidade}</p>
            {capacidade != null && Number(d.preco_unitario) !== Number(d.preco_observado) && (
              <p className="mt-1 text-xs text-[#47576b]">
                Registrado: {precoFonte(d.preco_unitario)} por pacote de {inteiro(capacidade)} folhas
              </p>
            )}
          </div>

          <div>
            <p className="text-[13px] text-[#47576b]">Limite de referência</p>
            <p className="mt-1 text-3xl font-semibold text-[#142239] sm:text-[32px] sm:leading-[40px]">
              {limite != null ? reais(limite) : 'sem limite'}
            </p>
            {limite != null && <p className="mt-1 text-[13px] text-[#47576b]">R$/{unitShort}</p>}
          </div>

          <div>
            <p className="text-[13px] text-[#47576b]">
              {diff != null && diff > 0 ? 'Acima do limite' : 'Em relação ao limite'}
            </p>
            <p
              className={`mt-1 text-3xl font-semibold sm:text-[32px] sm:leading-[40px] ${
                acima ? 'text-[#925000]' : 'text-[#142239]'
              }`}
            >
              {diff != null ? `${diff > 0 ? '+' : '−'}${reais(Math.abs(diff))}` : '—'}
            </p>
            {diff != null && <p className="mt-1 text-[13px] text-[#47576b]">R$/{unitShort}</p>}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 text-sm text-[#142239]">
          {veredito(
            precoFonte(d.preco_observado),
            limite != null ? reais(limite) : null,
            diff,
            unitShort,
            d.situacao,
            d.n,
            d.minimo,
            d.motivo,
          )}
        </div>
      </section>

      {/* 01 · Entenda a referência */}
      <section aria-labelledby="t-regua" className="flex flex-col gap-4">
        <p id="t-regua" className="text-xs font-semibold uppercase tracking-wider text-[#2353ce]">
          01 / Entenda a referência
        </p>

        <div className="rounded-lg bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
          {refs.length > 0 ? (
            <Regua
              precos={refs.map((r) => Number(r.preco_unitario))}
              observado={preco}
              q1={d.q1 != null ? Number(d.q1) : null}
              mediana={d.mediana != null ? Number(d.mediana) : null}
              q3={d.q3 != null ? Number(d.q3) : null}
              limite={limite}
              acima={acima}
              unitShort={unitShort}
              observadoLabel={`Preço observado (${localTitulo})`}
            />
          ) : (
            <p className="text-[#47576b]">Nenhuma compra do {uf} nesse período para comparar.</p>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-6 pt-2 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#47576b]">GRUPO</dt>
            <dd className="mt-1 text-sm font-medium text-[#142239]">
              {inteiro(d.n)} compras comparáveis
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#47576b]">
              PRODUTO E UNIDADE
            </dt>
            <dd className="mt-1 text-sm font-medium text-[#142239]">
              {lote.nome_categoria}
              <span className="block text-[#47576b]">Reais por {unidade}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#47576b]">RECORTE</dt>
            <dd className="mt-1 text-sm font-medium text-[#142239]">
              {uf === 'RJ' ? 'Rio de Janeiro' : uf}
              <span className="block text-[#47576b]">
                {data(d.janela_inicio)} a {data(d.janela_fim)}
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* 01 / Veja o contexto */}
      {(evolucaoData.length > 0 || rankingItems.length > 0) && (
        <section aria-labelledby="t-contexto-charts" className="flex flex-col gap-4">
          <p id="t-contexto-charts" className="text-xs font-semibold uppercase tracking-wider text-[#2353ce]">
            01 / Veja o contexto
          </p>
          <EvolucaoChart
            data={evolucaoData}
            unitShort={unitShort}
            totalComparaveis={d.n}
            limite={limite}
            observado={preco}
            observadoLabel={`Preço observado (${localTitulo})`}
          />
          <RankingChart
            title={`${localTitulo} frente às compras comparáveis (R$/${unitShort})`}
            subtitle={`Top ${Math.min(8, refs.length)} de ${inteiro(d.n)} compras · ordenado por preço`}
            data={rankingItems}
            limite={limite}
            limiteText={limite != null ? reais(limite) : null}
            observadoLabel={`Preço observado (${localTitulo})`}
          />
        </section>
      )}

      <hr className="border-slate-200" />

      {/* 02 · Contexto da compra + O que foi contratado + Origem */}
      <section aria-labelledby="t-objeto" className="grid grid-cols-1 gap-10 lg:grid-cols-[3fr_2fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2353ce]">
            02 / Contexto da compra
          </p>
          <h2 id="t-objeto" className="mt-3 text-xl font-bold text-[#142239]">
            O que foi contratado
          </h2>
          <p className="mt-1 text-sm text-[#47576b]">Texto do registro de origem</p>
          <blockquote className="mt-4 max-w-[68ch] border-l-2 border-[#142239] pl-5 font-fonte text-[1.125rem] leading-[1.7] text-[#142239]">
            {d.objeto}
          </blockquote>
          {d.pistas_revisao.length > 0 && (
            <p className="mt-4 text-sm text-[#47576b]">
              Pontos a conferir no registro: {d.pistas_revisao.join('; ')}.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-[#cfd8e5] bg-white p-6">
          <h2 className="text-xl font-bold text-[#142239]">Confira o registro original</h2>
          <div className="mt-4">
            <Origem d={d} catmat={d.catmat} />
          </div>
        </div>
      </section>

      <hr className="border-slate-200" />

      {/* Como calculamos */}
      <section aria-labelledby="t-calculo" className="rounded-lg bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
        <h2 id="t-calculo" className="text-xl font-semibold text-[#142239]">
          Como calculamos
        </h2>
        <p className="mt-2 text-sm text-[#47576b]">
          O intervalo interquartil (IQR) mede a dispersão dos 50% centrais das compras comparáveis (entre Q1 e Q3). O
          limite superior é calculado como <span className="font-mono font-medium text-[#142239]">Q3 + 1,5 × IQR</span>.
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <StatCard label="Q1 (25%)" value={d.q1 ? `${reais(d.q1)}/${unitShort}` : '—'} />
          <StatCard label="Mediana (50%)" value={d.mediana ? `${reais(d.mediana)}/${unitShort}` : '—'} />
          <StatCard label="Q3 (75%)" value={d.q3 ? `${reais(d.q3)}/${unitShort}` : '—'} />
          <StatCard label="IQR (Q3 − Q1)" value={d.iqr ? `${reais(d.iqr)}/${unitShort}` : '—'} />
          <StatCard
            label="Limite superior"
            value={limite != null ? `${reais(limite)}/${unitShort}` : 'sem limite'}
            highlight
          />
        </dl>
      </section>

      {refs.length > 0 && (
        <section aria-labelledby="t-refs">
          <h2 id="t-refs" className="text-lg font-semibold text-[#142239]">
            As {inteiro(refs.length)} compras usadas na referência
          </h2>
          {refs.length > 12 && (
            <p className="mt-1 text-sm text-[#47576b]">
              As 10 de maior preço por {unidade}. As demais ficam logo abaixo.
            </p>
          )}
          <ComparaveisTabela refs={refs.length > 12 ? refs.slice(0, 10) : refs} unidade={unidade} />
          {refs.length > 12 && (
            <details className="mt-4">
              <summary className="cursor-pointer font-medium text-[#2353ce]">
                Mostrar as outras {inteiro(refs.length - 10)} compras
              </summary>
              <ComparaveisTabela refs={refs.slice(10)} unidade={unidade} />
            </details>
          )}
        </section>
      )}

      <AvisoAlcance
        title="Acima da referência é um convite à investigação."
        description="O sinal estatístico não comprova irregularidade. Uma conclusão sobre a compra exige evidência documental e análise do contexto."
      />
    </article>
  )
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-md p-4 ${
        highlight ? 'bg-[#e6eeff]' : 'bg-slate-50'
      }`}
    >
      <dt className="text-xs font-medium text-[#47576b]">{label}</dt>
      <dd className="mt-1.5 font-mono text-base font-bold text-[#142239]">{value}</dd>
    </div>
  )
}
