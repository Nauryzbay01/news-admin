import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { normalizeNewsResponse, normalizeNewsSummary } from '@/api/normalize'
import type {
  CategoryCreateRequest,
  CategoryResponse,
  CategoryUpdateRequest,
  LoginRequest,
  LoginResponse,
  FileUploadResponse,
  NewsCreateRequest,
  NewsListResult,
  NewsResponse,
  NewsSummaryResponse,
  NewsUpdateRequest,
} from '@/api/types'
import { logout } from '@/features/auth/authSlice'
import { isMockAccessToken } from '@/features/auth/mockAuth'

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

const rawBaseQuery = fetchBaseQuery({
  baseUrl,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: { accessToken: string | null } }).auth
      .accessToken
    if (token && !isMockAccessToken(token)) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    return headers
  },
})

const baseQuery: typeof rawBaseQuery = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions)
  const token = (api.getState() as { auth: { accessToken: string | null } }).auth
    .accessToken
  if (result.error && result.error.status === 401 && !isMockAccessToken(token)) {
    api.dispatch(logout())
  }
  return result
}

export const ainaApi = createApi({
  reducerPath: 'ainaApi',
  baseQuery,
  tagTypes: ['Category', 'News'],
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({
        url: '/api/auth/login',
        method: 'POST',
        body,
      }),
    }),
    getCategories: builder.query<CategoryResponse[], void>({
      query: () => '/api/categories',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Category' as const, id })),
              { type: 'Category', id: 'LIST' },
            ]
          : [{ type: 'Category', id: 'LIST' }],
    }),
    createCategory: builder.mutation<CategoryResponse, CategoryCreateRequest>({
      query: (body) => ({
        url: '/api/categories',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Category', id: 'LIST' }],
    }),
    updateCategory: builder.mutation<
      CategoryResponse,
      { id: string; body: CategoryUpdateRequest }
    >({
      query: ({ id, body }) => ({
        url: `/api/categories/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Category', id },
        { type: 'Category', id: 'LIST' },
      ],
    }),
    deleteCategory: builder.mutation<void, string>({
      query: (id) => ({
        url: `/api/categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Category', id: 'LIST' }],
    }),
    getNewsList: builder.query<NewsListResult, { page?: number; size?: number }>({
      query: ({ page = 0, size = 20 }) => ({
        url: '/api/news',
        params: { page, size },
      }),
      transformResponse: (response: NewsSummaryResponse[], _meta, arg) => {
        const page = arg.page ?? 0
        const size = arg.size ?? 20
        const items = response.map(normalizeNewsSummary)
        return {
          items,
          page,
          size,
          hasMore: items.length === size,
        }
      },
      providesTags: (result) =>
        result?.items.length
          ? [
              ...result.items.map(({ id }) => ({ type: 'News' as const, id })),
              { type: 'News', id: 'LIST' },
            ]
          : [{ type: 'News', id: 'LIST' }],
    }),
    getNewsByUuid: builder.query<NewsResponse, string>({
      query: (id) => `/api/news/uuid/${id}`,
      transformResponse: (response: NewsResponse) => normalizeNewsResponse(response),
      providesTags: (_r, _e, id) => [{ type: 'News', id }],
    }),
    createNews: builder.mutation<NewsResponse, NewsCreateRequest>({
      query: (body) => ({
        url: '/api/news',
        method: 'POST',
        body,
      }),
      transformResponse: (response: NewsResponse) => normalizeNewsResponse(response),
      invalidatesTags: [{ type: 'News', id: 'LIST' }],
    }),
    updateNews: builder.mutation<NewsResponse, { id: string; body: NewsUpdateRequest }>({
      query: ({ id, body }) => ({
        url: `/api/news/${id}`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: NewsResponse) => normalizeNewsResponse(response),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'News', id },
        { type: 'News', id: 'LIST' },
      ],
    }),
    deleteNews: builder.mutation<void, string>({
      query: (id) => ({
        url: `/api/news/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'News', id: 'LIST' }],
    }),
    publishNews: builder.mutation<NewsResponse, string>({
      query: (id) => ({
        url: `/api/news/${id}/publish`,
        method: 'POST',
      }),
      transformResponse: (response: NewsResponse) => normalizeNewsResponse(response),
      invalidatesTags: (_r, _e, id) => [
        { type: 'News', id },
        { type: 'News', id: 'LIST' },
      ],
    }),
    unpublishNews: builder.mutation<NewsResponse, string>({
      query: (id) => ({
        url: `/api/news/${id}/unpublish`,
        method: 'POST',
      }),
      transformResponse: (response: NewsResponse) => normalizeNewsResponse(response),
      invalidatesTags: (_r, _e, id) => [
        { type: 'News', id },
        { type: 'News', id: 'LIST' },
      ],
    }),
    uploadFile: builder.mutation<FileUploadResponse, File>({
      async queryFn(file, api) {
        const formData = new FormData()
        formData.append('file', file)
        const token = (api.getState() as { auth: { accessToken: string | null } }).auth
          .accessToken
        const headers: HeadersInit = {}
        if (token && !isMockAccessToken(token)) {
          headers.Authorization = `Bearer ${token}`
        }
        try {
          const response = await fetch(`${baseUrl}/api/files`, {
            method: 'POST',
            headers,
            body: formData,
          })
          if (!response.ok) {
            const text = await response.text()
            return { error: { status: response.status, data: text } }
          }
          const data = (await response.json()) as FileUploadResponse
          return { data }
        } catch (error) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: error instanceof Error ? error.message : String(error),
            },
          }
        }
      },
    }),
  }),
})

export const {
  useLoginMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useGetNewsListQuery,
  useGetNewsByUuidQuery,
  useCreateNewsMutation,
  useUpdateNewsMutation,
  useDeleteNewsMutation,
  usePublishNewsMutation,
  useUnpublishNewsMutation,
  useUploadFileMutation,
} = ainaApi

/** Для Ant Design Table: бэкенд не отдаёт totalElements */
export function estimateNewsListTotal(result: NewsListResult | undefined): number {
  if (!result) return 0
  const { items, page, size, hasMore } = result
  if (hasMore) {
    return (page + 1) * size + 1
  }
  return page * size + items.length
}