#!/usr/bin/env node
/**
 * Автоматизация скриншотов для новых блоков
 * 
 * Скрипт определяет блоки без скриншотов и автоматически:
 * 1. Генерирует скриншоты для новых блоков
 * 2. Публикует их в fotos/screenshots
 * 
 * Использование:
 *   npm run screenshots:auto              # Автоматически найти и обработать новые блоки
 *   npm run screenshots:auto -- --all     # Перегенерировать все скриншоты
 *   npm run screenshots:auto -- --ids gallery-magazine-05,gallery-magazine-06
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import http from 'node:http'

const ROOT = process.cwd()
const SCREENSHOTS_DIR = path.join(ROOT, 'fotos', 'screenshots')
const EXPORTS_DIR = path.join(ROOT, 'exports')
const REGISTRY_PATH = path.join(ROOT, 'frontend', 'src', 'core', 'generatedBlockLoaders.ts')

// Конфигурация
const CONFIG = {
  previewUrl: 'http://127.0.0.1:8090/__block-previews',
  tempZipPath: path.join(EXPORTS_DIR, 'screenshots-auto-temp.zip'),
}

function parseArgs(argv) {
  const args = { all: false, ids: '', url: '', dryRun: false, help: false }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h') args.help = true
    if (a === '--all' || a === '-a') args.all = true
    if (a === '--dry-run' || a === '-n') args.dryRun = true
    if (a === '--url') {
      args.url = argv[++i] || ''
    }
    if (a === '--ids') {
      args.ids = argv[++i] || ''
    }
  }
  return args
}

function usage() {
  console.log(`
Автоматизация скриншотов для блоков

Использование:
  npm run screenshots:auto              # Найти блоки без скриншотов и сгенерировать
  npm run screenshots:auto -- --all     # Перегенерировать все скриншоты
  npm run screenshots:auto -- --url http://127.0.0.1:8091/__block-previews
  npm run screenshots:auto -- --ids id1,id2   # Только указанные блоки
  npm run screenshots:auto -- --dry-run # Показать что будет сделано (без выполнения)

Требования:
  - Должен быть запущен dev-сервер на http://127.0.0.1:8090
  - puppeteer должен быть установлен
`.trim())
  process.exit(0)
}

async function getRegisteredBlockIds() {
  try {
    const content = await fs.readFile(REGISTRY_PATH, 'utf-8')
    const matches = content.matchAll(/'([a-z0-9-]+)':\s*async\s*\(\)/g)
    return [...matches].map(m => m[1])
  } catch (err) {
    console.error('❌ Не удалось прочитать generatedBlockLoaders.ts:', err.message)
    return []
  }
}

async function getExistingScreenshots() {
  try {
    const files = await fs.readdir(SCREENSHOTS_DIR)
    return files
      .filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .map(f => path.basename(f, path.extname(f)))
  } catch (err) {
    // Папка может не существовать
    return []
  }
}

async function findMissingScreenshots(allBlockIds, existingScreenshots) {
  const existingSet = new Set(existingScreenshots)
  return allBlockIds.filter(id => !existingSet.has(id))
}

function runCommand(cmd, args) {
  return new Promise((resolve, reject) => {
    console.log(`\n🔧 Выполняю: ${cmd} ${args.join(' ')}\n`)
    
    const child = spawn(cmd, args, {
      cwd: ROOT,
      stdio: 'inherit',
      shell: true
    })
    
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`Команда завершилась с кодом ${code}`))
      }
    })
    
    child.on('error', reject)
  })
}

function isLocalhost(hostname) {
  const h = String(hostname || '').toLowerCase()
  return h === '127.0.0.1' || h === 'localhost'
}

function waitForHttpOk(url, { timeoutMs = 15000, intervalMs = 250 } = {}) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now()

    const tick = () => {
      const elapsed = Date.now() - startedAt
      if (elapsed > timeoutMs) {
        reject(new Error(`Timeout waiting for ${url}`))
        return
      }

      const req = http.get(url, (res) => {
        // Any HTTP response means the server is up.
        res.resume()
        resolve(true)
      })

      req.on('error', () => {
        setTimeout(tick, intervalMs)
      })

      req.setTimeout(2000, () => {
        req.destroy()
        setTimeout(tick, intervalMs)
      })
    }

    tick()
  })
}

async function ensurePreviewServer(previewUrl) {
  const u = new URL(previewUrl)
  const host = u.hostname
  const port = Number(u.port || '80')

  // If not local, we assume it's externally managed.
  if (!isLocalhost(host)) {
    return { stop: async () => {} }
  }

  // If already responding, don't spawn.
  try {
    await waitForHttpOk(previewUrl, { timeoutMs: 1200, intervalMs: 200 })
    return { stop: async () => {} }
  } catch {
    // continue
  }

  console.log(`\n🚀 Preview server is not responding, starting Vite dev on ${host}:${port} ...`)

  const child = spawn(
    'npm',
    ['run', 'dev', '--', '--host', host, '--port', String(port), '--strictPort'],
    {
      cwd: ROOT,
      stdio: 'ignore',
      shell: false,
      detached: true,
      // NOTE: On many Linux servers the default inotify watchers limit is low.
      // Vite/Chokidar may crash with ENOSPC while trying to watch the large `publicDir` (../fotos).
      // Polling avoids inotify watchers and is sufficient for headless preview rendering.
      env: {
        ...process.env,
        CHOKIDAR_USEPOLLING: process.env.CHOKIDAR_USEPOLLING || '1',
        CHOKIDAR_INTERVAL: process.env.CHOKIDAR_INTERVAL || '250',
      },
    },
  )

  child.unref()

  await waitForHttpOk(previewUrl, { timeoutMs: 20000, intervalMs: 250 })
  console.log(`✅ Vite dev ready: ${previewUrl}`)

  const stop = async () => {
    try {
      // Kill the whole process group.
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      // ignore
    }
  }

  return { stop }
}

async function generateScreenshots(blockIds) {
  if (blockIds.length === 0) {
    console.log('✅ Все скриншоты актуальны, нечего генерировать.')
    return
  }

  console.log(`\n📸 Генерация скриншотов для ${blockIds.length} блоков:`)
  console.log(blockIds.map(id => `  - ${id}`).join('\n'))

  // 1. Экспорт скриншотов (поднимем dev-сервер автоматически, если нужно)
  const server = await ensurePreviewServer(CONFIG.previewUrl)
  try {
    await runCommand('node', [
      'scripts/screenshots-export.mjs',
      '--url', CONFIG.previewUrl,
      '--zip', CONFIG.tempZipPath,
      '--ids', blockIds.join(',')
    ])
  } finally {
    await server.stop()
  }

  // 2. Публикация в fotos/screenshots
  await runCommand('node', [
    'scripts/screenshots.mjs', 'publish',
    '--zip', CONFIG.tempZipPath,
    '--out', SCREENSHOTS_DIR
  ])

  // 3. Удаляем временный архив
  try {
    await fs.unlink(CONFIG.tempZipPath)
  } catch (err) {
    // Игнорируем если файл не существует
  }

  console.log(`\n✅ Скриншоты успешно сгенерированы и опубликованы!`)
}

async function main() {
  const args = parseArgs(process.argv)
  
  if (args.help) {
    usage()
  }

  // Allow overriding preview URL (useful if port 8090 is busy)
  if (args.url) {
    CONFIG.previewUrl = String(args.url).trim() || CONFIG.previewUrl
  } else if (process.env.NB_PREVIEW_URL) {
    CONFIG.previewUrl = String(process.env.NB_PREVIEW_URL).trim() || CONFIG.previewUrl
  }

  console.log('🔍 Автоматизация скриншотов для блоков\n')
  console.log(`🔗 Preview URL: ${CONFIG.previewUrl}`)

  // Получаем все зарегистрированные блоки
  const allBlockIds = await getRegisteredBlockIds()
  console.log(`📦 Найдено ${allBlockIds.length} блоков в реестре`)

  // Получаем существующие скриншоты
  const existingScreenshots = await getExistingScreenshots()
  console.log(`📸 Существующих скриншотов: ${existingScreenshots.length}`)

  // Определяем какие блоки обрабатывать
  let targetBlockIds

  if (args.ids) {
    // Явно указанные ID
    targetBlockIds = args.ids.split(',').map(s => s.trim()).filter(Boolean)
    console.log(`\n🎯 Целевые блоки (из --ids): ${targetBlockIds.length}`)
  } else if (args.all) {
    // Все блоки
    targetBlockIds = allBlockIds
    console.log(`\n🎯 Режим --all: перегенерация всех ${targetBlockIds.length} блоков`)
  } else {
    // Только отсутствующие
    targetBlockIds = await findMissingScreenshots(allBlockIds, existingScreenshots)
    console.log(`\n🆕 Блоков без скриншотов: ${targetBlockIds.length}`)
  }

  if (targetBlockIds.length === 0) {
    console.log('\n✅ Нет блоков для обработки.')
    return
  }

  if (args.dryRun) {
    console.log('\n🔍 Режим --dry-run. Были бы сгенерированы скриншоты для:')
    targetBlockIds.forEach(id => console.log(`  - ${id}`))
    return
  }

  await generateScreenshots(targetBlockIds)
}

main().catch(err => {
  console.error('\n❌ Ошибка:', err.message)
  process.exit(1)
})
