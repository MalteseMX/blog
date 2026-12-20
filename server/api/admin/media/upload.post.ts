import { media, withDb } from '../../../database'
import { requireAdmin } from '../../../utils/auth'
import { generateMediaKey, putMediaObject } from '../../../utils/r2'

const MAX_BYTES = 10 * 1024 * 1024 // 10 MB
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml'
])

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const form = await readMultipartFormData(event)
  const filePart = form?.find((part) => part.name === 'file' && part.data)
  if (!filePart || !filePart.data) {
    throw createError({ statusCode: 400, statusMessage: '未检测到上传文件' })
  }

  const mimeType = filePart.type || 'application/octet-stream'
  if (!ALLOWED_MIME.has(mimeType)) {
    throw createError({
      statusCode: 400,
      statusMessage: '仅支持上传 JPG/PNG/WebP/GIF/AVIF/SVG 图片'
    })
  }

  if (filePart.data.byteLength > MAX_BYTES) {
    throw createError({ statusCode: 400, statusMessage: '单张图片大小不能超过 10MB' })
  }

  const filename = filePart.filename || 'image.png'
  const r2Key = generateMediaKey(filename)
  const url = await putMediaObject(event, r2Key, new Uint8Array(filePart.data), mimeType)

  const [record] = await withDb(event, (db) =>
    db
      .insert(media)
      .values({
        r2Key,
        url,
        filename,
        mimeType,
        size: filePart.data.byteLength
      })
      .returning()
  )

  return { media: record }
})
