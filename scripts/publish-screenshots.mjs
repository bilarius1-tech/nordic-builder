#!/usr/bin/env node
import { spawn } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'

function usage(exitCode = 0) {
  const msg = `
Usage:
  node scripts/publish-screenshots.mjs --zip <file.zip> [--clean]

What it does:
  1) Imports screenshots from ZIP into fotos/screenshots/
  2) Runs npm run deploy (publishes dist/screenshots -> /screenshots)

Examples:
  node scripts/publish-screenshots.mjs --zip ~/Downloads/block-previews.zip --clean
  npm run screenshots:publish -- --zip ./block-previews.zip
`.trim()
  console.log(msg)
  process.exit(exitCode)
}

function parseArgs(argv) {
  const args = { zipPath: '', clean: false }

  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h') usage(0)
    if (a === '--clean') {
      args.clean = true
      continue
    }
    if (a === '--zip') {
      args.zipPath = argv[i + 1] || ''
      i++
      continue
    }
    if (!args.zipPath && !a.startsWith('-')) {
      args.zipPath = a
      continue
    }
  }

  return args
}

function run(cmd, cmdArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, { stdio: 'inherit', shell: false })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${cmd} exited with code ${code}`))
    })
  })
}

async function main() {
  const { zipPath, clean } = parseArgs(process.argv)
  if (!zipPath) usage(1)

  const importer = path.join(process.cwd(), 'scripts', 'import-block-previews-zip.mjs')
  const args = ['node', importer, '--zip', zipPath]
  if (clean) args.push('--clean')

  console.log('➡️ Importing screenshots ZIP…')
  await run(args[0], args.slice(1))

  console.log('➡️ Deploying (publishing /screenshots)…')
  await run('npm', ['run', 'deploy'])

  console.log('✅ Done. URLs like /screenshots/<id>.jpg should work on prod.')
}

main().catch((err) => {
  console.error('❌ Failed to publish screenshots')
  console.error(err)
  process.exit(1)
})
