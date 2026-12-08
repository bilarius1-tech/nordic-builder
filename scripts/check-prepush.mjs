#!/usr/bin/env node

import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import path from 'node:path'

function run(command, args, options = {}) {
  return spawnSync(command, args, { stdio: 'inherit', env: process.env, ...options })
}

function runCapture(command, args) {
  const r = spawnSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: process.env })
  if ((r.status ?? 1) !== 0) return ''
  return String(r.stdout || '').trim()
}

function hasUpstream() {
  const r = spawnSync('git', ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return (r.status ?? 1) === 0
}

function uniq(items) {
  return [...new Set(items)]
}

function extractBlockIdsFromPaths(paths) {
  const out = []
  for (const p of paths) {
    const m = String(p || '').match(/^frontend\/src\/blocks\/([^/]+)\//)
    if (!m) continue
    const id = String(m[1] || '').trim()
    if (!id || id === '_shared') continue
    out.push(id)
  }
  return uniq(out)
}

function isExistingBlockFolder(blockId) {
  const blocksRoot = path.resolve(process.cwd(), 'frontend/src/blocks')
  const blockDir = path.join(blocksRoot, String(blockId))
  try {
    return statSync(blockDir).isDirectory()
  } catch {
    return false
  }
}

function main() {
  const full = process.env.NB_PREPUSH_FULL === '1' || process.argv.includes('--full')

  if (full) {
    console.log('[pre-push] Full mode (NB_PREPUSH_FULL=1)')
    const r = run('npm', ['run', 'check:prepush:full'])
    process.exit(r.status ?? 1)
  }

  console.log('[pre-push] Fast mode (changed blocks only)')

  // Always keep cheap global sanity checks.
  let r = run('npm', ['run', 'check:block-registry'])
  if ((r.status ?? 1) !== 0) process.exit(r.status ?? 1)

  r = run('npm', ['run', 'runtime:check'])
  if ((r.status ?? 1) !== 0) process.exit(r.status ?? 1)

  // Determine what will be pushed.
  const diffBase = hasUpstream() ? '@{u}' : 'HEAD~1'
  const raw = runCapture('git', ['diff', '--name-only', `${diffBase}..HEAD`])
  const paths = raw ? raw.split('\n').map((s) => s.trim()).filter(Boolean) : []
  const blockIds = extractBlockIdsFromPaths(paths)
  const existingBlockIds = blockIds.filter(isExistingBlockFolder)
  const deletedBlockIds = blockIds.filter((id) => !isExistingBlockFolder(id))

  if (!existingBlockIds.length) {
    if (deletedBlockIds.length) {
      console.log(
        `[pre-push] Only deleted blocks detected (${deletedBlockIds.length}). Skipping blocks validation.`
      )
    } else {
      console.log('[pre-push] No changed blocks detected. Skipping blocks validation.')
    }
    process.exit(0)
  }

  if (deletedBlockIds.length) {
    console.log(`[pre-push] Skipping deleted blocks (${deletedBlockIds.length}): ${deletedBlockIds.join(', ')}`)
  }

  console.log(`[pre-push] Validating blocks (${existingBlockIds.length}): ${existingBlockIds.join(', ')}`)
  for (const id of existingBlockIds) {
    const rr = run('npm', ['run', 'validate-blocks', '--', '--only', id, '--strict'])
    if ((rr.status ?? 1) !== 0) process.exit(rr.status ?? 1)
  }

  process.exit(0)
}

main()
