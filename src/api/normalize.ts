import type { NewsResponse, NewsSummaryResponse } from '@/api/types'

function categoriesToIds(raw: string[] | Set<string> | null | undefined): string[] {
  if (!raw) return []
  if (Array.isArray(raw)) return raw.map(String)
  return Array.from(raw).map(String)
}

export function normalizeNewsSummary(item: NewsSummaryResponse): NewsSummaryResponse {
  return {
    ...item,
    categories: categoriesToIds(item.categories as string[] | Set<string>),
  }
}

export function normalizeNewsResponse(item: NewsResponse): NewsResponse {
  return {
    ...item,
    categories: categoriesToIds(item.categories as string[] | Set<string>),
  }
}