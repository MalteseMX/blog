import { getMediaObject } from '../../utils/r2'

export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'key')
  if (!key) {
    throw createError({ statusCode: 400, statusMessage: 'Missing media key' })
  }

  const obj = await getMediaObject(event, key)
  if (!obj) {
    throw createError({ statusCode: 404, statusMessage: 'Media not found' })
  }

  setResponseHeader(event, 'Content-Type', obj.contentType)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  if (obj.etag) {
    setResponseHeader(event, 'ETag', obj.etag)
  }

  return obj.body
})
