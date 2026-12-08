#!/usr/bin/env node
/**
 * Сборка install-пакета для компонента "Кнопка Telegram".
 *
 * Использование:
 *   node scripts/build-telegram-button-package.mjs
 *   npm run instant:build-telegram
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import archiver from 'archiver'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG_SRC = path.join(ROOT, 'instantcms-packages', 'telegram_button')
const DIST = path.join(ROOT, 'dist', 'telegram_button')

const REQUIRED = ['manifest.ru.ini', 'install.php', 'package']

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true })
}

async function copyDir(src, dest) {
  await ensureDir(dest)
  const entries = await fs.readdir(src, { withFileTypes: true })
  for (const e of entries) {
    const s = path.join(src, e.name)
    const d = path.join(dest, e.name)
    if (e.isDirectory()) {
      await copyDir(s, d)
    } else {
      await fs.copyFile(s, d)
    }
  }
}

async function zipDir(dir, zipPath) {
  await ensureDir(path.dirname(zipPath))
  const output = (await import('node:fs')).createWriteStream(zipPath)
  const archive = archiver('zip', { zlib: { level: 9 } })
  await new Promise((resolve, reject) => {
    output.on('close', resolve)
    archive.on('error', reject)
    archive.pipe(output)
    archive.directory(dir, false)
    archive.finalize()
  })
  return (await fs.stat(zipPath)).size
}

async function buildUpdate() {
  const manifest = await fs.readFile(path.join(PKG_SRC, 'manifest.ru.ini'), 'utf8')
  const ver = (manifest.match(/major\s*=\s*"(\d+)"/) || [null, '1'])[1] + '.' +
    (manifest.match(/minor\s*=\s*"(\d+)"/) || [null, '0'])[1] + '.' +
    (manifest.match(/build\s*=\s*"(\d+)"/) || [null, '0'])[1]

  let manifestUpdate = manifest.replace('[install]', '[update]')
  if (manifestUpdate.includes('[update]') && !manifestUpdate.includes('package = ')) {
    manifestUpdate = manifestUpdate.replace('type = "component"', `package = "${ver}"\ntype = "component"`)
  }

  const updateDir = path.join(ROOT, 'dist', 'telegram_button_update')
  await fs.rm(updateDir, { recursive: true, force: true })
  await ensureDir(updateDir)

  await fs.writeFile(path.join(updateDir, 'manifest.ru.ini'), manifestUpdate)
  const pkgCtrl = path.join(updateDir, 'package', 'system', 'controllers', 'telegram_button')
  await ensureDir(path.join(pkgCtrl, 'backend'))
  await ensureDir(path.join(pkgCtrl, 'backend', 'forms'))

  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'telegram_button', 'backend.php'),
    path.join(pkgCtrl, 'backend.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'telegram_button', 'backend', 'backend.php'),
    path.join(pkgCtrl, 'backend', 'backend.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'telegram_button', 'backend', 'forms', 'form_options.php'),
    path.join(pkgCtrl, 'backend', 'forms', 'form_options.php')
  )

  const zipPath = path.join(ROOT, 'dist', `telegram_button_update_${ver}.zip`)
  const size = await zipDir(updateDir, zipPath)
  console.log(`  OK: telegram_button_update_${ver}.zip (${(size / 1024).toFixed(1)} KB)`)
  return zipPath
}

async function main() {
  const updateOnly = process.argv.includes('--update-only')

  if (!updateOnly) {
    console.log('Building Telegram Button install package...')
    for (const name of REQUIRED) {
      const p = path.join(PKG_SRC, name)
      const st = await fs.stat(p).catch(() => null)
      if (!st) throw new Error(`Missing required: ${name}`)
      if (name === 'package' && !st.isDirectory()) throw new Error('package must be a directory')
    }

    await fs.rm(DIST, { recursive: true, force: true })
    await ensureDir(DIST)

    await fs.copyFile(path.join(PKG_SRC, 'manifest.ru.ini'), path.join(DIST, 'manifest.ru.ini'))
    await fs.copyFile(path.join(PKG_SRC, 'install.php'), path.join(DIST, 'install.php'))
    await copyDir(path.join(PKG_SRC, 'package'), path.join(DIST, 'package'))

    const manifest = await fs.readFile(path.join(PKG_SRC, 'manifest.ru.ini'), 'utf8')
    const ver = (manifest.match(/major\s*=\s*"(\d+)"/) || [null, '1'])[1] + '.' +
      (manifest.match(/minor\s*=\s*"(\d+)"/) || [null, '0'])[1] + '.' +
      (manifest.match(/build\s*=\s*"(\d+)"/) || [null, '0'])[1]
    const zipPath = path.join(ROOT, 'dist', `telegram_button_${ver}.zip`)
    const size = await zipDir(DIST, zipPath)
    console.log(`  OK: telegram_button_${ver}.zip (${(size / 1024).toFixed(1)} KB)`)
  }

  console.log('Building update package...')
  await buildUpdate()

  console.log('')
  console.log('Install:  Админка → Расширения → Установить → telegram_button_1.0.x.zip')
  console.log('Update:   Админка → Расширения → Установить → telegram_button_update_1.0.x.zip')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
