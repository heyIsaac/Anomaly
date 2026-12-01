import { ExternalLink } from 'lucide-react'
import type { Detalhe } from '../model/types'
import { linkCompras, linkPncp } from '@/shared/lib/formato'

const AVISO: Record<Exclude<Detalhe['origem_status'], 'confirmada'>, string> = {
  ausente_no_pncp:
    'Este item não foi localizado no PNCP. Contratações anteriores à Lei 14.133 costumam estar só no Compras.gov.br.',
  nao_consultada: 'A conferência no PNCP ainda não foi feita para esta carga.',
  erro: 'A consulta ao PNCP falhou na última carga. Isso não indica que o registro não existe; a conferência será refeita na próxima carga.',
}

export function Origem({ d, catmat }: { d: Detalhe; catmat: number }) {
  const pncp = d.origem_status === 'confirmada' && d.numero_controle_pncp ? linkPncp(d.numero_controle_pncp) : null

  return (
    <div className="space-y-4">
      {pncp ? (
        <div className="rounded-lg border border-[#cfd8e5] bg-white px-4 py-3 text-sm">
          <p className="font-medium text-[#142239]">Registro localizado no PNCP</p>
          <p className="mt-0.5 text-[#47576b]">Abrir registro no PNCP.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-[#cfd8e5] bg-slate-50 px-4 py-3 text-sm text-[#47576b]">
          {AVISO[d.origem_status as keyof typeof AVISO] ?? AVISO.nao_consultada}
        </div>
      )}

      {d.numero_controle_pncp && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#47576b]">
            IDENTIFICADOR · PNCP
          </p>
          <p className="mt-1 break-all font-mono text-sm text-[#142239]">
            {d.numero_controle_pncp}
          </p>
        </div>
      )}

      <dl className="grid grid-cols-1 gap-y-2 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-6">
        <dt className="text-[#47576b]">Compra no Compras.gov.br</dt>
        <dd className="break-all font-mono text-[#142239]">{d.id_compra}</dd>
        <dt className="text-[#47576b]">Número do item</dt>
        <dd className="text-[#142239]">{d.numero_item ?? 'não informado'}</dd>
        <dt className="text-[#47576b]">UASG</dt>
        <dd className="font-mono text-[#142239]">{d.codigo_uasg}</dd>
      </dl>

      <div className="flex flex-col gap-2 pt-1">
        {pncp && (
          <a
            href={pncp}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2353ce] px-4 py-3 text-sm font-medium text-white no-underline hover:bg-[#1d4ed8]"
          >
            Abrir registro no PNCP
            <ExternalLink className="size-4" />
          </a>
        )}
        <a
          href={linkCompras(d.id_compra, catmat)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#cfd8e5] bg-white px-4 py-2.5 text-sm font-medium text-[#2353ce] no-underline hover:bg-slate-50"
        >
          Ver registro no Compras.gov.br
          <ExternalLink className="size-4" />
        </a>
      </div>
    </div>
  )
}
