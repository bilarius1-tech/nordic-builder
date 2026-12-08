import { execSync } from 'node:child_process'
import fs from 'node:fs'

function tryExec(cmd) {
  try {
    return String(execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'] }) || '').trim()
  } catch {
    return null
  }
}

function getEnvFlag(name) {
  return String(process.env[name] || '') === '1'
}

const allowDepsChange = getEnvFlag('NB_ALLOW_DEPS_CHANGE')
const allowExternalResources = getEnvFlag('NB_ALLOW_EXTERNAL_RESOURCES')
const allowLegacyBlockVars = getEnvFlag('NB_ALLOW_LEGACY_BLOCK_VARS')

const isGitRepo = tryExec('git rev-parse --is-inside-work-tree') === 'true'
if (!isGitRepo) {
  process.exit(0)
}

// Anti-loss: untracked files are NOT in git history and can be deleted by `git clean`.
// We do not fail by default, only warn (to keep `build:check` usable in WIP).
const statusPorcelain = tryExec('git status --porcelain') || ''
const untrackedFiles = statusPorcelain
  .split('\n')
  .map((s) => String(s || ''))
  .filter((l) => l.startsWith('?? '))
  .map((l) => l.slice(3).trim())
  .filter(Boolean)

if (untrackedFiles.length) {
  const untrackedBlocks = untrackedFiles.filter((f) => f.startsWith('frontend/src/blocks/'))
  const head = untrackedFiles.slice(0, 12)
  // eslint-disable-next-line no-console
  console.warn(
    `[guardrails] Warning: есть untracked файлы (??): ${untrackedFiles.length}. ` +
      'Они не сохранены в истории git и могут исчезнуть после clean/reset/switch.',
  )
  if (untrackedBlocks.length) {
    // eslint-disable-next-line no-console
    console.warn(
      `[guardrails] Особенно важно: untracked блоки в frontend/src/blocks/: ${untrackedBlocks.length}. ` +
        'Если вы сгенерировали/создали блок — добавьте его в git или сделайте checkpoint.',
    )
  }
  // eslint-disable-next-line no-console
  console.warn('[guardrails] Быстрый фикс: npm run wip:checkpoint -- --label pre-build')
  // eslint-disable-next-line no-console
  console.warn(
    '[guardrails] Примеры untracked (первые 12):\n' + head.map((f) => `- ${f}`).join('\n'),
  )
}

const diffNames = [
  tryExec('git diff --name-only') || '',
  tryExec('git diff --name-only --cached') || '',
]
  .join('\n')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean)

const changed = new Set(diffNames)

const lockFiles = new Set(['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lockb'])

if (!allowDepsChange) {
  const touchedLockFiles = [...changed].filter((f) => lockFiles.has(f))
  if (touchedLockFiles.length) {
    // eslint-disable-next-line no-console
    console.error('[guardrails] Изменены lockfile(ы):', touchedLockFiles.join(', '))
    // eslint-disable-next-line no-console
    console.error(
      "[guardrails] Lockfile меняется при изменении зависимостей. Это запрещено в рамках обычной задачи.\n" +
        "Если это осознанное изменение — запустите проверку с флагом NB_ALLOW_DEPS_CHANGE=1.\n" +
        "Иначе — откатите изменения lockfile.",
    )
    process.exit(2)
  }

  const touchedPackageJson = changed.has('package.json')
  if (touchedPackageJson) {
    const headText = tryExec('git show HEAD:package.json')
    if (!headText) {
      // eslint-disable-next-line no-console
      console.error('[guardrails] Невозможно прочитать package.json из HEAD (git show).')
      // eslint-disable-next-line no-console
      console.error(
        "[guardrails] Чтобы защититься от незаметного добавления зависимостей, включите NB_ALLOW_DEPS_CHANGE=1\n" +
          'или восстановите возможность сравнения с HEAD.',
      )
      process.exit(2)
    }

    function sortKeysDeep(value) {
      if (!value || typeof value !== 'object') return value
      if (Array.isArray(value)) return value.map(sortKeysDeep)
      const out = {}
      for (const k of Object.keys(value).sort()) {
        out[k] = sortKeysDeep(value[k])
      }
      return out
    }

    function depsSnapshot(pkg) {
      const pick = {
        dependencies: pkg?.dependencies || {},
        devDependencies: pkg?.devDependencies || {},
        optionalDependencies: pkg?.optionalDependencies || {},
        peerDependencies: pkg?.peerDependencies || {},
      }
      return JSON.stringify(sortKeysDeep(pick))
    }

    let headPkg
    let curPkg
    try {
      headPkg = JSON.parse(headText)
      curPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
    } catch {
      // eslint-disable-next-line no-console
      console.error('[guardrails] Не удалось распарсить package.json для сравнения зависимостей.')
      process.exit(2)
    }

    if (depsSnapshot(headPkg) !== depsSnapshot(curPkg)) {
      // eslint-disable-next-line no-console
      console.error('[guardrails] Изменены секции зависимостей в package.json (dependencies/devDependencies/...).')
      // eslint-disable-next-line no-console
      console.error(
        "[guardrails] В этом проекте нельзя добавлять/менять зависимости в рамках обычной задачи.\n" +
          'Если это осознанное изменение — запустите проверку с флагом NB_ALLOW_DEPS_CHANGE=1.',
      )
      process.exit(2)
    }
  }
}

function shouldScanFile(filePath) {
  if (!filePath) return false
  if (filePath.includes('node_modules/')) return false
  if (filePath.endsWith('.md')) return false

  const okExt = ['.ts', '.tsx', '.js', '.jsx', '.css', '.scss', '.html']
  return okExt.some((ext) => filePath.endsWith(ext))
}

