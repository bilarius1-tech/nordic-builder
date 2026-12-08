#!/usr/bin/env node

import { execSync, spawnSync } from 'node:child_process'

function run(cmd) {
  return execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim()
}

function inGitRepo() {
  try {
    return run('git rev-parse --is-inside-work-tree') === 'true'
  } catch {
    return false
  }
}

function dirtyTree() {
  try {
    return run('git status --porcelain')
  } catch {
    return ''
  }
}

const args = process.argv.slice(2)
const allowDirty = args.includes('--allow-dirty') || process.env.NB_ALLOW_DIRTY_BLOCK_GEN === '1'
const forwarded = args.filter((a) => a !== '--allow-dirty')

if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: npm run gen:block:safe -- [args for gen:block]')
  console.log('Options: --allow-dirty, NB_ALLOW_DIRTY_BLOCK_GEN=1')
  process.exit(0)
}

if (!allowDirty && inGitRepo()) {
  const dirty = dirtyTree()
  if (dirty) {
    console.error('[gen:block:safe] Обнаружены незакоммиченные изменения. Генерация остановлена.')
    console.error('Сначала commit/stash, либо override: --allow-dirty')
    process.exit(2)
  }
}

const child = spawnSync('npm', ['run', 'gen:block', '--', ...forwarded], { stdio: 'inherit', env: process.env })
process.exit(child.status ?? 1)
