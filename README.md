# Maltese

一个极简风格的个人博客系统，内置文章管理后台、自建评论系统与媒体库，支持部署到 Cloudflare 或通过 Docker 自托管。

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/MalteseMX/blog)

演示站点：[maltese.app](https://maltese.app)

---

## 核心功能

- **内容与阅读**：支持文章发布、草稿、置顶、分类与标签归档、关键词搜索、自动章节目录、代码高亮、图片缩放预览与明暗主题切换。
- **个人展示**：内置项目展示、友邻链接与「关于」页面，均可在后台随时增删改。
- **自建评论**：支持楼中楼回复、Markdown 编写与预览、博主身份标识、先审后发开关以及基础反垃圾和频控。
- **管理后台 (`/admin`)**：内置可视化 Markdown 编辑器（支持粘贴或拖拽上传图片）、评论审核与快捷回复、分类标签管理、媒体库与站点信息配置。
- **订阅与收录**：自动提供 RSS（`/feed.xml`）与 Sitemap（`/sitemap.xml`）。
- **开箱部署**：支持 Cloudflare Workers / Pages 与 Docker 自托管，媒体文件可存于 Cloudflare R2、S3 兼容存储或本地磁盘；首次访问 `/setup` 即可引导完成建表与管理员创建。

---

## 部署方式

### 方式一：Cloudflare Workers（Git 一键部署，推荐）

点击顶部 **Deploy to Cloudflare Workers** 按钮，或在 [dash.cloudflare.com](https://dash.cloudflare.com) 选择 **Workers & Pages → Create → Import a repository**：

1. 构建命令填 `pnpm build`（Node.js 22）。项目已通过 [wrangler.jsonc](./wrangler.jsonc) 配置自动创建并绑定 R2 存储桶。
2. 在项目 **Settings → Variables and Secrets / Bindings** 中配置：
   - **Secret `NUXT_APP_SECRET`**：32 位以上随机字符串（如 `openssl rand -base64 32`）。
   - **数据库（二选一）**：
     - 绑定 **Hyperdrive**（推荐，变量名 `HYPERDRIVE`，见下方指南）。
     - 或添加 Secret `DATABASE_URL`（PostgreSQL 连接串）。
3. 部署完成后访问 `https://<你的域名>/setup` 完成初始化。

### 方式二：Cloudflare Pages（Release ZIP 直接上传）

适合免 Fork、免本地构建：

1. 在仓库 **Releases** 页面下载 `blog-cloudflare-v*.zip`。
2. 打开 [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Use direct upload** 上传 ZIP。
3. 在 **Settings → Runtime → Compatibility flags** 中添加 `nodejs_compat`。
4. 在 **Settings → Bindings / Variables and Secrets** 中配置：
   - **R2 Bucket Binding**：变量名 `R2`。
   - **数据库（二选一）**：绑定 Hyperdrive（变量名 `HYPERDRIVE`）或添加 Secret `DATABASE_URL`。
   - **Secret `NUXT_APP_SECRET`**：32 位以上随机字符串。
5. **重新部署（Retry deployment）** 使配置生效后，访问 `https://<你的域名>/setup` 完成初始化。

### Cloudflare Hyperdrive 配置

如需使用 Hyperdrive 为数据库提供连接池加速（绑定后无需再填写 `DATABASE_URL`）：

1. 打开 [dash.cloudflare.com](https://dash.cloudflare.com) → **Storage & Databases → Hyperdrive → Create configuration**，填入外部 PostgreSQL 连接信息并保存。
2. 在博客项目（Workers 或 Pages）的 **Settings → Bindings → Add binding → Hyperdrive** 中，将 **Variable name** 设为 `HYPERDRIVE`（必须大写）并选择刚创建的配置。
3. 保存绑定即可（Cloudflare Pages 需重新部署后生效）。

---

### 方式三：Docker Compose / GHCR 自托管

#### 使用本仓库 Docker Compose（含 PostgreSQL + RustFS + Blog）

```bash
cp .env.example .env
# 生产环境请务必修改 .env 中的 NUXT_APP_SECRET、数据库与对象存储凭据
pnpm docker:up
```

容器启动时会自动完成数据库迁移，随后访问 `http://localhost:3000/setup` 创建管理员。

#### 直接运行 GHCR 镜像（支持 `amd64` / `arm64`）

```bash
docker pull ghcr.io/maltesemx/blog:latest

docker run -d --name blog \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/blog" \
  -e NUXT_APP_SECRET="replace-with-at-least-32-chars-random-secret" \
  -e NUXT_PUBLIC_SITE_URL="https://example.com" \
  ghcr.io/maltesemx/blog:latest
```

如需接入 S3 / RustFS 存储，按需追加下方 `S3_*` 环境变量。

---

## 本地开发

环境要求：**Node.js 22**、`pnpm`、Docker / Docker Compose。

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地数据库与对象存储（PostgreSQL:5432 + RustFS API:9000 / Console:9001）
pnpm infra:up

# 3. 复制环境变量（默认值已指向本地 Docker 服务）
cp .env.example .env

# 4. 启动开发服务器
pnpm dev
```

- 站点与初始化向导：`http://localhost:3000/setup`
- RustFS 控制台：`http://localhost:9001`（默认账号 `rustfsadmin` / `rustfsadmin`）

---

## 环境变量

| 变量名                                                                                  | 必填   | 说明                                                                    |
| :-------------------------------------------------------------------------------------- | :----- | :---------------------------------------------------------------------- |
| `NUXT_APP_SECRET`                                                                       | **是** | 32 位以上随机字符串，用于加密后台登录会话                               |
| `DATABASE_URL`                                                                          | 二选一 | PostgreSQL 连接串（已绑定 Cloudflare Hyperdrive `HYPERDRIVE` 时可不填） |
| `NUXT_PUBLIC_SITE_URL`                                                                  | 否     | 站点完整域名，用于生成 RSS 与 Sitemap（留空时自动取当前请求域名）       |
| `NUXT_R2_PUBLIC_URL`                                                                    | 否     | R2 / S3 自定义公开访问域名（留空时走站点内置 `/media/*` 代理）          |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | 否     | 本地 RustFS 或外部 S3 兼容存储配置（`S3_REGION` 默认 `us-east-1`）      |
| `NUXT_COMMENT_SALT`                                                                     | 否     | 评论 IP 脱敏盐值（生产环境建议设为随机字符串）                          |

---

## 常用脚本

| 命令                                                                       | 说明                                  |
| :------------------------------------------------------------------------- | :------------------------------------ |
| `pnpm dev`                                                                 | 本地开发服务器                        |
| `pnpm preview`                                                             | 本地预览 Cloudflare Workers 产物      |
| `pnpm deploy`                                                              | 构建并部署到 Cloudflare Workers       |
| `pnpm format` / `pnpm format:check`                                        | 代码格式化 / 格式校验                 |
| `pnpm lint`                                                                | 代码检查                              |
| `pnpm typecheck`                                                           | 类型检查                              |
| `pnpm test`                                                                | 单元测试                              |
| `pnpm build` / `pnpm build:pages` / `pnpm build:node`                      | 构建 Workers / Pages / Node.js 产物   |
| `pnpm infra:up` / `pnpm infra:down`                                        | 启动 / 停止本地 PostgreSQL 与 RustFS  |
| `pnpm docker:up` / `pnpm docker:down`                                      | 启动 / 停止全栈 Docker Compose        |
| `pnpm db:generate` / `pnpm db:push` / `pnpm db:migrate` / `pnpm db:studio` | 数据库迁移生成 / 推送 / 执行 / 管理台 |

---

## License

[MIT](./LICENSE)
