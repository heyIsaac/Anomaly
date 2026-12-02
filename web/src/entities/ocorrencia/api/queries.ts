import { apiFetch, apiFetchWithTotal } from '@/shared/api/client'
import { API_ENDPOINTS } from '@/shared/config/contracts'
import type {
  CoberturaItem,
  Contagens,
  FiltrosOpcoes,
  Ocorrencia,
  Situacao,
  SortOcorrencias,
  UasgResumo,
} from '../model/types'

export async function contagens(loteId: number): Promise<Contagens> {
  return apiFetch<Contagens>(API_ENDPOINTS['lote-contagens'](loteId))
}

export async function municipios(loteIds: number | number[]): Promise<string[]> {
  const ids = Array.isArray(loteIds) ? loteIds : [loteIds]
  if (ids.length === 0) return []
  const lists = await Promise.all(ids.map((id) => apiFetch<string[]>(API_ENDPOINTS['lote-municipios'](id))))
  return Array.from(new Set(lists.flat())).sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export async function filtrosOpcoes(
  categoria: string,
  uf?: string | null,
): Promise<FiltrosOpcoes> {
  const params = new URLSearchParams({ categoria })
  if (uf) params.set('uf', uf)
  return apiFetch<FiltrosOpcoes>(`${API_ENDPOINTS['ocorrencias-filtros']}?${params.toString()}`)
}

export async function coberturaPorUf(categoria?: string): Promise<CoberturaItem[]> {
  const params = new URLSearchParams()
  if (categoria && categoria !== 'todas') params.set('categoria', categoria)
  const qs = params.toString()
  return apiFetch<CoberturaItem[]>(`${API_ENDPOINTS.cobertura}${qs ? `?${qs}` : ''}`)
}

export async function uasgsResumo(
  categoria?: string,
  uf?: string | null,
  q?: string | null,
): Promise<UasgResumo[]> {
  const params = new URLSearchParams()
  if (categoria && categoria !== 'todas') params.set('categoria', categoria)
  if (uf) params.set('uf', uf)
  if (q) params.set('q', q)
  const qs = params.toString()
  return apiFetch<UasgResumo[]>(`${API_ENDPOINTS.uasgs}${qs ? `?${qs}` : ''}`)
}

export type OcorrenciasQuery = {
  categoria: string
  situacao?: Situacao | null
  uf?: string | null
  municipio?: string | null
  uasg?: string | null
  q?: string | null
  dataInicio?: string | null
  dataFim?: string | null
  sort?: SortOcorrencias
  limit?: number
  offset?: number
}

export async function ocorrencias({
  categoria,
  situacao = null,
  uf = null,
  municipio = null,
  uasg = null,
  q = null,
  dataInicio = null,
  dataFim = null,
  sort = 'desvio_desc',
  limit = 20,
  offset = 0,
}: OcorrenciasQuery): Promise<{ items: Ocorrencia[]; total: number }> {
  const params = new URLSearchParams({
    categoria,
    sort,
    limit: String(limit),
    offset: String(offset),
  })
  if (situacao) params.set('situacao', situacao)
  if (uf) params.set('uf', uf)
  if (municipio) params.set('municipio', municipio)
  if (uasg) params.set('uasg', uasg)
  if (q) params.set('q', q)
  if (dataInicio) params.set('data_inicio', dataInicio)
  if (dataFim) params.set('data_fim', dataFim)
  return apiFetchWithTotal<Ocorrencia[]>(`${API_ENDPOINTS.ocorrencias}?${params.toString()}`)
}

export async function destaques(limit = 4): Promise<Ocorrencia[]> {
  const params = new URLSearchParams({
    categoria: 'todas',
    situacao: 'acima_da_referencia',
    limit: String(Math.max(limit * 5, 20)),
  })
  const todos = await apiFetch<Ocorrencia[]>(`${API_ENDPOINTS.ocorrencias}?${params.toString()}`)
  const porCategoria = new Map<string, Ocorrencia>()
  for (const item of todos) {
    if (!porCategoria.has(item.categoria)) {
      porCategoria.set(item.categoria, item)
    }
    if (porCategoria.size >= limit) break
  }
  return Array.from(porCategoria.values())
}
