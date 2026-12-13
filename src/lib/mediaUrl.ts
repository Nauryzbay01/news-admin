const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

/** Абсолютный URL для /api/files/… и внешних ссылок (превью в админке). */
export function resolveMediaUrl(url: string | undefined | null): string {
  if (!url) return ''
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url
  if (url.startsWith('/')) {
    return apiBase ? `${apiBase}${url}` : url
  }
  return url
}