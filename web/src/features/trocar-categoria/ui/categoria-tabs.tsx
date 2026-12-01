import Link from 'next/link'
import type { Lote } from '@/entities/lote'
import { cn } from '@/shared/lib/utils'

export function CategoriaTabs({
  lotes,
  categoriaAtual,
}: {
  lotes: Lote[]
  categoriaAtual: string
}) {
  const loteAtivo = lotes.find((l) => l.categoria === categoriaAtual)
  const indicador = loteAtivo
    ? `Preços por ${loteAtivo.unidade_comparacao}`
    : 'Todas as categorias'

  const tabs = [
    { slug: 'todas', label: 'Todas' },
    ...lotes.map((l) => ({ slug: l.categoria, label: l.nome_categoria })),
  ]

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300">
      <nav aria-label="Categoria" className="flex items-center gap-8">
        {tabs.map((tab) => {
          const ativo = tab.slug === categoriaAtual
          return (
            <Link
              key={tab.slug}
              href={`/ocorrencias?categoria=${tab.slug}`}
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
      <span className="pb-2 text-sm text-slate-600">{indicador}</span>
    </div>
  )
}
