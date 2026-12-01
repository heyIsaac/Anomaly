import Link from 'next/link'
import { ArrowRight, CalendarClock, Filter, Scale, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SimuladorIqr } from '@/components/simulador-iqr'
import { PassoPipeline } from '@/components/passo-pipeline'
import { ComparadorMediaIqr } from '@/components/comparador-media-iqr'
import { AvisoAlcance } from '@/components/aviso-alcance'
import { REGRA_CONSTANTS } from '@/shared/config/contracts'

export function ComoCalculamosPage() {
  return (
    <div className="flex flex-col gap-12 pt-10 sm:pt-12">
      {/* Hero editorial */}
      <section className="max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm">
          <Link href="/" className="text-slate-500 no-underline hover:text-[#142239]">
            Explorar
          </Link>
          <span className="text-slate-400" aria-hidden="true">/</span>
          <span className="font-semibold text-[#142239]">Como calculamos</span>
        </nav>
        <Badge>METODOLOGIA TRANSPARENTE · {REGRA_CONSTANTS['versao-atual']}</Badge>
        <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-[-1.2px] text-[#142239] sm:text-[48px] sm:leading-[52px]">
          Matemática simples para achar preços fora da curva.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[#47576b]">
          Sem caixa-preta nem inteligência artificial opaca: comparamos cada compra pública com compras parecidas do
          mesmo estado usando quartis (<span className="font-mono text-[#142239]">IQR</span>). Experimente abaixo.
        </p>
      </section>

      {/* Simulador interativo */}
      <section aria-labelledby="t-simulador">
        <h2 id="t-simulador" className="sr-only">Simulador interativo da regra IQR</h2>
        <SimuladorIqr />
      </section>

      {/* Pipeline visual em 4 passos */}
      <section aria-labelledby="t-passos" className="flex flex-col gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2353ce]">
            Do dado bruto ao alerta
          </p>
          <h2 id="t-passos" className="mt-1 text-2xl font-extrabold tracking-tight text-[#142239] sm:text-3xl">
            4 filtros antes de levantar qualquer bandeira
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          <PassoPipeline
            step="PASSO 01"
            title="Comparar maçãs com maçãs"
            description="Nem todo registro serve: contratos de gestão de frota, embalagens diferentes ou papel couchê ficam fora para não sujar a referência."
            example="R$/litro · R$/resma (500 fls)"
            accent="dark"
            icon={<Filter className="size-5" />}
          />
          <PassoPipeline
            step="PASSO 02"
            title="Mesmo estado, 365 dias atrás"
            description={`Olhamos apenas compras da mesma UF nos ${REGRA_CONSTANTS['janela-dias']} dias anteriores à compra avaliada. Nada de misturar estados ou datas futuras.`}
            example={`UF igual · janela ${REGRA_CONSTANTS['janela-dias']}d`}
            accent="blue"
            icon={<CalendarClock className="size-5" />}
          />
          <PassoPipeline
            step="PASSO 03"
            title="Mínimo de 10 comparáveis"
            description={`Se houver menos de ${REGRA_CONSTANTS['minimo-comparaveis']} compras comparáveis (ou IQR igual a zero), não chutamos um limite: marcamos como referência insuficiente.`}
            example={`n ≥ ${REGRA_CONSTANTS['minimo-comparaveis']} · Q3 + 1,5 × IQR`}
            accent="amber"
            icon={<Scale className="size-5" />}
          />
          <PassoPipeline
            step="PASSO 04"
            title="Conferência na origem (PNCP)"
            description="Cada item é conferido no Portal Nacional de Contratações Públicas para levar você direto ao edital e ao texto original do objeto."
            example="Compras.gov.br → PNCP"
            accent="blue"
            icon={<ShieldCheck className="size-5" />}
          />
        </div>
      </section>

      {/* Comparador Média vs Mediana */}
      <section aria-labelledby="t-media-iqr">
        <h2 id="t-media-iqr" className="sr-only">Por que Mediana e não Média</h2>
        <ComparadorMediaIqr />
      </section>

      {/* Aviso + CTA */}
      <div className="flex flex-col gap-6">
        <AvisoAlcance
          title="Estatística aponta onde olhar; humanos verificam o porquê."
          description="Um preço acima da referência pode ter explicação legítima (frete em ilha, urgência, marca específica ou erro de unidade no edital). Sempre confira o objeto e o registro original."
        />

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0d1b2a] px-6 py-7 text-white sm:px-8">
          <div>
            <h3 className="text-xl font-bold">Pronto para investigar os dados reais?</h3>
            <p className="mt-1 text-sm text-slate-300">
              Veja as compras de gasolina comum e papel A4 no Rio de Janeiro avaliadas por esta regra.
            </p>
          </div>
          <Link
            href="/ocorrencias"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#142239] no-underline transition-transform hover:-translate-y-0.5"
          >
            Explorar ocorrências
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
