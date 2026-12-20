# blog (Maltese)

极简中性灰阶与虚线建筑线框风格的个人博客系统（默认站点：**Maltese** / `https://maltese.app`），基于 **Nuxt 4 + PostgreSQL + Cloudflare R2 / RustFS** 构建，内置**自建评论系统**与**同风格管理后台 + Markdown 可视化编辑器**，全站统一使用 **Remix Icon**。

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/YOUR_USERNAME/YOUR_REPO)

---

## 核心特性

- **视觉与交互**：顶部渐隐虚线方格背景、智能吸顶毛玻璃导航栏、双层虚线错位卡片、文章顶部渐隐画框、宽屏视口右侧极简线条悬浮目录、日出/月落暗黑切换动效。
- **全站 Remix Icon**：通过 `@nuxt/icon` + `@iconify-json/ri` 按需打包 SVG，零字体文件阻塞。
- **自建评论系统**：同款虚线卡片风格，支持楼中楼回复、Markdown 实时预览、博主认证徽章、XSS 净化、蜜罐拦截、30 秒频控及可选 Cloudflare Turnstile。
- **同风格管理后台 (`/admin`)**：内置 TipTap 所见即所得可视化 + Markdown 源码双模编辑器（独立正文滚动、粘贴/拖拽截图直传 R2 / RustFS）、评论审核与快捷回复、分类标签、项目展示、友邻链接、媒体库与全量站点设置。
- **三层自适应对象存储**：Cloudflare 原生 R2 Binding → S3 兼容存储（本地 Docker RustFS / 外部 S3，零 AWS SDK 依赖、首次上传自动建桶）→ 本地磁盘兜底。
- **高性能写时编译**：保存文章时通过 Shiki（`andromeeda` 主题 + 纯 JS 正则引擎，零 WASM）编译高亮 HTML 与 TOC 存入 PostgreSQL，前台 SSR 极速直出。

---

## 方式一：在 `dash.cloudflare.com` 直接导入部署（推荐，无需本地 CLI）

### 1. 从 GitHub Release 下载 ZIP 直接上传（免 Fork / 免编译）

