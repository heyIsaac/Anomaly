import type { CoberturaItem } from '@/shared/config/contracts'

export function CoberturaUfPainel({ items }: { items: CoberturaItem[] }) {
  if (items.length === 0) return null

  return (
    <details className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]" open>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-[#142239]">
        <span>Cobertura por categoria e UF ({items.length} {items.length === 1 ? 'recorte' : 'recortes'})</span>
        <span className="text-xs font-normal text-[#47576b]">
          Inclui proporção de itens com referência insuficiente
        </span>
      </summary>

      <div className="grid grid-cols-1 gap-4 border-t border-slate-100 p-5 md:grid-cols-2">
        {items.map((item) => {
          const pctInsuf = item.pct_insuficiente
          const pctCoberto = Math.max(0, Math.round((100 - pctInsuf) * 10) / 10)

          return (
            <div
              key={`${item.categoria}-${item.uf}`}
              className="flex flex-col gap-3 rounded-lg border border-slate-200/80 bg-[#f8fafc] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#0d1b2a] px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {item.uf}
                  </span>
                  <span className="text-sm font-bold text-[#142239]">{item.nome_categoria}</span>
                </div>
                <span className="font-mono text-xs text-[#47576b]">
                  {item.total_avaliados.toLocaleString('pt-BR')} avaliadas
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#2353ce]"
                  style={{ width: `${pctCoberto}%` }}
                  title={`${pctCoberto}% com referência válida`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#47576b]">
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <span>
                    <strong className="text-[#925000]">{item.acima_da_referencia}</strong> acima
                  </span>
                  <span>
                    <strong className="text-[#142239]">{item.sem_alerta}</strong> sem alerta
                  </span>
                  <span>
                    <strong className="text-slate-700">{item.referencia_insuficiente}</strong> insuficientes
                  </span>
                </div>
                <span className="font-mono font-medium text-slate-700">
                  {pctInsuf.toFixed(1).replace('.', ',')}% sem ref.
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </details>
  )
}
