import anomalyConstants from '../constants/anomaly.json'

const prefix = anomalyConstants.api.prefix
const endpoints = anomalyConstants.api.endpoints

export const API_ENDPOINTS = {
  health: `${prefix}${endpoints.health}`,
  lotes: `${prefix}${endpoints.lotes}`,
  'lote-contagens': (loteId: number) => `${prefix}${endpoints['lote-contagens'].replace('{lote_id}', String(loteId))}`,
  'lote-municipios': (loteId: number) => `${prefix}${endpoints['lote-municipios'].replace('{lote_id}', String(loteId))}`,
  ocorrencias: `${prefix}${endpoints.ocorrencias}`,
  'compra-detalhe': (idCompraItem: string) =>
    `${prefix}${endpoints['compra-detalhe'].replace('{id_compra_item}', encodeURIComponent(idCompraItem))}`,
} as const

export const SITUACAO_LABELS = Object.fromEntries(
  Object.entries(anomalyConstants.situacoes).map(([k, v]) => [k, v.label]),
) as Record<keyof typeof anomalyConstants.situacoes, string>

export const CLASSES_FORA_LABELS = anomalyConstants.classes.fora
export const REGRA_CONSTANTS = anomalyConstants.regra