1. 在本仓库 **Releases** 页面下载 `blog-cloudflare-v*.zip`（根目录已包含 `_worker.js/`、`_routes.json` 与全部静态资源）。
2. 打开 [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Use direct upload**，直接拖入该 ZIP 上传。
3. 进入项目 **Settings → Runtime → Compatibility flags**，添加 `nodejs_compat`。
4. 进入 **Settings → Bindings / Variables and Secrets** 配置以下绑定与密钥：
   - **R2 Bucket Binding**：变量名填 `R2`（选择任意 R2 存储桶）。
   - **数据库（二选一，推荐 Hyperdrive）**：
     - **绑定 Hyperdrive**（见下方 Hyperdrive 指南）：变量名填 `HYPERDRIVE`。
     - 或添加 Secret：`DATABASE_URL`（PostgreSQL 连接串）。
   - **应用密钥**：添加 Secret `NUXT_APP_SECRET`（32 位以上随机字符串）。
5. 保存并重新生效后，访问 `https://<你的域名>/setup`，首次访问会自动在 PostgreSQL 中建表并引导创建管理员。

### 2. 通过网页一键关联 GitHub 仓库部署

点击顶部 **Deploy to Cloudflare Workers** 按钮，或在 `dash.cloudflare.com` 选择 **Workers & Pages → Create → Import a repository**：

- 根目录 [wrangler.jsonc](file:///c:/Workspace/blog/wrangler.jsonc) 已配置 `r2_buckets: [{ "binding": "R2" }]`（省略固定桶名，部署时自动创建并绑定 R2 存储桶）与 `keep_vars: true`（保留控制台配置的变量与绑定），**无需修改代码或重新编译**。

---

## Cloudflare Hyperdrive 配置指南

Hyperdrive 为全球边缘节点提供 PostgreSQL 连接池加速与查询缓存，本项目服务端（`server/database/index.ts`）会自动优先读取 `env.HYPERDRIVE.connectionString`，未绑定时自动回退到 `DATABASE_URL`：

1. 打开 [dash.cloudflare.com](https://dash.cloudflare.com) → **Storage & Databases → Hyperdrive** → **Create configuration**。
2. 输入你的 PostgreSQL 连接信息（Neon / Supabase / Railway / 自建公网 Postgres 均可），创建完成后保存。
3. 打开你的博客项目（Workers 或 Pages）→ **Settings → Bindings → Add binding → Hyperdrive**：
   - **Variable name**：填写 `HYPERDRIVE`（必须严格大写，与代码读取一致）
   - **Hyperdrive configuration**：选择刚才创建的配置
4. 点击保存即可立即生效，**无需修改 `wrangler.jsonc` 或重新编译**，也无需再填 `DATABASE_URL`。

---

## 方式二：本地开发（Docker Compose 起本地 Infra）

一键在本地启动 **PostgreSQL 16 + RustFS**（首次上传自动建桶 `blog-media`）：

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地基础设施（Postgres:5432 + RustFS API:9000 / Console:9001）
pnpm infra:up

# 3. 复制环境变量（.env.example 默认已对准本地 Docker 的 Postgres 与 RustFS）
cp .env.example .env

# 4. 启动本地开发服务器（访问 /setup 自动建表并创建管理员）
pnpm dev
```

- 博客与初始化向导：`http://localhost:3000/setup`
- RustFS 控制台：`http://localhost:9001`（默认账号 `rustfsadmin` / `rustfsadmin`）

---

## 方式三：Docker Compose / GHCR 全栈自托管

```bash
# 本地构建并一键起 postgres + rustfs + blog（启动自动迁移建表）
pnpm docker:up
```

也可直接拉取 GitHub Actions 自动构建的多架构镜像（`linux/amd64`, `linux/arm64`）：

```bash
docker pull ghcr.io/YOUR_USERNAME/YOUR_REPO:latest
```

---

## 环境变量说明

| 变量名                                                                    | 必填   | 说明                                                                      |
| :------------------------------------------------------------------------ | :----- | :------------------------------------------------------------------------ |
| `NUXT_APP_SECRET`                                                         | **是** | 32 位以上随机字符串，用于加密后台 Session Cookie                          |
| `DATABASE_URL`                                                            | 二选一 | PostgreSQL 连接地址（若已绑定 Cloudflare Hyperdrive `HYPERDRIVE` 可不填） |
| `NUXT_PUBLIC_SITE_URL`                                                    | 否     | 站点完整域名，默认 `https://maltese.app`（用于 RSS/Sitemap）              |
| `NUXT_R2_PUBLIC_URL`                                                      | 否     | R2/S3 自定义公开域名（不填则自动走内置 `/media/*` 强缓存代理）            |
| `S3_ENDPOINT` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | 否     | 本地 Docker RustFS 或外部 S3 兼容存储参数（Workers 绑定 R2 时无需填写）   |
| `NUXT_PUBLIC_TURNSTILE_SITE_KEY` / `NUXT_TURNSTILE_SECRET_KEY`            | 否     | Cloudflare Turnstile 人机验证密钥（填入后评论区自动启用）                 |

---

## 常用脚本

| 命令                                                   | 说明                                                              |
| :----------------------------------------------------- | :---------------------------------------------------------------- |
| `pnpm dev`                                             | 本地开发服务器                                                    |
| `pnpm format` / `pnpm format:check`                    | Prettier 格式化 / 格式校验                                        |
| `pnpm lint`                                            | ESLint 检查                                                       |
| `pnpm test`                                            | Vitest 单元测试                                                   |
| `pnpm build`                                           | 构建 Cloudflare Workers 产物 (`cloudflare_module`)                |
| `pnpm build:pages`                                     | 构建 `dash.cloudflare.com` 直接上传 ZIP 产物 (`cloudflare-pages`) |
| `pnpm build:node`                                      | 构建 Node.js Docker 产物 (`node-server`)                          |
| `pnpm infra:up` / `pnpm infra:down`                    | 启动 / 停止本地 Docker Infra（PostgreSQL + RustFS）               |
| `pnpm docker:up` / `pnpm docker:down`                  | 启动 / 停止全栈 Docker 本地部署                                   |
| `pnpm db:generate` / `pnpm db:push` / `pnpm db:studio` | Drizzle 迁移生成 / 推送 / 可视化管理                              |
