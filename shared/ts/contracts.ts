import anomalyConstants from '../constants/anomaly.json'

export type Situacao = keyof typeof anomalyConstants.situacoes
export type OrigemStatus = (typeof anomalyConstants)['origem-status'][number]
export type ClasseFora = keyof typeof anomalyConstants.classes.fora
export type ClasseValida = (typeof anomalyConstants.classes.validas)[number]
export type Classe = ClasseValida | ClasseFora

export type Lote = {
  id: number
  categoria: string
  nome_categoria: string
  unidade_comparacao: string
  codigo_tipo: string
  fonte: string
  catmat: number
  extraido_em: string
  carregado_em: string | Date
  total_unico: number
  versao_classificacao: string
  classes: Record<string, number>
}

export type Ocorrencia = {
  id_compra_item: string
  lote_id: number
  categoria: string
  nome_categoria: string
  unidade_comparacao: string
  data_compra: string | null
  uf: string | null
  municipio: string | null
  nome_orgao: string | null
  preco_observado: string
  limite: string | null
  situacao: Situacao
  n: number
  desvio_percentual: number | null
}

export type Detalhe = Ocorrencia & {
  avaliacao_id: number
  catmat: number
  unidade: string | null
  preco_unitario: string
  capacidade: number | null
  id_compra: string
  codigo_uasg: string
  numero_item: number | null
  quantidade: string
  objeto: string
  criterio: string | null
  pistas_revisao: string[]
  origem_status: OrigemStatus
  numero_controle_pncp: string | null
  versao_regra: string
  grupo: string
  janela_inicio: string
  janela_fim: string
  minimo: number
  q1: string | null
  mediana: string | null
  q3: string | null
  iqr: string | null
  motivo: string | null
}

export type Comparavel = {
  id_compra_item: string
  data_compra: string | null
  municipio: string | null
  nome_orgao: string | null
  preco_unitario: string
}

export type SerieMensalItem = {
  mes: string
  q1: number
  mediana: number
  q3: number
  n: number
}

export type CompraDetalheResponse = {
  detalhe: Detalhe
  lote: Lote
  comparaveis: Comparavel[]
  serie_mensal: SerieMensalItem[]
}

export type Contagens = Record<Situacao, number>

export type SortOcorrencias =
  | 'desvio_desc'
  | 'preco_desc'
  | 'preco_asc'
  | 'data_desc'
  | 'data_asc'

export type FiltrosOpcoes = {
  ufs: string[]
  municipios: string[]
  uasgs: string[]
}

export type CoberturaItem = {
  categoria: string
  nome_categoria: string
  uf: string
  total_avaliados: number
  acima_da_referencia: number
  sem_alerta: number
  referencia_insuficiente: number
  pct_insuficiente: number
}

export type UasgResumo = {
  codigo_uasg: string
  nome_orgao: string | null
  uf: string | null
  municipio: string | null
  total_avaliados: number
  total_com_referencia: number
  acima_da_referencia: number
  sem_alerta: number
  referencia_insuficiente: number
  taxa_alerta_pct: number
}
