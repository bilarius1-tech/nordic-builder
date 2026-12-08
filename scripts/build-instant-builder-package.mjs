#!/usr/bin/env node
/**
 * Сборка install и update packages для Instant Builder.
 *
 * Использование:
 *   node scripts/build-instant-builder-package.mjs          # install + update
 *   node scripts/build-instant-builder-package.mjs --install-only
 *   node scripts/build-instant-builder-package.mjs --update-only
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import archiver from 'archiver'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG_SRC = path.join(ROOT, 'instantcms-packages', 'instant_builder')
const DIST = path.join(ROOT, 'dist', 'instant_builder')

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

async function buildInstall() {
  console.log('Building install package...')
  for (const name of REQUIRED) {
    const p = path.join(PKG_SRC, name)
    const st = await fs.stat(p).catch(() => null)
    if (!st) throw new Error(`Missing required: ${name}`)
    if (name === 'package' && !st.isDirectory()) throw new Error('package must be a directory')
  }

  await ensureDir(DIST)
  for (const f of await fs.readdir(DIST).catch(() => [])) {
    await fs.rm(path.join(DIST, f), { recursive: true, force: true })
  }

  await fs.copyFile(path.join(PKG_SRC, 'manifest.ru.ini'), path.join(DIST, 'manifest.ru.ini'))
  await fs.copyFile(path.join(PKG_SRC, 'install.php'), path.join(DIST, 'install.php'))
  await copyDir(path.join(PKG_SRC, 'package'), path.join(DIST, 'package'))

  const zipPath = path.join(ROOT, 'dist', 'instant_builder_beta.zip')
  const size = await zipDir(DIST, zipPath)
  console.log(`  OK: instant_builder_beta.zip (${(size / 1024).toFixed(1)} KB)`)
  return zipPath
}

async function buildUpdate() {
  console.log('Building update package (русификация + исправления)...')
  const manifest = await fs.readFile(path.join(PKG_SRC, 'manifest.ru.ini'), 'utf8')
  const major = (manifest.match(/major\s*=\s*"(\d+)"/) || [null, '0'])[1]
  const minor = (manifest.match(/minor\s*=\s*"(\d+)"/) || [null, '2'])[1]
  const build = (manifest.match(/build\s*=\s*"(\d+)"/) || [null, '0'])[1]
  const pkgVersion = `${major}.${minor}.${build}`

  let manifestUpdate = manifest.replace('[install]', '[update]')
  if (manifestUpdate.includes('package = ')) {
    manifestUpdate = manifestUpdate.replace(/package\s*=\s*"[^"]+"/, `package = "${pkgVersion}"`)
  } else {
    manifestUpdate = manifestUpdate.replace('core = "2.16.0"', `core = "2.16.0"\npackage = "${pkgVersion}"`)
  }

  const updateDir = path.join(ROOT, 'dist', 'instant_builder_update')
  await fs.rm(updateDir, { recursive: true, force: true })
  await ensureDir(updateDir)

  await fs.writeFile(path.join(updateDir, 'manifest.ru.ini'), manifestUpdate)
  const pkgCtrl = path.join(updateDir, 'package', 'system', 'controllers', 'instant_builder')
  await ensureDir(path.join(pkgCtrl, 'backend'))
  await ensureDir(path.join(pkgCtrl, 'backend', 'forms'))
  await ensureDir(path.join(pkgCtrl, 'widgets', 'template_slot'))
  await ensureDir(path.join(pkgCtrl, 'widgets', 'source'))
  await ensureDir(path.join(updateDir, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder'))
  await ensureDir(path.join(updateDir, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'widgets'))
  await ensureDir(path.join(updateDir, 'package', 'templates', 'default', 'controllers', 'instant_builder'))

  // Backend и опции
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'instant_builder', 'backend.php'),
    path.join(pkgCtrl, 'backend.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'instant_builder', 'backend', 'backend.php'),
    path.join(pkgCtrl, 'backend', 'backend.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'instant_builder', 'backend', 'forms', 'form_options.php'),
    path.join(pkgCtrl, 'backend', 'forms', 'form_options.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'instant_builder', 'controller.php'),
    path.join(pkgCtrl, 'controller.php')
  )
  // Формы виджетов (русификация)
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'instant_builder', 'widgets', 'template_slot', 'options.form.php'),
    path.join(pkgCtrl, 'widgets', 'template_slot', 'options.form.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'controllers', 'instant_builder', 'widgets', 'source', 'options.form.php'),
    path.join(pkgCtrl, 'widgets', 'source', 'options.form.php')
  )
  // Языковые файлы
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'instant_builder.php'),
    path.join(updateDir, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'instant_builder.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'widgets', 'template_slot.php'),
    path.join(updateDir, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'widgets', 'template_slot.php')
  )
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'widgets', 'source.php'),
    path.join(updateDir, 'package', 'system', 'languages', 'ru', 'controllers', 'instant_builder', 'widgets', 'source.php')
  )
  // Шаблон бэкенда (русификация)
  await fs.copyFile(
    path.join(PKG_SRC, 'package', 'templates', 'default', 'controllers', 'instant_builder', 'backend_index.tpl.php'),
    path.join(updateDir, 'package', 'templates', 'default', 'controllers', 'instant_builder', 'backend_index.tpl.php')
  )

  const zipName = `instant_builder_update_${pkgVersion}.zip`
  const zipPath = path.join(ROOT, 'dist', zipName)
  const size = await zipDir(updateDir, zipPath)
  console.log(`  OK: ${zipName} (${(size / 1024).toFixed(1)} KB)`)
  return zipPath
}

async function main() {
  const installOnly = process.argv.includes('--install-only')
  const updateOnly = process.argv.includes('--update-only')

  if (!updateOnly) await buildInstall()
  if (!installOnly) await buildUpdate()

  console.log('')
  if (!updateOnly) {
    console.log('Install: Админка → Расширения → Установить → instant_builder_beta.zip')
  }
  if (!installOnly) {
    const m = await fs.readFile(path.join(PKG_SRC, 'manifest.ru.ini'), 'utf8')
    const v = (m.match(/major\s*=\s*"(\d+)"/) || [null, '0'])[1] + '.' +
      (m.match(/minor\s*=\s*"(\d+)"/) || [null, '2'])[1] + '.' +
      (m.match(/build\s*=\s*"(\d+)"/) || [null, '0'])[1]
    console.log(`Update:  Админка → Расширения → Установить → instant_builder_update_${v}.zip`)
    console.log('         (русификация интерфейса и настроек — ставится поверх 0.2.x)')
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
