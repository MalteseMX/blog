import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * 打包可直接拖入 dash.cloudflare.com（Workers & Pages -> Pages -> Use direct upload）的根目录结构：
 * - _worker.js/（由 NITRO_PRESET=cloudflare-pages 生成）
 * - _routes.json、_headers、_redirects
 * - _nuxt/、favicon.svg、robots.txt 等静态资源
 */
const root = process.cwd()
const candidates = [resolve(root, 'dist'), resolve(root, '.output/public')]
const sourceDir = candidates.find((dir) => existsSync(resolve(dir, '_worker.js')))
const outDir = resolve(root, 'dist-cf-bundle')

if (!sourceDir) {
  console.error(
    '[package-cloudflare] 未找到 _worker.js（检查 dist/ 与 .output/public/），请先执行 pnpm build:pages'
  )
  process.exit(1)
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
cpSync(sourceDir, outDir, { recursive: true })
rmSync(resolve(outDir, 'nitro.json'), { force: true })

console.log(
  `[package-cloudflare] dash.cloudflare.com direct-upload bundle ready from ${sourceDir} -> ${outDir}`
)
