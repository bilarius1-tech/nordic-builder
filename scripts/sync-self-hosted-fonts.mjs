#!/usr/bin/env node
import path from 'path'
import fs from 'fs-extra'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')

async function main() {
  const srcFontsDir = path.join(root, 'fonts')
  const dstFontsDir = path.join(root, 'fotos', 'assets', 'fonts')

  if (!(await fs.pathExists(srcFontsDir))) {
    console.log('[self-hosted-fonts] fonts/ not found, skipping')
    return
  }

  await fs.ensureDir(path.join(root, 'fotos', 'assets'))
  await fs.remove(dstFontsDir)
  await fs.copy(srcFontsDir, dstFontsDir)

  console.log('[self-hosted-fonts] Copied fonts/ -> fotos/assets/fonts')
}

await main()
