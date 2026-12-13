import { InboxOutlined, LinkOutlined } from '@ant-design/icons'
import { Input, Upload, message } from 'antd'
import type { UploadProps } from 'antd'
import { useUploadFileMutation } from '@/api/ainaApi'
import { resolveMediaUrl } from '@/lib/mediaUrl'

const { Dragger } = Upload

interface ImageUploadFieldProps {
  value?: string
  onChange?: (url: string) => void
  hint?: string
}

export function ImageUploadField({ value, onChange, hint }: ImageUploadFieldProps) {
  const [uploadFile, { isLoading }] = useUploadFileMutation()

  const uploadProps: UploadProps = {
    multiple: false,
    maxCount: 1,
    accept: 'image/jpeg,image/png,image/webp,image/gif',
    showUploadList: false,
    disabled: isLoading,
    beforeUpload: (file) => {
      void doUpload(file)
      return false
    },
  }

  const doUpload = async (file: File) => {
    try {
      const { url } = await uploadFile(file).unwrap()
      onChange?.(url)
      message.success('Файл загружен')
    } catch {
      message.error('Не удалось загрузить файл (jpeg, png, webp, gif)')
    }
  }

  const preview = resolveMediaUrl(value)

  return (
    <div className="space-y-3">
      <Input
        prefix={<LinkOutlined />}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="/api/files/… или https://…"
      />
      <Dragger {...uploadProps} className="!bg-slate-50">
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">Перетащите изображение или нажмите для выбора</p>
        <p className="ant-upload-hint text-xs text-slate-400">
          {hint ?? 'MinIO: до 2048 символов в coverImageUrl'}
        </p>
      </Dragger>
      {preview ? (
        <img src={preview} alt="" className="max-h-48 w-full rounded-lg object-cover" />
      ) : null}
    </div>
  )
}