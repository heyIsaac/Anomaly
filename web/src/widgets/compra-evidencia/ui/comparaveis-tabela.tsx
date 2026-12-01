import type { Comparavel } from '@/entities/compra'
import { data, precoFonte, unidadeCurta } from '@/shared/lib/formato'

export function ComparaveisTabela({ refs, unidade }: { refs: Comparavel[]; unidade: string }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left text-[0.9375rem]">
        <thead className="text-sm text-apoio">
          <tr className="border-b border-fio">
            <th scope="col" className="py-2 pr-4 font-medium">Data</th>
            <th scope="col" className="py-2 pr-4 font-medium">Comprador</th>
            <th scope="col" className="py-2 text-right font-medium">Preço por {unidadeCurta(unidade)}</th>
          </tr>
        </thead>
        <tbody>
          {refs.map((r) => (
            <tr key={r.id_compra_item} className="border-b border-fio/70">
              <td className="py-2 pr-4 whitespace-nowrap text-apoio">{data(r.data_compra)}</td>
              <td className="py-2 pr-4">{r.nome_orgao}, {r.municipio}</td>
              <td className="py-2 text-right font-medium">{precoFonte(r.preco_unitario)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
