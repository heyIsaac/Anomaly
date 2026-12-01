import { ApiError, apiFetch } from '@/shared/api/client'
import { API_ENDPOINTS } from '@/shared/config/contracts'
import type { CompraDetalheResponse } from '../model/types'

export async function compraDetalhe(id: string): Promise<CompraDetalheResponse | null> {
  try {
    return await apiFetch<CompraDetalheResponse>(API_ENDPOINTS['compra-detalhe'](id))
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null
    }
    throw err
  }
}
