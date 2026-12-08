#!/usr/bin/env node

import { execSync, spawnSync } from 'node:child_process'

function run(cmd) {
  return execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim()
}

function safeRun(cmd) {
  try {
    return run(cmd)
  } catch {
    return ''
  }
}

function fail(msg) {
  console.error(`[block:scope:stage] ${msg}`)
  process.exit(1)
}

const args = process.argv.slice(2)
const getArg = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? String(args[i + 1] || '').trim() : ''
}

const blockId = getArg('--id')
const checkOnly = args.includes('--check')
const allowStaged = args.includes('--allow-staged')
const blockOnly = args.includes('--block-only')

if (!blockId) fail('Нужен --id <blockId>')

const isGit = safeRun('git rev-parse --is-inside-work-tree') === 'true'
if (!isGit) fail('Не git-репозиторий')

const blockDir = `frontend/src/blocks/${blockId}`
const hasBlockDir = safeRun(`[ -d "${blockDir}" ] && echo yes || true`) === 'yes'
if (!hasBlockDir) fail(`Не найден ${blockDir}`)

if (!allowStaged) {
  const staged = safeRun('git diff --cached --name-only')
  if (staged) fail('В индексе уже есть staged-изменения. Используйте --allow-staged или очистите index.')
}

const changedBlock = [
  ...safeRun(`git diff --name-only -- ${blockDir}`).split('\n'),
  ...safeRun(`git diff --cached --name-only -- ${blockDir}`).split('\n'),
  ...safeRun(`git ls-files --others --exclude-standard -- ${blockDir}`).split('\n'),
].map((s) => s.trim()).filter(Boolean)

const uniqBlock = [...new Set(changedBlock)]
if (!uniqBlock.length) fail(`Нет изменений в ${blockDir}`)

const registryFiles = [
  'frontend/src/core/generatedBlockLoaders.ts',
  'frontend/src/core/generatedBlockMeta.ts',
  'frontend/src/core/generatedOverridesManifest.json',
  'frontend/src/overrides/blockOverridesRegistry.ts',
]

if (checkOnly) {
  console.log('[block:scope:stage] Check report')
  console.log(`- blockId: ${blockId}`)
  console.log(`- block files changed: ${uniqBlock.length}`)
  for (const f of uniqBlock) console.log(`  - ${f}`)
  if (!blockOnly) {
    const refs = safeRun(`git --no-pager grep -n ${JSON.stringify(blockId)} -- ${registryFiles.join(' ')} || true`)
    console.log('- registry refs:')
    console.log(refs || '  (none)')
  }
  process.exit(0)
}

let add = spawnSync('git', ['add', '--', blockDir], { stdio: 'inherit' })
if ((add.status ?? 1) !== 0) fail('Не удалось добавить файлы блока в staging')

if (!blockOnly) {
  const related = safeRun(`git diff --name-only -- ${registryFiles.join(' ')}`)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)

  if (related.length) {
    add = spawnSync('git', ['add', '--', ...related], { stdio: 'inherit' })
    if ((add.status ?? 1) !== 0) fail('Не удалось добавить изменённые registry-файлы')
  }
}

console.log('[block:scope:stage] staged:')
console.log(safeRun('git diff --cached --name-status') || '(empty)')
