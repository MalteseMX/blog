import { z } from 'zod'
import { renderCommentMarkdown } from '../../utils/markdown'

const schema = z.object({
  contentMd: z.string().max(3000)
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: '内容过长' })
  }
  const html = await renderCommentMarkdown(parsed.data.contentMd)
  return { html }
})