if (!allowExternalResources) {
  const diffText = [
    tryExec('git diff -U0 --no-color') || '',
    tryExec('git diff -U0 --no-color --cached') || '',
  ].join('\n')

  const forbidden = [
    { id: 'google-fonts', re: /fonts\.googleapis\.com|fonts\.gstatic\.com/i },
    { id: 'external-css-import', re: /@import\s+url\(\s*['\"]?https?:\/\//i },
    { id: 'cdnjs', re: /cdnjs\.cloudflare\.com/i },
    { id: 'unpkg', re: /unpkg\.com/i },
    { id: 'jsdelivr', re: /cdn\.jsdelivr\.net/i },
    { id: 'fontawesome', re: /@fortawesome\b|fontawesome/i },
    { id: 'react-icons', re: /\breact-icons\b/i },
  ]

  let currentFile = null
  const hits = []

  for (const rawLine of diffText.split('\n')) {
    const line = String(rawLine)

    if (line.startsWith('+++ b/')) {
      const fp = line.slice('+++ b/'.length).trim()
      currentFile = fp === '/dev/null' ? null : fp
      continue
    }

    if (!currentFile || !shouldScanFile(currentFile)) continue
    if (!line.startsWith('+') || line.startsWith('+++')) continue

    const added = line.slice(1)
    for (const rule of forbidden) {
      if (rule.re.test(added)) {
        hits.push({ file: currentFile, rule: rule.id, line: added.trim() })
      }
    }
  }

  if (hits.length) {
    // eslint-disable-next-line no-console
    console.error('[guardrails] Обнаружены запрещённые внешние ресурсы/пакеты в добавленных строках:')
    for (const h of hits.slice(0, 20)) {
      // eslint-disable-next-line no-console
      console.error(`- ${h.file} [${h.rule}]: ${h.line}`)
    }
    if (hits.length > 20) {
      // eslint-disable-next-line no-console
      console.error(`…и ещё ${hits.length - 20} совпадений`) 
    }

    // eslint-disable-next-line no-console
    console.error(
      "[guardrails] В этом проекте: без внешних шрифтов, без CDN, иконки — только из нашей системы.\n" +
        "Если это осознанно (редко) — запустите проверку с флагом NB_ALLOW_EXTERNAL_RESOURCES=1.",
    )
    process.exit(3)
  }
}

function isBlockFileForLegacyVarCheck(filePath) {
  const fp = String(filePath || '').trim()
  if (!fp) return false
  if (!fp.startsWith('frontend/src/blocks/')) return false
  if (fp.includes('/_shared/')) return false
  if (fp.includes('/_template/')) return false
  return shouldScanFile(fp)
}

if (!allowLegacyBlockVars) {
  const diffText = [
    tryExec('git diff -U0 --no-color') || '',
    tryExec('git diff -U0 --no-color --cached') || '',
  ].join('\n')

  const forbidden = [
    { id: 'legacy-btn-vars', re: /--btn-[a-z0-9-]+\b/i, hint: 'Используйте --button-color / --button-hover-color вместо --btn-*.' },
    { id: 'legacy-button-bg', re: /--button-bg\b/i, hint: 'Используйте --button-color вместо --button-bg.' },
    { id: 'legacy-nb-radius', re: /--nb-radius-[a-z0-9-]+\b/i, hint: 'Используйте --surface-radius / --media-radius вместо --nb-radius-*.' },
    { id: 'legacy-nb-font', re: /--nb-font-(?:body|heading)\b/i, hint: 'Используйте --font-base / --font-heading вместо --nb-font-*.' },
    { id: 'legacy-heading-font', re: /--heading-font\b/i, hint: 'Используйте --font-heading (совместимость: --heading-font).' },
    { id: 'legacy-subheading-font', re: /--subheading-font\b/i, hint: 'Используйте --font-base (совместимость: --subheading-font).' },
  ]

  let currentFile = null
  const hits = []

  for (const rawLine of diffText.split('\n')) {
    const line = String(rawLine)

    if (line.startsWith('+++ b/')) {
      const fp = line.slice('+++ b/'.length).trim()
      currentFile = fp === '/dev/null' ? null : fp
      continue
    }

    if (!currentFile || !isBlockFileForLegacyVarCheck(currentFile)) continue
    if (!line.startsWith('+') || line.startsWith('+++')) continue

    const added = line.slice(1)
    for (const rule of forbidden) {
      if (rule.re.test(added)) {
        hits.push({ file: currentFile, rule: rule.id, line: added.trim(), hint: rule.hint })
      }
    }
  }

  if (hits.length) {
    // eslint-disable-next-line no-console
    console.error('[guardrails] В новых/изменённых блоках запрещено вводить legacy CSS vars (только добавленные строки):')
    for (const h of hits.slice(0, 20)) {
      // eslint-disable-next-line no-console
      console.error(`- ${h.file} [${h.rule}]: ${h.line}`)
      if (h.hint) {
        // eslint-disable-next-line no-console
        console.error(`  ↳ ${h.hint}`)
      }
    }
    if (hits.length > 20) {
      // eslint-disable-next-line no-console
      console.error(`…и ещё ${hits.length - 20} совпадений`)
    }

    // eslint-disable-next-line no-console
    console.error(
      "[guardrails] Это P2‑ограничение для новых блоков: не использовать алиасы вроде --btn-*/--nb-radius-* и совместимые var‑имена.\n" +
        'Если очень нужно временно пропустить — NB_ALLOW_LEGACY_BLOCK_VARS=1.',
    )
    process.exit(4)
  }
}

process.exit(0)
