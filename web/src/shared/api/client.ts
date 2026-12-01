const API_BASE_URL =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000'

export class ApiError extends Error {
  constructor(
    public status: number,
    path: string,
  ) {
    super(`API ${status}: ${path}`)
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    cache: 'no-store',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  if (!res.ok) {
    throw new ApiError(res.status, path)
  }
  return res.json() as Promise<T>
}

export async function apiFetchWithTotal<T>(
  path: string,
  init?: RequestInit,
): Promise<{ items: T; total: number }> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    cache: 'no-store',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  if (!res.ok) {
    throw new ApiError(res.status, path)
  }
  const items = (await res.json()) as T
  const totalHeader = res.headers.get('X-Total-Count')
  const total = totalHeader != null ? Number(totalHeader) : Array.isArray(items) ? items.length : 0
  return { items, total }
}
