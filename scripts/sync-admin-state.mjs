import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const root = path.resolve(__dirname, '..')

const src = path.join(root, 'admin-data', 'admin-state.json')
// В проекте Vite настроен так, что publicDir = ../fotos (см. vite.config.ts).
// Поэтому публикуемые статические файлы нужно класть в fotos/...
const dst = path.join(root, 'fotos', 'assets', 'nb-admin-state.json')

const emptyState = {
  version: 1,
  site: { globalSeo: {}, pages: {} },
  blocks: {},
  projectDefaults: {},
  devlog: [],
}

async function main() {
  let json = emptyState

  try {
    const raw = await fs.readFile(src, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.version === 1) {
      json = parsed
    }
  } catch {
    // no-op: keep emptyState
  }

  await fs.mkdir(path.dirname(dst), { recursive: true })
  await fs.writeFile(dst, JSON.stringify(json, null, 2) + '\n', 'utf8')

  const rel = path.relative(root, dst)
  // eslint-disable-next-line no-console
  console.log(`[sync-admin-state] Wrote ${rel}`)
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('[sync-admin-state] Failed:', e)
  process.exitCode = 1
})
