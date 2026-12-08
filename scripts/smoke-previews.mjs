#!/usr/bin/env node

import { execSync } from 'node:child_process'

function run(cmd) {
  return execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim()
}

function getArg(name, fallback = '') {
  const i = process.argv.indexOf(name)
  if (i < 0) return fallback
  return String(process.argv[i + 1] || '').trim() || fallback
}

const idsRaw = getArg('--ids', '')
if (!idsRaw) {
  console.error('[smoke:previews] Missing --ids <blockId[,blockId...]>')
  process.exit(2)
}

const ids = idsRaw.split(',').map((s) => s.trim()).filter(Boolean)
const baseUrl = process.env.NB_DEPLOY_SMOKE_URL || 'https://nordic-builder.ru/__block-previews'

const metaPath = 'frontend/src/core/generatedBlockMeta.ts'
const meta = run(`cat ${metaPath}`)

let failed = false
for (const id of ids) {
  const inMeta = meta.includes(`'${id}':`) || meta.includes(`\"${id}\"`)
  if (!inMeta) {
    console.error(`[smoke:previews] ${id}: not found in generatedBlockMeta.ts`)
    failed = true
    continue
  }

  const url = `${baseUrl}?ids=${encodeURIComponent(id)}`
  try {
    run(`curl -fsSL --max-time 20 ${JSON.stringify(url)} > /dev/null`)
    console.log(`[smoke:previews] ${id}: OK (${url})`)
  } catch {
    console.error(`[smoke:previews] ${id}: FAIL (${url})`)
    failed = true
  }
}

if (failed) process.exit(1)
console.log('[smoke:previews] done')
