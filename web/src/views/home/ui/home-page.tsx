import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CategoriaCard } from '@/components/categoria-card'
import { AlertaRow } from '@/components/alerta-row'
import { ExcessoChart, type ExcessoChartItem } from '@/components/excesso-chart'
import { AvisoAlcance } from '@/components/aviso-alcance'
import { destaques, type Ocorrencia } from '@/entities/ocorrencia'
import { diferenca, precoFonte, reais, unidadeCurta } from '@/shared/lib/formato'

export function HomePage() {
  return (
    <Suspense fallback={<p className="py-16 text-apoio">Carregando painel…</p>}>
      <HomeContent />
    </Suspense>
  )
}

async function HomeContent() {
  const alertas = await destaques(4)

  const chartItems: ExcessoChartItem[] = alertas
    .filter((a): a is Ocorrencia & { desvio_percentual: number; limite: string } =>
      a.desvio_percentual != null && a.limite != null,
    )
    .sort((a, b) => b.desvio_percentual - a.desvio_percentual)
    .map((a) => {
      const diff = diferenca(a.preco_observado, a.limite) ?? 0
      const unitShort = a.categoria === 'gasolina' ? 'L' : unidadeCurta(a.unidade_comparacao)
      const labelTitle = a.categoria === 'gasolina' ? 'Gasolina' : 'Papel A4'
      const local = a.municipio ?? a.nome_orgao ?? 'RJ'
      return {
        id: a.id_compra_item,
        label: `${labelTitle} · ${local}`,
        percent: a.desvio_percentual,
        percentText: `+${a.desvio_percentual.toFixed(1).replace('.', ',')}%`,
        detailText: `+${reais(diff)}/${unitShort} · ${precoFonte(a.preco_observado)} vs. limite ${reais(a.limite)}`,
      }
    })

  return (
    <div className="flex flex-col gap-10 pt-10 sm:pt-12">
      {/* Hero */}
      <section className="max-w-[540px]">
        <Badge>EXPLORAÇÃO / COMPRAS PÚBLICAS</Badge>
        <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-[-1.2px] text-[#142239] sm:text-[48px] sm:leading-[52px] sm:tracking-[-1.38px]">
          Existe algo estranho nesses dados?
        </h1>
        <p className="mt-3 text-lg tracking-[-0.4px] text-[#47576b] sm:text-[20px] sm:leading-[30px]">
          Investigue preços em compras públicas.
        </p>
      </section>

      {/* Bento Grid de Categorias */}
      <section aria-labelledby="t-investigar" className="flex flex-col gap-4">
        <h2 id="t-investigar" className="text-[24px] font-extrabold tracking-[-0.6px] text-[#142239] sm:text-[26px] sm:leading-9">
          O que você quer investigar?
        </h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <CategoriaCard
            variant="dark"
            title="Gasolina comum"
            subtitle="Compare preços por litro"
            ctaLabel="Explorar gasolina"
            href="/ocorrencias?categoria=gasolina"
            className="lg:col-span-7"
          />
          <CategoriaCard
            variant="light"
            title="Papel A4"
            subtitle="Compare preços por resma de 500 folhas"
            ctaLabel="Explorar papel A4"
            href="/ocorrencias?categoria=papel-a4"
            className="lg:col-span-5"
            illustration={
              <div className="pointer-events-none absolute -right-6 -bottom-6 h-[220px] w-[250px] opacity-95">
                <Image
                  src="/assets/papel-a4-isometric.svg"
                  alt=""
                  width={270}
                  height={230}
                  className="size-full object-contain"
                />
              </div>
            }
          />
        </div>
      </section>

      {/* Alertas da amostra */}
      <section aria-labelledby="t-alertas" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="t-alertas" className="text-[24px] font-extrabold tracking-[-0.6px] text-[#142239] sm:text-[26px] sm:leading-9">
            Alertas da amostra
          </h2>
          <Link
            href="/ocorrencias"
            className="group inline-flex items-center gap-2 text-[15px] font-semibold text-[#2353ce] no-underline hover:underline"
          >
            Ver todas as ocorrências
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <Card className="overflow-hidden">
          {alertas.length === 0 ? (
            <p className="p-8 text-[#47576b]">
              Nenhum alerta encontrado na amostra atual.{' '}
              <Link href="/ocorrencias" className="text-[#2353ce]">Ver todas as ocorrências</Link>.
            </p>
          ) : (
            alertas.map((a, idx) => {
              const diff = diferenca(a.preco_observado, a.limite) ?? 0
              const unitShort = a.categoria === 'gasolina' ? 'L' : unidadeCurta(a.unidade_comparacao)
              const subtitle =
                a.categoria === 'gasolina'
                  ? `${a.municipio ?? 'Município não informado'}, ${a.uf ?? 'RJ'}`
                  : `${a.nome_orgao ?? 'Órgão'} • ${a.municipio ?? 'RJ'}, ${a.uf ?? 'RJ'}`
              return (
                <AlertaRow
                  key={a.id_compra_item}
                  icon={a.categoria === 'gasolina' ? 'fuel' : 'paper'}
                  title={a.categoria === 'gasolina' ? 'Gasolina comum' : 'Papel A4'}
                  subtitle={subtitle}
                  deltaText={`+${reais(diff)}/${unitShort}`}
                  detailText={`${precoFonte(a.preco_observado)}/${unitShort} • limite ${a.limite ? reais(a.limite) : '—'}/${unitShort}`}
                  comparablesCount={a.n}
                  href={`/compras/${a.id_compra_item}`}
                  bordered={idx > 0}
                />
              )
            })
          )}
        </Card>
      </section>

      {/* Gráfico · Excesso sobre o limite */}
      <ExcessoChart items={chartItems} />

      {/* Alcance do alerta */}
      <AvisoAlcance
        title="Acima da referência não significa irregularidade."
        description="O alerta é um convite à revisão estatística. Confira a unidade, o objeto, os critérios do grupo e o registro original."
      />
    </div>
  )
}
