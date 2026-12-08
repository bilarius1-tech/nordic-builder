#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

function runGit(args, opts = {}) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trimEnd()
  } catch (error) {
    const stderr = error?.stderr ? String(error.stderr) : ''
    throw new Error(stderr || `git ${args.join(' ')} failed`)
  }
}

function parseArgs(argv) {
  const args = {
    label: 'manual',
    force: false,
    includeUntrackedArchive: true,
  }

  for (let i = 0; i < argv.length; i++) {
    const a = String(argv[i] || '')
    if (a === '--force') args.force = true
    else if (a === '--no-untracked-archive') args.includeUntrackedArchive = false
    else if (a === '--label') {
      args.label = String(argv[i + 1] || '').trim() || args.label
      i++
    }
  }

  return args
}

function sanitizeLabel(label) {
  return String(label || 'manual').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'manual'
}

function timestamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function writeText(filePath, content) {
  fs.writeFileSync(filePath, content, 'utf8')
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  const inside = runGit(['rev-parse', '--is-inside-work-tree'])
  if (inside !== 'true') {
    console.error('[wip-checkpoint] Not inside a git repository')
    process.exit(2)
  }

  const porcelain = runGit(['status', '--porcelain'])
  if (!porcelain && !args.force) {
    console.log('[wip-checkpoint] Working tree is clean. Skip checkpoint (use --force to create anyway).')
    return
  }

  const branch = runGit(['branch', '--show-current']) || 'detached'
  const head = runGit(['rev-parse', 'HEAD'])
  const createdAt = new Date().toISOString()

  const dirName = `${timestamp()}-${sanitizeLabel(args.label)}`
  const outDir = path.join(process.cwd(), '_wip', 'checkpoints', dirName)
  ensureDir(outDir)

  writeText(path.join(outDir, 'HEAD.txt'), `${head}\n`)
  writeText(path.join(outDir, 'BRANCH.txt'), `${branch}\n`)
  writeText(path.join(outDir, 'STATUS.txt'), `${runGit(['status', '--short', '--branch'])}\n`)
  writeText(path.join(outDir, 'WIP_DIFF.patch'), `${runGit(['diff', '--binary'])}\n`)
  writeText(path.join(outDir, 'WIP_DIFF_STAGED.patch'), `${runGit(['diff', '--cached', '--binary'])}\n`)

  const untracked = runGit(['ls-files', '--others', '--exclude-standard'])
  writeText(path.join(outDir, 'UNTRACKED.txt'), untracked ? `${untracked}\n` : '')

  const meta = {
    createdAt,
    branch,
    head,
    label: args.label,
    cwd: process.cwd(),
    dirty: Boolean(porcelain),
    untrackedCount: untracked ? untracked.split('\n').filter(Boolean).length : 0,
  }
  writeText(path.join(outDir, 'META.json'), `${JSON.stringify(meta, null, 2)}\n`)

  if (args.includeUntrackedArchive && untracked) {
    const listFile = path.join(outDir, 'UNTRACKED_LIST.txt')
    writeText(listFile, `${untracked}\n`)
    const archivePath = path.join(outDir, 'UNTRACKED.tar.gz')
    const tar = spawnSync('tar', ['-czf', archivePath, '-T', listFile], { stdio: 'inherit' })
    if ((tar.status ?? 1) !== 0) {
      console.warn('[wip-checkpoint] warning: failed to archive untracked files, patch files are still saved')
    }
  }

  console.log(`[wip-checkpoint] saved: ${path.relative(process.cwd(), outDir)}`)
}

main()
