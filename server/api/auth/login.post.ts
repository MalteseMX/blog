import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { users, withDb } from '../../database'
import { verifyUserPassword } from '../../utils/auth'

const loginSchema = z.object({
  email: z.string().trim().email('请输入有效邮箱'),
  password: z.string().min(1, '请输入密码')
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '参数错误'
    })
  }

  const email = parsed.data.email.toLowerCase()
  const user = await withDb(event, async (db) => {
    const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    return row || null
  })

  if (!user || !(await verifyUserPassword(parsed.data.password, user.passwordHash))) {
    throw createError({ statusCode: 401, statusMessage: '邮箱或密码不正确' })
  }

  const sessionUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl
  }

  await setUserSession(event, { user: sessionUser })
  return { user: sessionUser }
})
