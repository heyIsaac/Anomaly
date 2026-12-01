import { apiFetch, apiFetchWithTotal } from '@/shared/api/client'
import { API_ENDPOINTS } from '@/shared/config/contracts'
import type { Contagens, Ocorrencia, Situacao } from '../model/types'

export async function contagens(loteId: number): Promise<Contagens> {
  return apiFetch<Contagens>(API_ENDPOINTS['lote-contagens'](loteId))
}

export async function municipios(loteIds: number | number[]): Promise<string[]> {
  const ids = Array.isArray(loteIds) ? loteIds : [loteIds]
  if (ids.length === 0) return []
  const lists = await Promise.all(ids.map((id) => apiFetch<string[]>(API_ENDPOINTS['lote-municipios'](id))))
  return Array.from(new Set(lists.flat())).sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export async function ocorrencias(
  categoria: string,
  situacao: Situacao | null,
  municipio: string | null,
  dataInicio?: string | null,
  dataFim?: string | null,
  limit = 20,
  offset = 0,
): Promise<{ items: Ocorrencia[]; total: number }> {
  const params = new URLSearchParams({
    categoria,
    limit: String(limit),
    offset: String(offset),
  })
  if (situacao) params.set('situacao', situacao)
  if (municipio) params.set('municipio', municipio)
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
