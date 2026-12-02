import type { Situacao, SortOcorrencias } from '@/entities/ocorrencia'
import { SITUACAO } from '@/shared/lib/formato'

export const FILTROS_SITUACAO: { valor: Situacao | 'todas'; rotulo: string }[] = [
  { valor: 'todas', rotulo: 'Todas as situações' },
  { valor: 'acima_da_referencia', rotulo: SITUACAO.acima_da_referencia },
  { valor: 'sem_alerta', rotulo: SITUACAO.sem_alerta },
  { valor: 'referencia_insuficiente', rotulo: SITUACAO.referencia_insuficiente },
]

export const FILTROS_PERIODO = [
  { valor: 'todo', rotulo: 'Todo o período' },
  { valor: '30d', rotulo: 'Últimos 30 dias' },
  { valor: '90d', rotulo: 'Últimos 90 dias' },
  { valor: '365d', rotulo: 'Últimos 12 meses' },
] as const

export type PeriodoValor = (typeof FILTROS_PERIODO)[number]['valor']

export const ORDENACOES: { valor: SortOcorrencias; rotulo: string }[] = [
  { valor: 'desvio_desc', rotulo: 'Maior desvio sobre o limite' },
  { valor: 'preco_desc', rotulo: 'Maior preço' },
  { valor: 'preco_asc', rotulo: 'Menor preço' },
  { valor: 'data_desc', rotulo: 'Mais recentes' },
  { valor: 'data_asc', rotulo: 'Mais antigas' },
]
