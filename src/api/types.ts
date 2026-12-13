export type NewsStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type NewsLanguage = 'kk' | 'ru'

export type TipTapContent = Record<string, unknown>

export interface CategoryResponse {
  id: string
  nameKk: string
  nameRu: string
  sortOrder: number
  isImportant: boolean
}

export interface CategoryCreateRequest {
  nameKk: string
  nameRu: string
  sortOrder: number
  isImportant: boolean
}

export type CategoryUpdateRequest = CategoryCreateRequest

/** Краткая карточка в списке (GET /api/news) */
export interface NewsSummaryResponse {
  id: string
  slug: string
  title: string
  coverImageUrl: string
  authorName?: string
  status: NewsStatus
  publishedAt?: string
  createdAt?: string
  language?: NewsLanguage
  categories: string[]
}

export interface NewsResponse {
  id: string
  slug: string
  title: string
  coverImageUrl: string
  content: TipTapContent
  authorName?: string
  status: NewsStatus
  publishedAt?: string
  createdAt?: string
  updatedAt?: string
  categories: string[]
  language?: NewsLanguage
  metaDescription?: string
}

export interface NewsCreateRequest {
  slug: string
  title: string
  coverImageUrl: string
  content: TipTapContent
  categoryIds: string[]
  language: NewsLanguage
  metaDescription?: string
}

export interface NewsUpdateRequest {
  slug: string
  title: string
  coverImageUrl: string
  content: TipTapContent
  categoryIds: string[]
  metaDescription?: string
}

export interface FileUploadResponse {
  name: string
  url: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  accessToken: string
}

/** Ответ списка новостей news-service (массив + эвристика пагинации) */
export interface NewsListResult {
  items: NewsSummaryResponse[]
  page: number
  size: number
  hasMore: boolean
}