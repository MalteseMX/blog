import { count } from 'drizzle-orm'
import { z } from 'zod'
import { categories, posts, postTags, tags, users, withDb } from '../database'
import { ensureDatabaseSchema } from '../database/bootstrap'
import { hashUserPassword } from '../utils/auth'
import { compilePostMarkdown } from '../utils/markdown'
import { DEFAULT_SITE_SETTINGS, saveSiteSettings } from '../utils/settings'

const setupSchema = z.object({
  name: z.string().trim().min(1, '请输入博主昵称').max(40),
  email: z.string().trim().email('请输入有效的管理员邮箱'),
  password: z.string().min(6, '密码长度至少 6 位').max(128),
  siteName: z.string().trim().min(1, '请输入站点名称').max(60),
  heroSlogan: z.string().trim().max(160).optional(),
  heroBio: z.string().trim().max(500).optional()
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = setupSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || '参数校验失败'
    })
  }

  const data = parsed.data
  const passwordHash = await hashUserPassword(data.password)

  const welcomeMd = `## 你好，世界

欢迎来到 **${data.siteName}**！这是你的第一篇文章，由初始化向导自动生成。

你可以在后台的 **Markdown 可视化编辑器** 中随时修改或删除它，支持：

- 所见即所得实时编辑与纯 Markdown 源码双向切换
- 拖拽或粘贴截图直接上传至 Cloudflare R2
- 代码高亮（Shiki \`andromeeda\` 主题）与右侧极简线条悬浮目录
- 原生自建评论系统（支持楼中楼、Markdown 预览与博主徽章）

\`\`\`ts
export const blog = {
  framework: 'Nuxt 4',
  runtime: 'Cloudflare Workers',
  database: 'PostgreSQL + Drizzle ORM',
  storage: 'Cloudflare R2'
}
\`\`\`

### 开始创作

点击右上角或访问 \`/admin\` 进入管理后台，自定义站点信息、添加项目与友邻，开始写下你的第一篇记录吧。`

  const compiled = await compilePostMarkdown(welcomeMd)

  const adminUser = await withDb(event, async (db) => {
    await ensureDatabaseSchema(db)
    const [existing] = await db.select({ total: count() }).from(users)
    if ((existing?.total || 0) > 0) {
      throw createError({
        statusCode: 409,
        statusMessage: '站点已完成初始化，请直接登录后台。'
      })
    }

    const [createdUser] = await db
      .insert(users)
      .values({
        email: data.email.toLowerCase(),
        name: data.name,
        passwordHash,
        role: 'admin'
      })
      .returning()

    await saveSiteSettings(db, {
      ...DEFAULT_SITE_SETTINGS,
      siteName: data.siteName,
      heroTitle: data.siteName,
      heroSlogan: data.heroSlogan || DEFAULT_SITE_SETTINGS.heroSlogan,
      heroBio: data.heroBio || DEFAULT_SITE_SETTINGS.heroBio,
      footerCopyright: `© ${new Date().getFullYear()} ${data.name}，版权所有`
    })

    const [defaultCat] = await db
      .insert(categories)
      .values({ name: '随笔', slug: 'notes', description: '日常记录与想法', sortOrder: 0 })
      .onConflictDoNothing()
      .returning()

    const [defaultTag] = await db
      .insert(tags)
      .values({ name: '建站', slug: 'blog' })
      .onConflictDoNothing()
      .returning()

    const [welcomePost] = await db
      .insert(posts)
      .values({
        slug: 'hello-world',
        title: `欢迎来到 ${data.siteName}`,
        summary: compiled.plainSummary,
        contentMd: welcomeMd,
        contentHtml: compiled.html,
        tocJson: compiled.toc,
        categoryId: defaultCat?.id ?? null,
        authorId: createdUser!.id,
        status: 'published',
        publishedAt: new Date()
      })
      .returning()

    if (welcomePost && defaultTag) {
      await db
        .insert(postTags)
        .values({ postId: welcomePost.id, tagId: defaultTag.id })
        .onConflictDoNothing()
    }

    return createdUser!
  })

  await setUserSession(event, {
    user: {
      id: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: adminUser.role,
      avatarUrl: adminUser.avatarUrl
    }
  })

  return { ok: true }
})
