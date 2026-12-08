#!/usr/bin/env node

import { spawnSync } from 'node:child_process'

const RISKY_GIT_COMMANDS = new Set([
  'reset',
  'clean',
  'checkout',
  'switch',
  'restore',
  'rebase',
  'merge',
  'pull',
])

function run(command, args, options = {}) {
  return spawnSync(command, args, { stdio: 'inherit', ...options })
}

function runCapture(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  if ((result.status ?? 1) !== 0) return ''
  return String(result.stdout || '').trim()
}

function hasWorkInProgress() {
  const out = runCapture('git', ['status', '--porcelain'])
  return Boolean(out)
}

function parseArgs(argv) {
  const args = [...argv]
  let noCheckpoint = false

  const filtered = []
  for (let i = 0; i < args.length; i++) {
    const a = String(args[i] || '')
    if (a === '--no-checkpoint') noCheckpoint = true
    else filtered.push(a)
  }

  return {
    noCheckpoint,
    gitArgs: filtered,
  }
}

function main() {
  const { noCheckpoint, gitArgs } = parseArgs(process.argv.slice(2))

  if (gitArgs.length === 0) {
    console.error('Usage: npm run git:safe -- <git args> [--no-checkpoint]')
    process.exit(2)
  }

  const command = String(gitArgs[0] || '')
  const isRisky = RISKY_GIT_COMMANDS.has(command)

  if (!noCheckpoint && isRisky && hasWorkInProgress()) {
    const label = `pre-${command}`
    console.log(`[git:safe] Risky command detected: git ${gitArgs.join(' ')}`)
    console.log('[git:safe] Creating WIP checkpoint...')

    const checkpoint = run('node', ['scripts/wip-checkpoint.mjs', '--label', label], { env: process.env })
    if ((checkpoint.status ?? 1) !== 0) {
      console.error('[git:safe] Failed to create checkpoint. Abort command.')
      process.exit(checkpoint.status ?? 1)
    }
  }

  const child = run('git', gitArgs, { env: process.env })
  process.exit(child.status ?? 1)
}

main()
