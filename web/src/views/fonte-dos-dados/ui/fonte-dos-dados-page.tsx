import Link from 'next/link'
import { Suspense } from 'react'
import { ExternalLink, FileCheck2, Fingerprint, Globe2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { LoteFonteCard, type LoteClasseItem } from '@/components/lote-fonte-card'
import { AvisoAlcance } from '@/components/aviso-alcance'
import { lotesAtuais } from '@/entities/lote'
import { data, FORA } from '@/shared/lib/formato'

export function FonteDosDadosPage() {
  return (
    <div className="flex flex-col gap-12 pt-10 sm:pt-12">
      {/* Hero */}
      <section className="max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm">
          <Link href="/" className="text-slate-500 no-underline hover:text-[#142239]">
            Explorar
          </Link>
          <span className="text-slate-400" aria-hidden="true">/</span>
          <span className="font-semibold text-[#142239]">Fonte dos dados</span>
        </nav>
        <Badge>DADOS ABERTOS · RASTREABILIDADE</Badge>
        <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-[-1.2px] text-[#142239] sm:text-[48px] sm:leading-[52px]">
          De onde vêm os números e como cada lote é auditado.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[#47576b]">
          Todos os preços exibidos no ANOMALY são públicos e extraídos diretamente das APIs oficiais do governo
          federal, sem edição manual.
        </p>
      </section>

      {/* Lotes carregados ao vivo */}
      <section aria-labelledby="t-lotes" className="flex flex-col gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2353ce]">
            Cargas ativas no banco
          </p>
          <h2 id="t-lotes" className="mt-1 text-2xl font-extrabold tracking-tight text-[#142239] sm:text-3xl">
            Lotes atualmente analisados
          </h2>
        </div>

        <Suspense fallback={<p className="text-[#47576b]">Carregando lotes…</p>}>
          <LotesGrid />
        </Suspense>
      </section>

      {/* Fontes oficiais */}
      <section aria-labelledby="t-fontes" className="flex flex-col gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2353ce]">
            Origens oficiais
          </p>
          <h2 id="t-fontes" className="mt-1 text-2xl font-extrabold tracking-tight text-[#142239] sm:text-3xl">
            Duas bases públicas conectadas
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#cfd8e5] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
            <div className="flex size-11 items-center justify-center rounded-xl bg-[#e8f1fc] text-[#2353ce]">
              <Globe2 className="size-5" />
            </div>
            <h3 className="mt-5 text-xl font-bold text-[#142239]">Dados Abertos · Compras.gov.br</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#47576b]">
              Fonte primária dos itens de compra: preço unitário, quantidade, unidade de fornecimento, órgão comprador,
              município, data e texto do objeto.
            </p>
            <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-2 font-mono text-xs text-[#142239]">
              modulo-pesquisa-preco/1_consultarMaterial
            </p>
            <a
              href="https://dadosabertos.compras.gov.br"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2353ce] no-underline hover:underline"
            >
              Acessar portal de Dados Abertos
              <ExternalLink className="size-3.5" />
            </a>
          </div>

          <div className="rounded-2xl border border-[#cfd8e5] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
            <div className="flex size-11 items-center justify-center rounded-xl bg-[#e8f1fc] text-[#2353ce]">
              <FileCheck2 className="size-5" />
            </div>
            <h3 className="mt-5 text-xl font-bold text-[#142239]">PNCP · Portal Nacional de Contratações</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#47576b]">
              Consultado na etapa de conferência de origem para validar o número de controle PNCP e gerar o link direto
              para o edital oficial. Compras anteriores à Lei 14.133/2021 podem constar apenas no Compras.gov.br.
            </p>
            <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-2 font-mono text-xs text-[#142239]">
              pncp.gov.br/app/editais/&#123;cnpj&#125;/&#123;ano&#125;/&#123;seq&#125;
            </p>
            <a
              href="https://pncp.gov.br"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2353ce] no-underline hover:underline"
            >
              Acessar PNCP
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Garantias de integridade */}
      <section className="rounded-2xl border border-[#cfd8e5] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#0d1b2a] text-white">
            <Fingerprint className="size-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#142239]">Integridade e precisão dos registros</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#47576b]">
              <li>
                Cada arquivo importado tem seu hash <code className="font-mono text-[#142239]">SHA-256</code> registrado
                no lote, junto com o JSON bruto original de cada item (<code className="font-mono text-[#142239]">jsonb</code>).
              </li>
              <li>
                Todos os cálculos estatísticos são feitos em <code className="font-mono text-[#142239]">Decimal</code> no
                Python e salvos em <code className="font-mono text-[#142239]">numeric</code> exato no PostgreSQL, sem
                arredondamento intermediário.
              </li>
              <li>
                Toda avaliação guarda a versão da regra e a lista exata de compras comparáveis usadas no cálculo.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <AvisoAlcance
        title="Dados públicos, critérios explícitos, fontes rastreáveis."
        description="Se encontrar divergência entre o valor normalizado e o documento oficial, o link do PNCP e do Compras.gov.br na página de detalhe permite conferir o registro na fonte."
      />
    </div>
  )
}

async function LotesGrid() {
  const lotes = await lotesAtuais()
  if (lotes.length === 0) {
    return <p className="text-[#47576b]">Nenhum lote carregado no momento.</p>
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {lotes.map((l, idx) => {
        const classes: LoteClasseItem[] = Object.entries(l.classes)
          .sort(([, a], [, b]) => b - a)
          .map(([k, count]) => ({
            key: k,
            label: k.startsWith('preco_')
              ? `Preço válido por ${l.unidade_comparacao}`
              : FORA[k] ?? k,
            count,
            isValida: k.startsWith('preco_'),
          }))

        return (
          <LoteFonteCard
            key={l.id}
            nomeCategoria={l.nome_categoria}
            codigoTipo={l.codigo_tipo}
            codigo={l.catmat}
            extraidoEm={data(l.extraido_em)}
            fonte={l.fonte}
            unidadeComparacao={l.unidade_comparacao}
            totalUnico={l.total_unico}
            versaoClassificacao={l.versao_classificacao}
            classes={classes}
            hrefExplorar={`/ocorrencias?categoria=${l.categoria}`}
            accent={idx === 0 ? 'dark' : 'blue'}
          />
        )
      })}
    </div>
  )
}
