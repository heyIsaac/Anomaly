import type { Situacao } from '../model/types'
import { SITUACAO } from '@/shared/lib/formato'

const estilo: Record<Situacao, string> = {
  acima_da_referencia: 'bg-[#fef3c7] text-[#9a3412]',
  sem_alerta: 'bg-[#eef2ff] text-[#1e40af]',
  referencia_insuficiente: 'bg-slate-200/80 text-slate-700',
}

export function SeloSituacao({ situacao }: { situacao: Situacao }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold leading-[19.5px] ${estilo[situacao]}`}>
      {SITUACAO[situacao]}
    </span>
  )
}
