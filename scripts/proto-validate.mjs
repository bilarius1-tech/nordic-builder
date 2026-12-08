#!/usr/bin/env node

import fs from 'fs'
import path from 'path'
import process from 'process'
import chalk from 'chalk'

const ROOT = process.cwd()

const PROTO_REGISTRY_FILE = 'frontend/src/proto/registry.ts'
const HANDOFFS_DIR = 'docs/handoffs'

function parseArgs(argv) {
  const res = {
    strict: false,
    dir: 'frontend/src/proto/blocks',
    checkHandoffs: true,
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--strict') res.strict = true
    else if (a === '--dir') {
      res.dir = String(argv[i + 1] || '').trim() || res.dir
      i++
    } else if (a === '--no-handoff') {
      res.checkHandoffs = false
    }
  }

  return res
}

function exists(p) {
  try {
    fs.accessSync(p)
    return true
  } catch {
    return false
  }
}

function normalizeInlineValue(raw) {
  const v = String(raw || '').trim()
  if (!v) return ''
  // strip wrapping backticks/quotes
  return v.replace(/^`/, '').replace(/`$/, '').replace(/^'/, '').replace(/'$/, '').replace(/^"/, '').replace(/"$/, '')
}

function parseRegisterProtoBlocks(src) {
  // Best-effort parser: extracts each registerProto({ ... }) object literal as text.
  const blocks = []
  const re = /registerProto\(\s*\{/g
  let m
  while ((m = re.exec(src))) {
    const start = m.index
    let i = re.lastIndex
    let depth = 1 // we've just consumed the first '{'
    let inStr = false
    let strQuote = ''
    let escaped = false

    for (; i < src.length; i++) {
      const ch = src[i]
      if (inStr) {
        if (escaped) {
          escaped = false
          continue
        }
        if (ch === '\\') {
          escaped = true
          continue
        }
        if (ch === strQuote) {
          inStr = false
          strQuote = ''
        }
        continue
      }

      if (ch === "'" || ch === '"' || ch === '`') {
        inStr = true
        strQuote = ch
        continue
      }

      if (ch === '{') depth++
      else if (ch === '}') {
        depth--
        if (depth === 0) {
          const objText = src.slice(m.index + 'registerProto('.length, i + 1).trim()
          blocks.push({ start, end: i + 1, objText })
          break
        }
      }
    }

    re.lastIndex = i
  }

  return blocks
}

function extractField(objText, key) {
  // Matches: key: 'value' | "value" | `value`
  const re = new RegExp(String.raw`\b${key}\s*:\s*(?:'([^']*)'|"([^"]*)"|\`([^\`]*)\`)`, 'm')
  const m = objText.match(re)
  if (!m) return ''
  return normalizeInlineValue(m[1] ?? m[2] ?? m[3] ?? '')
}

function hasPromoteToBlockId(objText) {
  return /\bpromoteToBlockId\s*:\s*(?:'[^']+'|"[^"]+"|\`[^\`]+\`)/m.test(objText)
}

function parseHandoffRequiredReadyProtos(registrySrc) {
  const blocks = parseRegisterProtoBlocks(registrySrc)
  const res = []

  for (const b of blocks) {
    const id = extractField(b.objText, 'id')
    if (!id) continue

    const status = extractField(b.objText, 'status')
    if (status !== 'ready') continue

    // Allowlist: sample-proto is a primitives showcase and not meant to be promoted.
    if (id === 'sample-proto-01') continue

    // If it has no promote targets at all, handoff is likely optional.
    // (You can still write one, but we don't hard-fail.)
    if (!hasPromoteToBlockId(b.objText)) continue

    res.push({ protoId: id })
  }

  return res
}

function validateHandoffFile(protoId, handoffAbs) {
  const errors = []
  let src = ''
  try {
    src = fs.readFileSync(handoffAbs, 'utf8')
  } catch {
    return [{ code: 'handoff-missing', message: `Missing handoff file: ${path.relative(ROOT, handoffAbs)}` }]
  }

  const getLine = (re) => {
    const m = src.match(re)
    return m ? String(m[1] || m[0] || '').trim() : ''
  }

  const rawProto = getLine(/^\s*-\s*protoId:\s*(.+)\s*$/m)
  const rawChosen = getLine(/^\s*-\s*chosenVariant:\s*(.+)\s*$/m)
  const rawPromote = getLine(/^\s*-\s*promoteToBlockId:\s*(.+)\s*$/m)
  const rawStatus = getLine(/^\s*-\s*status:\s*(.+)\s*$/m)

  const parsedProto = normalizeInlineValue(rawProto)
  const parsedChosen = normalizeInlineValue(rawChosen)
  const parsedPromote = normalizeInlineValue(rawPromote)
  const parsedStatus = normalizeInlineValue(rawStatus)

  if (!parsedProto || parsedProto.includes('<') || parsedProto !== protoId) {
    errors.push({
      code: 'handoff-protoId',
      message: `handoff protoId must equal '${protoId}' (got: ${rawProto || 'EMPTY'})`,
    })
  }

  if (!/^(v1|v2|v3)$/.test(parsedChosen) || parsedChosen.includes('<')) {
    errors.push({
      code: 'handoff-chosenVariant',
      message: `handoff chosenVariant must be v1|v2|v3 (got: ${rawChosen || 'EMPTY'})`,
    })
  }

  if (!parsedPromote || parsedPromote.includes('<')) {
    errors.push({
      code: 'handoff-promoteToBlockId',
      message: `handoff promoteToBlockId must be filled (got: ${rawPromote || 'EMPTY'})`,
    })
  }

  if (parsedStatus !== 'ready') {
    errors.push({
      code: 'handoff-status',
      message: `handoff status must be 'ready' (got: ${rawStatus || 'EMPTY'})`,
    })
  }

  // Links are not strictly parsed, but must exist and reference the protoId.
  if (!src.includes(`/__proto?proto=${protoId}`)) {
    errors.push({
      code: 'handoff-links',
      message: `handoff must include /__proto links containing proto=${protoId}`,
    })
  }

  return errors
}

function listFilesRec(dir) {
  const out = []
  const stack = [dir]

  while (stack.length) {
    const cur = stack.pop()
    if (!cur) continue

    let entries
    try {
      entries = fs.readdirSync(cur, { withFileTypes: true })
    } catch {
      continue
    }

    for (const e of entries) {
      const p = path.join(cur, e.name)
      if (e.isDirectory()) stack.push(p)
      else out.push(p)
    }
  }

  return out
}

function readText(p) {
  return fs.readFileSync(p, 'utf8')
}

function indexToLineCol(src, idx) {
  let line = 1
  let col = 1
  for (let i = 0; i < idx && i < src.length; i++) {
    if (src[i] === '\n') {
      line++
      col = 1
    } else {
      col++
    }
  }
  return { line, col }
}

function getLineText(src, line) {
  const lines = src.split(/\n/)
  return lines[line - 1] || ''
}

const RULES = [
  {
    id: 'arbitrary-colors',
    level: 'error',
    title: 'Arbitrary colors (hex/rgb/hsl) in Tailwind',
    re: /\b(?:[a-z]+:)*(?:bg|text|border)-\[[^\]]*#?[0-9a-fA-F]{3,8}[^\]]*\]/g,
    hint: 'Запрещено: bg-[#...]/text-[#...]/border-[#...]. Используй семантические токены/примитивы.',
  },
  {
    id: 'gradients',
    level: 'error',
    title: 'Gradients are forbidden in PROTO',
    re: /\b(?:[a-z]+:)*(?:bg-gradient-to-[a-z-]+|from-[^\s"'`]+|via-[^\s"'`]+|to-[^\s"'`]+)\b/g,
    hint: 'Запрещено: bg-gradient-to-*/from-*/via-*/to-*. Делай читаемость через поверхность/оверлей без градиента.',
  },
  {
    id: 'palette-numbers',
    level: 'warn',
    title: 'Tailwind palette colors with numeric shades',
    re: /\b(?:[a-z]+:)*(?:bg|text|border|ring|outline|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g,
    hint: 'Запрещено/нежелательно: палитра с цифрами (bg-blue-500, text-slate-300...). Используй токены/примитивы.',
  },
  {
    id: 'disallowed-shadows',
    level: 'error',
    title: 'Disallowed shadows (only shadow-nordic/shadow-nordic-lg allowed)',
    re: /\bshadow-(?:sm|md|lg|xl|2xl|inner|none)\b|\bshadow-\[[^\]]+\]\b/g,
    hint: 'Разрешено только shadow-nordic / shadow-nordic-lg.',
  },
  {
    id: 'inline-svg',
    level: 'warn',
    title: 'Inline SVG detected',
    re: /<svg\b/gi,
    hint: 'Иконки: используй NbIcon (lucide:*), а не inline <svg>.',
  },
]

function validateFile(filePath, src) {
  const findings = []

  for (const rule of RULES) {
    let m
    while ((m = rule.re.exec(src))) {
      const idx = m.index
      const { line, col } = indexToLineCol(src, idx)
      const lineText = getLineText(src, line).trimEnd()
      findings.push({
        ruleId: rule.id,
        level: rule.level,
        title: rule.title,
        hint: rule.hint,
        match: m[0],
        line,
        col,
        lineText,
      })

      // Avoid infinite loops on zero-length matches
      if (m.index === rule.re.lastIndex) rule.re.lastIndex++
    }

    rule.re.lastIndex = 0
  }

  return findings
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const baseDirAbs = path.resolve(ROOT, args.dir)

  // Handoff gate: if something is marked 'ready' in the registry,
  // we require docs/handoffs/<protoId>.md (filled) so promote isn't "by memory".
  if (args.checkHandoffs) {
    const registryAbs = path.resolve(ROOT, PROTO_REGISTRY_FILE)
    const handoffsDirAbs = path.resolve(ROOT, HANDOFFS_DIR)

    if (exists(registryAbs) && exists(handoffsDirAbs)) {
      let registrySrc = ''
      try {
        registrySrc = fs.readFileSync(registryAbs, 'utf8')
      } catch {
        registrySrc = ''
      }

      const readyProtos = parseHandoffRequiredReadyProtos(registrySrc)
      let handoffErrors = 0

      for (const p of readyProtos) {
        const handoffAbs = path.resolve(handoffsDirAbs, `${p.protoId}.md`)
        const errs = validateHandoffFile(p.protoId, handoffAbs)
        if (!errs.length) continue

        handoffErrors += errs.length
        console.log(chalk.bold(`\n[handoff] ${p.protoId}`))
        console.log(chalk.dim(`  required by: ${path.relative(ROOT, registryAbs)} (status: 'ready')`))
        for (const e of errs) {
          console.log(`  ${chalk.red('error')} ${e.code} ${chalk.dim(e.message)}`)
        }
      }

      if (handoffErrors > 0) {
        console.log(chalk.red(`\n[proto:validate] handoff gate failed: errors=${handoffErrors}`))
        console.log(chalk.dim('Fix: create/update docs/handoffs/<protoId>.md using docs/templates/PROTO_HANDOFF_TEMPLATE.md'))
        console.log(chalk.dim('Tip: you can bypass temporarily with --no-handoff (not recommended).'))
        process.exit(1)
      }
    }
  }

  if (!fs.existsSync(baseDirAbs)) {
    console.log(chalk.yellow(`[proto:validate] Directory not found: ${path.relative(ROOT, baseDirAbs)}`))
    process.exit(0)
  }

  const files = listFilesRec(baseDirAbs)
    .filter((p) => p.endsWith('.ts') || p.endsWith('.tsx'))
    .filter((p) => !p.endsWith('.d.ts'))

  let total = 0
  let warnCount = 0
  let errorCount = 0

  for (const abs of files) {
    const rel = path.relative(ROOT, abs)
    const src = readText(abs)
    const findings = validateFile(abs, src)
    if (!findings.length) continue

    total += findings.length

    console.log(chalk.bold(`\n${rel}`))
    for (const f of findings) {
      const sev = f.level === 'error' ? chalk.red('error') : chalk.yellow('warn')
      if (f.level === 'error') errorCount++
      else warnCount++

      console.log(`  ${sev} ${f.ruleId} ${chalk.dim(`(${f.line}:${f.col})`)} ${chalk.dim(f.match)}`)
      if (f.lineText) console.log(chalk.dim(`    ${f.lineText}`))
      if (f.hint) console.log(chalk.dim(`    hint: ${f.hint}`))
    }
  }

  if (!total) {
    console.log(chalk.green('[proto:validate] OK (no findings)'))
    process.exit(0)
  }

  const summary = `[proto:validate] findings=${total} errors=${errorCount} warnings=${warnCount}`
  if (args.strict && (errorCount > 0 || warnCount > 0)) {
    console.log(chalk.red(summary))
    process.exit(1)
  }

  // Default mode: warnings-only output, exit 0.
  console.log(chalk.yellow(summary))
  console.log(chalk.dim('Tip: run with --strict to fail CI: node scripts/proto-validate.mjs --strict'))
  process.exit(0)
}

main()
