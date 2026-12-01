import { apiFetch } from '@/shared/api/client'
import { API_ENDPOINTS } from '@/shared/config/contracts'
import type { Lote } from '../model/types'

/** Lote mais recente de cada categoria que já tem avaliações, na ordem em que a categoria apareceu. */
export async function lotesAtuais(): Promise<Lote[]> {
  return apiFetch<Lote[]>(API_ENDPOINTS.lotes)
}

export async function loteDe(id: number): Promise<Lote | null> {
  const lotes = await lotesAtuais()
  return lotes.find((l) => l.id === id) ?? null
}
