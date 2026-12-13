import { CheckCircleOutlined, SaveOutlined, StopOutlined } from '@ant-design/icons'
import {
  Alert,
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  Row,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
  message,
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  useCreateNewsMutation,
  useGetCategoriesQuery,
  useGetNewsByUuidQuery,
  usePublishNewsMutation,
  useUnpublishNewsMutation,
  useUpdateNewsMutation,
  useUploadFileMutation,
} from '@/api/ainaApi'
import type { NewsLanguage, NewsStatus, TipTapContent } from '@/api/types'
import { ImageUploadField } from '@/components/ImageUploadField'
import { RichTextEditor } from '@/components/RichTextEditor'
import { FormSection, PageShell } from '@/components/ui/PageShell'
import { SLUG_PATTERN, slugifyForApi } from '@/lib/slug'
import { emptyTipTapDoc, normalizeTipTapContent } from '@/lib/tiptapContent'

interface ArticleForm {
  title: string
  slug: string
  metaDescription?: string
  categoryIds: string[]
  coverImageUrl: string
  language: NewsLanguage
}

const statusLabels: Record<NewsStatus, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликовано',
  ARCHIVED: 'В архиве',
}

export function NewsEditorPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = id === 'new'
  const navigate = useNavigate()
  const { data: categories = [], isLoading: categoriesLoading } = useGetCategoriesQuery()
  const {
    data: existing,
    isLoading: newsLoading,
    isError: newsError,
  } = useGetNewsByUuidQuery(id!, { skip: isNew || !id })

  const [createNews, { isLoading: creating }] = useCreateNewsMutation()
  const [updateNews, { isLoading: updating }] = useUpdateNewsMutation()
  const [publishNews, { isLoading: publishing }] = usePublishNewsMutation()
  const [unpublishNews, { isLoading: unpublishing }] = useUnpublishNewsMutation()
  const [uploadFile] = useUploadFileMutation()

  const [form] = Form.useForm<ArticleForm>()
  const [content, setContent] = useState<TipTapContent>(emptyTipTapDoc())
  const [slugTouched, setSlugTouched] = useState(false)

  useEffect(() => {
    if (!isNew && newsError) {
      message.warning('Материал не найден')
      navigate('/news')
    }
  }, [isNew, newsError, navigate])

  useEffect(() => {
    if (existing) {
      form.setFieldsValue({
        title: existing.title,
        slug: existing.slug,
        metaDescription: existing.metaDescription,
        categoryIds: existing.categories,
        coverImageUrl: existing.coverImageUrl,
        language: existing.language ?? 'ru',
      })
      setContent(normalizeTipTapContent(existing.content))
      setSlugTouched(true)
    } else if (isNew) {
      form.setFieldsValue({
        language: 'ru',
        ...(categories[0] ? { categoryIds: [categories[0].id] } : {}),
      })
    }
  }, [categories, existing, form, isNew])

  const onTitleChange = (title: string) => {
    if (!slugTouched) {
      form.setFieldValue('slug', slugifyForApi(title))
    }
  }

  const buildUpdatePayload = (values: ArticleForm) => ({
    slug: values.slug,
    title: values.title,
    coverImageUrl: values.coverImageUrl,
    content,
    categoryIds: values.categoryIds,
    metaDescription: values.metaDescription,
  })

  const uploadImageFile = async (file: File) => {
    const { url } = await uploadFile(file).unwrap()
    return url
  }

  const onFinish = async (values: ArticleForm) => {
    try {
      if (isNew) {
        const created = await createNews({
          ...buildUpdatePayload(values),
          language: values.language,
        }).unwrap()
        message.success('Черновик создан — можно опубликовать')
        navigate(`/news/${created.id}`)
      } else {
        await updateNews({ id: id!, body: buildUpdatePayload(values) }).unwrap()
        message.success('Сохранено')
      }
    } catch {
      message.error('Ошибка сохранения (проверьте slug и категории)')
    }
  }

  const onPublish = async () => {
    if (isNew) {
      message.warning('Сначала сохраните новость — она создастся как черновик')
      form.submit()
      return
    }
    try {
      const values = await form.validateFields()
      await updateNews({ id: id!, body: buildUpdatePayload(values) }).unwrap()
      await publishNews(id!).unwrap()
      message.success('Новость опубликована')
    } catch {
      message.error('Не удалось опубликовать')
    }
  }

  const onUnpublish = async () => {
    if (isNew || !id) return
    try {
      await unpublishNews(id).unwrap()
      message.success('Снято с публикации, статус: черновик')
    } catch {
      message.error('Не удалось снять с публикации')
    }
  }

  const categoryOptions = categories.map((c) => ({
    value: c.id,
    label: c.nameRu,
  }))

  const loading = (!isNew && newsLoading) || categoriesLoading
  const pageTitle = isNew ? 'Новая новость' : 'Редактирование'
  const breadcrumbTail = isNew ? 'Новая новость' : 'Редактирование'

  const publishValue = existing?.publishedAt ? dayjs(existing.publishedAt) : null
  const status = existing?.status
  const canPublish = !isNew && status !== 'PUBLISHED'
  const canUnpublish = !isNew && status === 'PUBLISHED'

  return (
    <PageShell
      title={pageTitle}
      breadcrumbs={[
        { label: 'Новости', href: '/news' },
        { label: breadcrumbTail },
      ]}
      extra={
        <Space wrap>
          {canPublish && (
            <Button
              size="large"
              type="primary"
              icon={<CheckCircleOutlined />}
              loading={publishing || updating}
              onClick={onPublish}
            >
              Опубликовать
            </Button>
          )}
          {canUnpublish && (
            <Button
              size="large"
              icon={<StopOutlined />}
              loading={unpublishing}
              onClick={onUnpublish}
            >
              Снять с публикации
            </Button>
          )}
          <Button
            size="large"
            icon={<SaveOutlined />}
            loading={creating || updating}
            onClick={() => form.submit()}
          >
            {isNew ? 'Сохранить черновик' : 'Сохранить'}
          </Button>
        </Space>
      }
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spin size="large" />
        </div>
      ) : (
        <>
          {!isNew && status === 'DRAFT' && (
            <Alert
              type="info"
              showIcon
              className="mb-6"
              message="Черновик"
              description="Материал не виден на сайте. Сохраните изменения и нажмите «Опубликовать»."
            />
          )}
          <Form<ArticleForm>
          form={form}
          layout="vertical"
          onFinish={onFinish}
          className="databoard-form"
          requiredMark={false}
        >
          <FormSection number={1} title="Основная информация">
            <Form.Item
              name="title"
              label="Заголовок"
              rules={[{ required: true, message: 'Обязательное поле' }]}
            >
              <Input
                size="large"
                placeholder="Заголовок новости"
                onChange={(e) => onTitleChange(e.target.value)}
              />
            </Form.Item>
            <Row gutter={20}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="slug"
                  label="Slug (URL)"
                  rules={[
                    { required: true, message: 'Обязательное поле' },
                    {
                      pattern: SLUG_PATTERN,
                      message: 'Только латиница, цифры и дефис',
                    },
                  ]}
                >
                  <Input
                    placeholder="zagolovok-novosti"
                    onChange={() => setSlugTouched(true)}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="categoryIds"
                  label="Категории"
                  rules={[{ required: true, message: 'Выберите хотя бы одну' }]}
                >
                  <Select
                    mode="multiple"
                    options={categoryOptions}
                    placeholder="Выберите категории"
                    maxTagCount="responsive"
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="language"
                  label="Язык материала"
                  rules={[{ required: true, message: 'Выберите язык' }]}
                >
                  <Select
                    disabled={!isNew}
                    options={[
                      { value: 'ru', label: 'Русский' },
                      { value: 'kk', label: 'Қазақша' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Дата публикации">
                  <DatePicker
                    className="w-full"
                    showTime
                    format="DD.MM.YYYY, HH:mm"
                    value={publishValue}
                    disabled
                    placeholder={isNew ? 'После публикации' : '—'}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                {!isNew && existing && (
                  <Form.Item label="Статус">
                    <Tag
                      color={
                        existing.status === 'PUBLISHED'
                          ? 'success'
                          : existing.status === 'DRAFT'
                            ? 'default'
                            : 'warning'
                      }
                      className="text-sm"
                    >
                      {statusLabels[existing.status]}
                    </Tag>
                  </Form.Item>
                )}
              </Col>
            </Row>
          </FormSection>

          <FormSection number={2} title="Описание">
            <div className="editor-shell">
              <RichTextEditor
                value={content}
                onChange={setContent}
                onUploadImage={uploadImageFile}
              />
            </div>
            <Form.Item name="metaDescription" label="Meta description (SEO)" className="!mt-4">
              <Input.TextArea rows={2} showCount maxLength={500} placeholder="Краткое описание для поисковиков" />
            </Form.Item>
          </FormSection>

          <FormSection number={3} title="Изображения">
            <Form.Item
              name="coverImageUrl"
              label="Обложка"
              rules={[{ required: true, message: 'Загрузите или укажите URL' }]}
            >
              <ImageUploadField />
            </Form.Item>
            {existing?.authorName && (
              <Typography.Text type="secondary" className="mt-3 block text-sm">
                Автор: {existing.authorName}
              </Typography.Text>
            )}
          </FormSection>
        </Form>
        </>
      )}
    </PageShell>
  )
}
