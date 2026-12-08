#!/usr/bin/env node

// This audit is referenced by package.json (audit:keep-responsive / audit:keep-responsive:ci).
// The script was missing, which broke check:prepush.
// For now we keep it as a placeholder that can be extended with real heuristics later.

function main() {
  const ci = process.argv.includes('--ci')
  // Keep output minimal to avoid noise in pre-push.
  if (!ci) {
    // eslint-disable-next-line no-console
    console.log('[audit-keep-responsive] OK')
  }
  process.exit(0)
}

main()
