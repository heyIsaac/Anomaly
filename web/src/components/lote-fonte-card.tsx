import { Database, ExternalLink } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export type LoteClasseItem = {
  key: string
  label: string
  count: number
  isValida: boolean
}

export function LoteFonteCard({
  nomeCategoria,
  codigoTipo,
  codigo,
  extraidoEm,
  fonte,
  unidadeComparacao,
  totalUnico,
  versaoClassificacao,
  classes,
  hrefExplorar,
  accent = 'dark',
}: {
  nomeCategoria: string
  codigoTipo: string
  codigo: number
  extraidoEm: string
  fonte: string
  unidadeComparacao: string
  totalUnico: number
  versaoClassificacao: string
  classes: LoteClasseItem[]
  hrefExplorar: string
  accent?: 'dark' | 'blue'
}) {
  const validos = classes.filter((c) => c.isValida).reduce((acc, c) => acc + c.count, 0)
  const pctValidos = totalUnico > 0 ? Math.round((validos / totalUnico) * 100) : 0

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#cfd8e5] bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.03)] sm:p-8">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-11 items-center justify-center rounded-xl',
                accent === 'dark' ? 'bg-[#0d1b2a] text-white' : 'bg-[#e8f1fc] text-[#2353ce]',
              )}
            >
              <Database className="size-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#142239]">{nomeCategoria}</h3>
              <p className="font-mono text-xs text-[#47576b]">
                {codigoTipo} {codigo} · {versaoClassificacao}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-[#142239]">
            Extraído em {extraidoEm}
          </span>
        </div>

        {/* Barra de aproveitamento */}
        <div className="mt-6">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium text-[#142239]">
              {validos.toLocaleString('pt-BR')} itens comparáveis por {unidadeComparacao}
            </span>
            <span className="font-mono text-xs font-semibold text-[#2353ce]">
              {pctValidos}% de {totalUnico.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#2353ce]"
              style={{ width: `${pctValidos}%` }}
            />
          </div>
        </div>

        {/* Quebra por classe */}
        <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
          {classes.map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-4">
              <dt className={c.isValida ? 'font-medium text-[#142239]' : 'text-[#47576b]'}>
                {c.label}
              </dt>
              <dd className="font-mono font-semibold text-[#142239]">
                {c.count.toLocaleString('pt-BR')}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-[#47576b]">
        <span className="truncate font-mono">{fonte}</span>
        <a
          href={hrefExplorar}
          className="inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-[#2353ce] no-underline hover:underline"
        >
          Ver ocorrências
          <ExternalLink className="size-3.5" />
        </a>
      </div>
    </div>
  )
}
